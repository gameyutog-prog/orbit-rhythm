'use strict';
/* ゼロ距離 — 共通部品: 数学・保存・音・入力 */
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a);
const angd=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d},dist=(a,b,c,d)=>Math.hypot(a-c,b-d),ease=t=>1-(1-t)**3,damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a},$=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);

/* ---------- 保存 ---------- */
const SAVE_KEY='zero-distance.v1';
const fresh=()=>({v:1,open:1,best:{},hist:{},tech:{},steel:6,own:{},board:[],pity:0,endless:0,gauntlet:0,tut:0,set:{mus:.8,se:.8,shake:1,stop:1,low:0}});
let SV=fresh();
const mergeSave=d=>{const f=fresh();if(!d||typeof d!=='object'||d.v!==1)return f;for(const k in f){if(d[k]===undefined||typeof d[k]!==typeof f[k]||Array.isArray(d[k])!==Array.isArray(f[k]))continue;f[k]=k==='set'?{...f.set,...d.set}:d[k]}return f};
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(SV))}catch(e){}}
function loadSave(hot){let d=null;try{d=JSON.parse(localStorage.getItem(SAVE_KEY))}catch(e){}SV=mergeSave(d||hot?.save)}

/* ---------- 音 ----------
   曲を足すときは music/ にファイルを置き、TRACKS に1行書く。gain は音量合わせ、in/out は無音を除いたループ範囲(秒)。 */
const TRACKS={
  title:{src:'music/title.mp3',gain:1.25,in:2,out:270},
  battle:{src:'music/battle.mp3',gain:.5,in:.4,out:150},
  city:{src:'music/city.mp3',gain:1.05,in:1.9,out:205},
  credits:{src:'music/credits.mp3',gain:.8,in:1,out:166}};
const AU={ctx:null,buf:{},deck:null,want:null,open:1,
  init(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const c=this.ctx=new AC({latencyHint:'interactive'});
    const comp=c.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4;comp.connect(c.destination);
    this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=18000;this.lp.Q.value=.7;this.mg=c.createGain();this.sg=c.createGain();this.lp.connect(this.mg);this.mg.connect(comp);this.sg.connect(comp);this.vol();
    const n=this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    for(const k of ['slash','big','parry','just','slam','down','break','swing','ok','forge'])fetch(`se/${k}.mp3`).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>c.decodeAudioData(b)).then(b=>this.buf[k]=b).catch(()=>{});
    if(this.want)this.play(this.want)},
  vol(){if(!this.ctx)return;this.mg.gain.setTargetAtTime(SV.set.mus*.75,this.ctx.currentTime,.05);this.sg.gain.setTargetAtTime(SV.set.se,this.ctx.currentTime,.05)},
  play(name){this.want=name;if(!this.ctx||this.deck?.name===name)return;this.fade(this.deck,1);this.deck=this.mkDeck(name)},
  mkDeck(name){const t=TRACKS[name],c=this.ctx;try{const el=new Audio(t.src);el.preload='auto';const g=c.createGain();g.gain.value=0;g.gain.setTargetAtTime(t.gain,c.currentTime,.25);c.createMediaElementSource(el).connect(g);g.connect(this.lp);
      el.addEventListener('loadedmetadata',()=>{try{el.currentTime=t.in}catch(e){}},{once:true});el.addEventListener('ended',()=>{el.currentTime=0;el.play().catch(()=>{})});el.play().catch(()=>{});return{name,el,g,t}}catch(e){return null}},
  fade(d,s){if(!d)return;d.g.gain.cancelScheduledValues(this.ctx.currentTime);d.g.gain.setTargetAtTime(0,this.ctx.currentTime,s/3);setTimeout(()=>{d.el.pause();d.el.removeAttribute('src');d.g.disconnect()},s*1000+300)},
  tick(){const d=this.deck;if(d&&d.el.currentTime>d.t.out){this.deck=this.mkDeck(d.name);this.fade(d,1.5)}},
  /* o: 0=こもる 1=全開。熱がそのまま曲の明るさになる */
  filter(o){if(!this.ctx)return;this.open=o;this.lp.frequency.setTargetAtTime(420*Math.pow(18000/420,clamp(o)),this.ctx.currentTime,.12)},
  pause(p){const e=this.deck?.el;if(!e)return;p?e.pause():e.play().catch(()=>{})},
  se(k,v=1,r=1){const c=this.ctx;if(!c||!this.buf[k])return;const s=c.createBufferSource(),g=c.createGain();s.buffer=this.buf[k];s.playbackRate.value=r*rnd(.97,1.03);g.gain.value=v;s.connect(g);g.connect(this.sg);s.start()},
  tone(f0,f1,d,v=.2,type='sine',at=0){const c=this.ctx;if(!c)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(this.sg);o.start(t);o.stop(t+d+.02)},
  hiss(f,d,v=.2,q=1,type='bandpass'){const c=this.ctx;if(!c)return;const t=c.currentTime,s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(this.sg);s.start(t,Math.random());s.stop(t+d)}};
const SE={
  swing(n){AU.se(n===2?'slash':'swing',n===2?.5:.45,1+n*.06);AU.hiss(2600,.09,.1)},
  hit(h){AU.tone(190,60,.13,.3,'triangle');AU.hiss(1400,.07,.22);if(h)AU.se('big',.35)},
  glint(){AU.tone(2350,2350,.16,.1);AU.tone(3520,3520,.1,.05)},
  parry(){AU.se('parry',.6);AU.tone(900,500,.12,.12,'triangle')},
  just(){AU.se('just',.65);AU.tone(1568,1568,.5,.15);AU.tone(2349,2349,.6,.09,'sine',.03);AU.tone(110,50,.2,.3)},
  dash(){AU.hiss(900,.16,.16,.6)},
  jdodge(){AU.tone(1200,260,.35,.14,'triangle');AU.hiss(4200,.25,.1)},
  hurt(){AU.tone(150,38,.35,.5,'sawtooth');AU.hiss(500,.25,.35,.5)},
  slam(){AU.se('slam',.35);AU.tone(90,32,.4,.45)},
  beam(){AU.tone(70,64,.5,.16,'sawtooth');AU.hiss(3000,.4,.07)},
  shot(){AU.tone(620,300,.09,.05,'square')},
  broke(){AU.se('break',.7);AU.tone(300,40,.7,.4,'triangle')},
  fin(){AU.se('big',.9);AU.se('down',.55)},
  ui(){AU.tone(520,700,.06,.08,'triangle')},ok(){AU.se('ok',.4)},no(){AU.tone(180,120,.14,.14,'square')}};

/* ---------- 入力 ---------- */
const IN={x:0,y:0,q:[],keys:{},stick:null,
  press(a){if(this.on)this.q.push(a)},on:false,
  read(){let x=(this.keys.r?1:0)-(this.keys.l?1:0),y=(this.keys.d?1:0)-(this.keys.u?1:0);if(this.stick){x+=this.stick.x;y+=this.stick.y}
    const gp=navigator.getGamepads?[...navigator.getGamepads()].find(Boolean):null;if(gp){if(Math.hypot(gp.axes[0],gp.axes[1])>.2){x+=gp.axes[0];y+=gp.axes[1]}const m={2:'atk',0:'dash',1:'ult',3:'par',5:'par',4:'dash',7:'atk',9:'pause'};this.gp=this.gp||{};for(const i in m){const p=!!gp.buttons[i]?.pressed;if(p&&!this.gp[i])m[i]==='pause'?UI.togglePause():this.press(m[i]);this.gp[i]=p}}
    const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}this.x=x;this.y=y}};
const KMAP={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'},KACT={KeyJ:'atk',KeyZ:'atk',KeyK:'par',KeyX:'par',Space:'dash',ShiftLeft:'dash',KeyL:'ult',KeyC:'ult',KeyE:'ult'};
addEventListener('keydown',e=>{AU.init();if(e.target.matches?.('input,textarea'))return;if(KMAP[e.code]&&IN.on){IN.keys[KMAP[e.code]]=1;e.preventDefault()}if(KACT[e.code]&&IN.on){if(!e.repeat)IN.press(KACT[e.code]);e.preventDefault()}if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat)UI.togglePause()});
addEventListener('keyup',e=>{if(KMAP[e.code])IN.keys[KMAP[e.code]]=0});addEventListener('blur',()=>{IN.keys={};IN.stick=null});
function bindInput(el){let sid=null,ox=0,oy=0;const k=$('#knob'),b=$('#stick');
  el.addEventListener('contextmenu',e=>e.preventDefault());
  el.addEventListener('pointerdown',e=>{AU.init();if(!IN.on)return;if(e.pointerType==='mouse'){IN.press(e.button===2?'par':'atk');return}document.body.classList.add('touch');if(e.clientX<innerWidth*.55&&sid===null){sid=e.pointerId;ox=e.clientX;oy=e.clientY;b.style.transform=`translate(${ox-55}px,${oy-55}px)`;b.classList.add('on');k.style.transform='';IN.stick={x:0,y:0}}});
  addEventListener('pointermove',e=>{if(e.pointerId!==sid)return;let x=(e.clientX-ox)/46,y=(e.clientY-oy)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}IN.stick={x,y};k.style.transform=`translate(${x*34}px,${y*34}px)`});
  const up=e=>{if(e.pointerId===sid){sid=null;IN.stick=null;b.classList.remove('on')}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
  document.querySelectorAll('#pad button').forEach(x=>x.addEventListener('pointerdown',e=>{e.preventDefault();AU.init();IN.press(x.dataset.a)}))}
