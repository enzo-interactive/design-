{
// ===== Réglages =====
const STEP=45;        // degrés à tourner pour passer 1 photo (plus grand = plus lent)
const RES=.8;         // résistance du doigt (1 = aucune)
const BOOST=.4;       // plus on tourne vite, plus ça défile vite
const TENSION=.3;     // la molette "force" un peu avant de sauter au cran suivant
const SPRING=.32;     // raideur du ressort (saut au cran)
const DAMP=.62;       // amortissement (plus petit = plus de rebond)

// ===== Photos : 100 photos (la n°22 est retirée), ordre aléatoire =====
const FILES=[];for(let n=1;n<=101;n++)if(n!==22)FILES.push(n);
for(let i=FILES.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[FILES[i],FILES[j]]=[FILES[j],FILES[i]]}
let N=FILES.length; // = 100
const src=i=>'img/'+String(FILES[(i%N+N)%N]).padStart(3,'0')+'.jpg';

const knob=document.getElementById('knob'),rot=document.getElementById('rot');
const A=document.getElementById('a'),B=document.getElementById('b'),num=document.getElementById('num');
let raw=0,shown=-1,front=A,back=B,drag=false,last=0,lt=0;
let vis=0,vel=0,loop=null; // angle affiché + vitesse du ressort

// ===== Sons =====
let ac=null,buf=null,lastSnd=0,on=true;
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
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

// ===== Photos affichées =====
function setNum(i){num.textContent=String(i+1).padStart(3,'0')+' / '+N;knob.setAttribute('aria-valuenow',i+1);knob.setAttribute('aria-valuemax',N)}
function drop(i){FILES.splice(((i%N)+N)%N,1);N=FILES.length;shown=-1;show(notch())}  // photo manquante = sautée
const pre=i=>{const im=new Image();im.src=src((i+N)%N)};
function show(i){
  i=((i%N)+N)%N;if(i===shown)return;
  const moved=shown>=0;shown=i;
  back.onerror=()=>drop(i);
  back.src=src(i);
  back.onload=()=>{back.classList.remove('off');front.classList.add('off');[front,back]=[back,front]};
  setNum(i);
  for(let k=1;k<=3;k++){pre(i+k);pre(i-k)}
  if(moved){tick();try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}}
}

// ===== Molette mécanique : crans + ressort =====
const notch=()=>Math.round(raw/STEP);
function target(){
  const n=notch(),o=raw-n*STEP;
  const t=drag?Math.max(-6,Math.min(6,o*TENSION)):0;   // légère tension avant le saut
  return n*STEP+t;
}
function run(){
  if(loop)return;
  const f=()=>{
    vel=(vel+(target()-vis)*SPRING)*DAMP;vis+=vel;
    rot.setAttribute('transform','rotate('+vis+')');
    if(drag||Math.abs(vel)>.01||Math.abs(target()-vis)>.01)loop=requestAnimationFrame(f);
    else{vis=target();rot.setAttribute('transform','rotate('+vis+')');loop=null}
  };
  loop=requestAnimationFrame(f);
}
function move(d){raw+=d;show(notch());run()}
const ang=e=>{const r=knob.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))*180/Math.PI};

knob.addEventListener('pointerdown',e=>{unlock();music();e.preventDefault();drag=true;last=ang(e);lt=performance.now();knob.setPointerCapture(e.pointerId);run()});
knob.addEventListener('pointermove',e=>{
  if(!drag)return;
  const a=ang(e);let d=a-last;if(d>180)d-=360;if(d<-180)d+=360;last=a;
  const now=performance.now(),dt=Math.max(now-lt,1);lt=now;
  const g=RES*(1+Math.min(Math.abs(d)/dt*BOOST*2,1));  // vitesse selon la force
  move(d*g);
});
const end=()=>{if(drag){drag=false;raw=notch()*STEP;run()}};   // lâché = reste sur le cran, pas d'élan
knob.addEventListener('pointerup',end);knob.addEventListener('pointercancel',end);
let wt;
knob.addEventListener('wheel',e=>{unlock();e.preventDefault();drag=true;move(e.deltaY*.12*RES);clearTimeout(wt);wt=setTimeout(end,120)},{passive:false});
knob.addEventListener('keydown',e=>{unlock();
  if(e.key==='ArrowRight'||e.key==='ArrowUp'){raw=notch()*STEP+STEP;show(notch());run();e.preventDefault()}
  if(e.key==='ArrowLeft'||e.key==='ArrowDown'){raw=notch()*STEP-STEP;show(notch());run();e.preventDefault()}
});

// ===== Départ =====
A.onerror=()=>{A.onerror=null;drop(0)};A.src=src(0);shown=0;setNum(0);
for(let k=1;k<=3;k++){pre(k);pre(-k)}
rot.setAttribute('transform','rotate(0)');

// bloque le défilement de la page pendant qu'on tourne (iOS)
knob.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
knob.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());
}
