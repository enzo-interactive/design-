{
let N=101; const STEP=54;           // 54° de rotation = 1 photo
const RES=.8;                   // résistance (1 = aucune)
const BOOST=.4;                 // plus on tourne vite, plus ça défile vite
const FRICTION=.82;             // élan après lâcher (plus proche de 1 = plus long)
// ordre aléatoire, mélangé à chaque visite
const ORD=[...Array(N).keys()];
for(let i=N-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ORD[i],ORD[j]]=[ORD[j],ORD[i]]}
const src=i=>'img/'+String(ORD[(i%N+N)%N]+1).padStart(3,'0')+'.jpg';
const knob=document.getElementById('knob'),rot=document.getElementById('rot');
const A=document.getElementById('a'),B=document.getElementById('b'),num=document.getElementById('num');
let raw=0,shown=-1,front=A,back=B,drag=false,last=0,anim=null,lt=0,v=0;

// son de la molette
let ac=null,buf=null,lastSnd=0,on=true;
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}  // iPhone : son même en mode silencieux
const bg=new Audio('audio/musique.mp3');bg.loop=true;bg.preload='auto';bg.volume=.6;bg.setAttribute('playsinline','');
const sndBtn=document.getElementById('snd');
function music(){if(on&&bg.paused)bg.play().catch(()=>{})}
sndBtn.addEventListener('click',e=>{e.stopPropagation();unlock();on=!on;sndBtn.setAttribute('aria-pressed',on);sndBtn.textContent=on?'son on':'son off';on?music():bg.pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)bg.pause();else music()});
['pointerdown','touchend','click','keydown'].forEach(t=>document.addEventListener(t,()=>{unlock();music()},{passive:true}));
fetch('audio/click.wav').then(r=>r.arrayBuffer()).then(b=>{window._clk=b}).catch(()=>{});
function unlock(){
  try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();
    const g=ac.createBuffer(1,1,22050),s=ac.createBufferSource();s.buffer=g;s.connect(ac.destination);s.start(0);}
    if(ac.state!=='running')ac.resume();
    if(!buf&&window._clk&&!window._dec){window._dec=1;ac.decodeAudioData(window._clk.slice(0),d=>buf=d,()=>{window._dec=0})}
  }catch(e){}
}
function tick(){
  if(!on||!ac||!buf)return;const n=performance.now();if(n-lastSnd<35)return;lastSnd=n;
  try{const s=ac.createBufferSource();s.buffer=buf;s.connect(ac.destination);s.start()}catch(e){}
}
// si une photo manque dans img/, elle est simplement sautée
function drop(i){ORD.splice(((i%N)+N)%N,1);N=ORD.length;knob.setAttribute('aria-valuemax',N);shown=-1;show(idx(raw))}
const idx=r=>((Math.round(r/STEP)%N)+N)%N;
const pre=i=>{const im=new Image();im.src=src((i+N)%N)};
function show(i){
  if(i===shown)return;
  const dir=shown<0?0:1;shown=i;
  back.onerror=()=>drop(i);
  back.src=src(i);
  back.onload=()=>{back.classList.remove('off');front.classList.add('off');[front,back]=[back,front]};
  num.textContent=String(i+1).padStart(3,'0')+' / '+N;
  knob.setAttribute('aria-valuenow',i+1);
  for(let k=1;k<=3;k++){pre(i+k);pre(i-k)}
  if(dir)tick();
  if(dir)try{navigator.vibrate&&navigator.vibrate(6)}catch(e){}
}
// crans : la molette "colle" près de chaque cran
function draw(){
  const n=Math.round(raw/STEP)*STEP,o=raw-n,h=STEP/2;
  const d=n+Math.sign(o)*h*Math.pow(Math.abs(o)/h,1.4);
  rot.setAttribute('transform','rotate('+d+')');
  show(idx(raw));
}
const ang=e=>{const r=knob.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))*180/Math.PI};
function settle(){
  cancelAnimationFrame(anim);
  const t=Math.round(raw/STEP)*STEP;
  const f=()=>{raw+=(t-raw)*.22;if(Math.abs(t-raw)<.05)raw=t;draw();if(raw!==t)anim=requestAnimationFrame(f)};
  f();
}
knob.addEventListener('pointerdown',e=>{unlock();music();e.preventDefault();drag=true;last=ang(e);lt=performance.now();v=0;knob.setPointerCapture(e.pointerId);cancelAnimationFrame(anim)});
knob.addEventListener('pointermove',e=>{
  if(!drag)return;
  const a=ang(e);let d=a-last;if(d>180)d-=360;if(d<-180)d+=360;last=a;
  const now=performance.now(),dt=Math.max(now-lt,1);lt=now;
  const sp=Math.abs(d)/dt;                 // vitesse du doigt (°/ms)
  const g=RES*(1+Math.min(sp*BOOST*2,1));
  raw+=d*g;v=v*.6+(d*g/dt)*.4;draw();
});
function glide(){
  cancelAnimationFrame(anim);let t=performance.now();
  const f=()=>{const n=performance.now(),dt=Math.min(n-t,40);t=n;raw+=v*dt;v*=Math.pow(FRICTION,dt/16);draw();
    if(Math.abs(v)>.02)anim=requestAnimationFrame(f);else settle()};
  f();
}
const end=()=>{if(drag){drag=false;if(performance.now()-lt>80)v=0;Math.abs(v)>.05?glide():settle()}};
knob.addEventListener('pointerup',end);knob.addEventListener('pointercancel',end);
let wt;
knob.addEventListener('wheel',e=>{unlock();e.preventDefault();cancelAnimationFrame(anim);raw+=e.deltaY*.12*RES;draw();clearTimeout(wt);wt=setTimeout(settle,120)},{passive:false});
knob.addEventListener('keydown',e=>{unlock();
  if(e.key==='ArrowRight'||e.key==='ArrowUp'){raw=Math.round(raw/STEP)*STEP+STEP;settle();e.preventDefault()}
  if(e.key==='ArrowLeft'||e.key==='ArrowDown'){raw=Math.round(raw/STEP)*STEP-STEP;settle();e.preventDefault()}
});
A.onerror=()=>{A.onerror=null;drop(0)};A.src=src(0);shown=0;for(let k=1;k<=3;k++){pre(k);pre(-k)}
draw();
// bloque le défilement de la page pendant qu'on tourne (iOS)
knob.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
knob.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());
}
