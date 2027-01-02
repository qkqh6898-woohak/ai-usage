"use strict";
const id="290a7038affdea4851c3aacd8099aa21";
const raw="https://gist.githubusercontent.com/qkqh6898-woohak/"+id+"/raw/progress.json";
const $=s=>document.getElementById(s);
const set=(k,v)=>{$(k).textContent=v};
const fmt=n=>n.toLocaleString("ko-KR");
const minutes=t=>(Date.now()-Date.parse(t))/60000;
function when(t){
  if(!t)return "—";
  const d=new Date(Date.parse(t)+32400000);
  return (d.getUTCMonth()+1)+"/"+d.getUTCDate()+" "+[d.getUTCHours(),d.getUTCMinutes()].map(n=>String(n).padStart(2,"0")).join(":");
}
function remaining(t){
  const n=Math.ceil(-minutes(t)),h=Math.floor(n/60);
  return n<=0?"시작 기록 대기":(h>=24?Math.floor(h/24)+"일 ":"")+(h%24?h%24+"시간 ":"")+(n%60?n%60+"분 ":"")+"남음";
}
function check(d){
  const number=n=>Number.isInteger(n)&&n>=0&&n<=10;
  if(!d||d.version!==1||!Number.isInteger(d.batches)||d.batches<0||d.batches>75||
    ![d.updated,d.trained,d.start,d.review].every(x=>Number.isFinite(Date.parse(x)))||
    !Array.isArray(d.votes)||d.votes.length!==3||!d.votes.every(x=>x===null||number(x))||
    ![d.fresh,d.chosen,d.passed].every(x=>x===null||number(x)))throw Error("format");
  return d;
}
let data=null,failed=false,busy=false;
function showCoin(c,old){
  const phases={
    observe:["시세 관찰","검증을 통과한 전략이 없어 AI 검토와 모의 진입을 보류했어요."],
    votes:["승인 부족","같은 전략에 대한 AI 찬성이 2표 미만이에요."],
    active:["모의 가동","채택된 전략의 신호와 호가, 위험 한도를 확인해요."],
    halt:["진입 중단","일시 정지 또는 손실 한도로 신규 진입이 중단됐어요."],
    missing:["데이터 확인","시세 또는 검증 기록을 확인할 때까지 진입하지 않아요."],
    expired:["재검증 필요","전략 검증 기한이 지나 신규 진입을 멈췄어요."]
  };
  const ready=c&&Object.hasOwn(phases,c.phase)&&Number.isFinite(Date.parse(c.at))&&
    ["tested","passed","accepted","positions","fills"].every(k=>Number.isSafeInteger(c[k])&&c[k]>=0);
  const status=!ready?["기록 대기","최근 코인 기록을 확인할 수 없어요."]:
    old||minutes(c.at)>9?["이전 기록","시세 갱신이 지연됐어요. 마지막 기록을 표시해요."]:phases[c.phase];
  set("coin-phase",status[0]);set("coin-note",status[1]);
  set("coin-time",ready?when(c.at)+" 기준":"수신 대기");
  for(const k of ["tested","passed","accepted"])set("coin-"+k,ready?fmt(c[k])+"개":"—");
  set("coin-fills",ready?"보유 "+c.positions+"종 · 누적 체결 "+fmt(c.fills)+"건":"—");
}
function draw(){
  const d=data;
  showCoin(d?.coin,failed||!d||minutes(d.updated)>16);
  if(!d){
    set("sync","아직 기록을 받지 못했습니다");
    set("alert","인터넷 연결을 확인한 뒤 오른쪽 위 새로 고침을 눌러 주세요.");
    $("alert").hidden=false;
    set("lesson-number","예시 · 240 ÷ 4,500 = 5.3%");
    return;
  }
  const stale=minutes(d.updated)>16||failed;
  const late=d.next&&minutes(d.next)>11;
  const gap=d.phase==="observing"&&d.market&&minutes(d.market)>22;
  const done=d.batches===75;
  const warn=stale?"공개 요약 갱신이 늦어져 마지막 기록을 표시합니다.":d.error?"PC 작업에서 오류가 감지됐습니다.":late?"훈련이 예정 시각보다 늦어지고 있습니다.":gap?"시세 기록이 지연되고 있습니다.":minutes(d.start)>10&&!d.phase?"모의매매 시작 기록을 확인하지 못했습니다.":"";
  set("sync","웹 갱신 "+when(d.updated)+" · 5분 간격");
  $("sync").classList.toggle("ok",!warn);
  $("alert").hidden=!warn;set("alert",warn);
  const total=d.batches*60,percent=Number((100*d.batches/75).toFixed(1));
  set("percent",percent);set("total",fmt(total));
  set("stage",stale?"이전 기록":done?"훈련 완료":late||d.error?"확인 필요":"훈련 중");
  set("round",d.batches+" / 75회차");set("stamp",when(d.trained)+" 훈련 기록");
  set("each",d.batches*6+"개");set("picked",d.chosen===null?"—":d.chosen+"개");
  const parts=Array.from({length:75},(_,i)=>{const x=document.createElement("i");if(i<d.batches)x.className="done";return x});
  $("bar").replaceChildren(...parts);
  set("lesson-number",fmt(total)+" ÷ 4,500 = "+percent+"%");
  set("lesson-text","한 회차에 60개씩, 지금까지 "+d.batches+"회차를 마쳤어요. 종목마다 "+(d.batches*6)+"개씩 시험한 셈이에요.");
  set("next-label",done?"훈련 완료":"다음 훈련");set("next",when(done?d.trained:d.next));
  set("next-info",done?"4,500개 조합 시험 완료":"매시 15분 · 종목별 전략 비교");
  set("review",when(d.review));set("start",when(d.start));
  set("review-info",d.reviewed?"검증 통과 "+d.passed+"개 · 채택 "+d.chosen+"개":"검증 기준 통과 후 AI 3개 중 2개 이상 찬성");
  set("countdown",d.phase?"첫 실행 기록 수신":remaining(d.start));
  ["s0","s1","s2"].forEach((k,i)=>$(k).classList.toggle("active",!stale&&i===(d.reviewed||d.phase?2:done?1:0)));
  set("vote-info",d.reviewed?"검토 완료":minutes(d.review)>0?"결과 대기":"검토 예정");
  d.votes.forEach((v,i)=>set("v"+i,v===null?(d.reviewed?(d.passed?"응답 없음":"검토 대상 없음"):"대기"):"찬성 "+v+" / 10개"));
  const phases={observing:"관찰 중",paused:"일시 정지",closed:"장 마감",starting:"시작 중"};
  set("market",d.halt?"진입 중단":stale||gap?"이전 기록":phases[d.phase]||(minutes(d.start)>0?"기록 대기":"시작 예정"));
  set("fresh",d.market?d.fresh+" / 10종목":"—");set("seen",when(d.market));
  set("notice",d.halt?"모의 자산의 낙폭 한도에 도달해 신규 진입을 막았습니다.":d.chosen===0?"채택된 전략이 없어 시세만 관찰합니다.":"채택된 전략과 유효한 시세, 진입 신호가 있어야 모의매매가 이뤄집니다.");
}
async function get(url,api){
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000);
  try{
    const r=await fetch(url,{cache:"no-store",credentials:"omit",signal:ctl.signal});
    if(!r.ok)throw Error();
    const json=await r.json();
    return check(api?JSON.parse(json.files["progress.json"].content):json);
  }finally{clearTimeout(timer)}
}
async function refresh(){
  if(busy)return;
  busy=true;$("refresh").disabled=true;
  try{
    let d;
    try{d=await get(raw+"?t="+Date.now(),false)}
    catch{d=await get("https://api.github.com/gists/"+id,true)}
    if(!data||Date.parse(d.updated)>=Date.parse(data.updated))data=d;
    failed=false;
    try{localStorage.setItem("alphadesk-public-v1",JSON.stringify(data))}catch{}
  }catch{failed=true}
  finally{draw();busy=false;$("refresh").disabled=false}
}
const pages=document.querySelectorAll("article");
let index=0,yes=1;
function route(){
  const match=location.hash.match(/^#guide(?:-([1-4]))?$/);
  const guide=!!match;
  index=guide?Number(match[1]||1)-1:0;
  $("home").hidden=guide;$("guide").hidden=!guide;
  $(guide?"guide-link":"home-link").setAttribute("aria-current","page");
  $(guide?"home-link":"guide-link").removeAttribute("aria-current");
  pages.forEach((a,i)=>a.hidden=i!==index);
  set("step",(index+1)+" / 4");
  $("back").disabled=index===0;
  set("forward",index===3?"진행 상황 보기":"다음 단계 →");
  window.scrollTo(0,0);
}
function demo(){
  Array.from($("vote-demo").children).forEach((b,i)=>b.setAttribute("aria-pressed",String(i===yes)));
  set("demo-result",!$("passed-demo").checked?"보류 · 검증 기준 미달":yes>=2?"모의 후보 채택 · 찬성 "+yes+"개":"보류 · 찬성 "+yes+"개");
}
Array.from($("vote-demo").children).forEach((b,i)=>b.onclick=()=>{yes=i;demo()});
$("passed-demo").onchange=demo;
$("back").onclick=()=>location.hash="guide-"+index;
$("forward").onclick=()=>location.hash=index===3?"home":"guide-"+(index+2);
$("refresh").onclick=refresh;
window.addEventListener("hashchange",route);
window.addEventListener("online",refresh);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
try{data=check(JSON.parse(localStorage.getItem("alphadesk-public-v1")))}catch{}
route();if(data)draw();refresh();
setInterval(()=>{if(!document.hidden)refresh()},60000);
