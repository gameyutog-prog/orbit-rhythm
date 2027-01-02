'use strict';
/* 昂闘 — 進行・カメラ・表示。勝敗は sim.js だけが決め、ここは計算結果を絵と音にする */
const NAME={kai:'カイ',shion:'シオン'},LV=[['壱','はじめての相手'],['弐','街の腕自慢'],['参','席を持つ者'],['肆','上席'],['伍','頂点']];
const SUN=LIGHT.dir.value.clone();
const col=i=>hex(G.A[i].b.skin.aura),col2=i=>hex(G.A[i].b.skin.aura2);
const G={mode:'boot',S:null,A:[],bots:[null,null],log:[],acc:0,slow:1,slowT:0,pause:false,who:'kai',lv:1,hl:null,tip:0};
const PW=[.7,.88,1,1.15,1.3]; // 相手の強さごとの威力
const fv=i=>G.S.fs[i],pos=i=>V3(G.A[i].x,G.A[i].y,G.A[i].z);

/* ───────── カメラ ───────── */
const CAM={p:V3(0,3,8),l:V3(0,1,0),fov:50,roll:0,yaw:0,cut:true,or:{a:.6,h:.18,d:5.2},
  set(p,l,fov,k,dt,roll=0){if(this.cut||k>=99){this.p.copy(p);this.l.copy(l);this.fov=fov;this.cut=false}else{const q=1-Math.exp(-k*dt);this.p.lerp(p,q);this.l.lerp(l,q);this.fov=lerp(this.fov,fov,q)}this.roll=roll},
  upd(dt,t){const S=G.S,me=pos(0),op=pos(1),C=S.cine,tall=innerHeight>innerWidth,wide=tall?1.5:1;
    if(G.mode==='intro'){const u=G.introT,i=u<1.05?1:0,q=pos(i),a=fv(i).a+(i?-.5:.6)+u*.16,k=i?u/1.05:(u-1.05)/1.15;if(this.in!==i){this.in=i;this.cut=true}if(u<2.2){const d=(2.9-k*.6)*wide;this.set(V3(q.x+Math.sin(a)*d,1.05+k*.25,q.z+Math.cos(a)*d),V3(q.x,1.22,q.z),36,99,dt,i?.05:-.05)}else this.fight(dt,me,op,wide,S,5);return this.out(dt,t)}
    this.in=null;
    if(G.mode==='demo'||G.mode==='replay'&&!C){const o=this.or,m=me.clone().lerp(op,.5),d=me.distanceTo(op);if(G.mode==='demo'){o.a+=dt*.11;o.h=.16}const R=(o.d*(G.mode==='demo'?1.05:1)+d*.55)*wide;this.set(V3(m.x+Math.sin(o.a)*R*Math.cos(o.h),Math.max(.25,m.y+1+Math.sin(o.h)*R),m.z+Math.cos(o.a)*R*Math.cos(o.h)),V3(m.x,m.y+1.05,m.z),44,6,dt);if(G.mode==='demo'&&!tall)this.shift=-.17;else this.shift=0;return this.out(dt,t)}
    this.shift=0;if(C)return this.cine(C,dt,t,wide);if(this.ck){this.ck='';if(G.mode!=='replay')this.cut=true}
    if(S.over&&S.win>=0){const w=pos(S.win),l=pos(1-S.win),u=S.over/60;if(u<1.7){const a=Math.atan2(l.x-w.x,l.z-w.z)+1.25+u*.2;const m=w.clone().lerp(l,.6);this.set(V3(m.x+Math.sin(a)*5.2*wide,m.y*.6+.8,m.z+Math.cos(a)*5.2*wide),V3(m.x,m.y+.9,m.z),46,5,dt,.05)}else{if(!this.won){this.won=1;this.cut=true}const a=fv(S.win).a+.45-(u-1.7)*.1;this.set(V3(w.x+Math.sin(a)*2.9*wide,1.0,w.z+Math.cos(a)*2.9*wide),V3(w.x+Math.cos(a)*-.35,1.28,w.z+Math.sin(a)*.35),38,8,dt,-.04)}return this.out(dt,t)}this.won=0;
    this.fight(dt,me,op,wide,S,11);this.out(dt,t)},
  fight(dt,me,op,wide,S,k){const dx=op.x-me.x,dz=op.z-me.z,d=Math.hypot(dx,dz),w=Math.atan2(dx,dz);if(this.cut)this.yaw=w;const near=1-sst(1.2,4.5,d);this.yaw+=SIM.wrap(w-this.yaw)*(1-Math.exp(-(d<1.6?2.6:7)*dt));const y=this.yaw+near*.3,s=Math.sin(y),c=Math.cos(y),hi=Math.max(me.y,op.y),R=(2.35+clamp(d*.13,0,1.7)+near*.3+hi*.5)*wide,sd=.72+near*.3,m=me.clone().lerp(op,clamp(.5+d*.01,.5,.62));const aw=fv(0).awk?3:0;
    this.set(V3(me.x-s*R-c*sd,me.y*.6+1.5+hi*.05+near*.05,me.z-c*R+s*sd),V3(m.x,1.08+me.y*.6+op.y*.3,m.z),52+aw+(fv(0).st==='dash'?5:0),k,dt)},
  cine(C,dt,t,wide){const i=C.i,f=fv(i),q=pos(i),o=pos(1-i),a=f.a,u=C.t+G.acc*60,F=(an,r,y)=>V3(q.x+Math.sin(a+an)*r*wide,y,q.z+Math.cos(a+an)*r*wide);const shot=(n,fn)=>{if(this.ck!==n){this.ck=n;this.cut=true}fn()};
    if(C.k==='awake'){if(u<20)shot('a0',()=>this.set(F(.5,.95+u*.006,1.5),V3(q.x,1.5,q.z),34,99,dt,-.07));else if(u<61)shot('a1',()=>{const k=(u-20)/41;this.set(F(.9-k*.9,3.1-k*.6,.35+k*.3),V3(q.x,1.15,q.z),44,99,dt,.06)});else shot('a2',()=>{const k=eo((u-61)/22);this.set(F(-.3,1.7+k*2.3,.75+k*.35),V3(q.x,1.2,q.z),54-k*6,99,dt,-.05)})}
    else{const m=q.clone().lerp(o,.5);
      if(u<29)shot('u0',()=>this.set(F(1.25+u*.004,2.3-u*.022,1.25),V3(m.x,1.5,m.z),40,99,dt,-.08));
      else if(u<60)shot('u1',()=>this.set(F(2.5,2.5,.3),V3(o.x,Math.max(1.6,o.y*.9+.3),o.z),u<36?60:24,99,dt,.1));
      else if(u<79)shot('u2',()=>this.set(F(1.9,3.4,q.y+.6),V3(m.x,q.y+1.5,m.z),58,99,dt,-.12));
      else if(u<192){const n=Math.floor((u-79)/28);shot('b'+n,()=>{const k=(u-79-n*28)/28,an=[1.35,-1.1,2.2,-1.9][n%4]+k*.45,r=[2.7,2.2,2.5,3.1][n%4]-k*.3;this.set(F(an,r,m.y+[1.1,.4,2.1,1][n%4]),V3(m.x,m.y+1.15,m.z),[50,58,54,50][n%4],99,dt,[.1,-.14,.12,-.08][n%4])})}
      else if(u<226)shot('u5',()=>{const k=(u-192)/34;this.set(F(.62,1.75-k*.3,q.y+1.05),V3(q.x,q.y+1.42,q.z),40-k*5,99,dt,-.12)});
      else if(u<252)shot('u6',()=>this.set(F(2.4,2.5,q.y+2.7),V3(m.x,m.y+.5,m.z),58,99,dt,.16));
      else shot('u7',()=>{const k=eo((u-252)/40);this.set(F(.9,3.9+k*2.6,.7+k*1.5),V3(m.x,.9+k*.2,m.z),58-k*12,99,dt)})}
    this.out(dt,t)},
  out(dt,t){const c=GFX.cam,S=SV.set.shake;const p=this.p.clone(),r=Math.hypot(p.x,p.z);if(r>18.7&&p.y<4.2){p.x*=18.7/r;p.z*=18.7/r}c.position.copy(p).addScaledVector(FX.kick,S);const sh=FX.shake*S;c.position.x+=Math.sin(t*83)*sh*.11;c.position.y=Math.max(.14,c.position.y+Math.sin(t*97+1)*sh*.11);c.position.z+=Math.sin(t*71+2)*sh*.08;if(Math.abs(c.fov-this.fov)>.01){c.fov=this.fov}if(this.shift)c.setViewOffset(innerWidth,innerHeight,innerWidth*this.shift,0,innerWidth,innerHeight);else c.clearViewOffset();c.updateProjectionMatrix();c.up.set(0,1,0);c.lookAt(this.l);c.rotateZ(this.roll+Math.sin(t*59)*sh*.02);c.updateMatrixWorld();const sh3=G.S.cine||G.mode==='intro'||G.S.over>100;if(sh3){const v=V3(.55,.95,.8).applyQuaternion(c.quaternion);v.y=Math.max(.62,v.y);LIGHT.dir.value.copy(v.normalize())}else LIGHT.dir.value.copy(SUN);
    for(let i=0;i<8;i++){const q=G.S.pil[i];if(q.hp<=0)continue;const me=G.A[0],ax=me.x-p.x,az=me.z-p.z,L=ax*ax+az*az||1,k=clamp(((q.x-p.x)*ax+(q.z-p.z)*az)/L,0,1);STAGE.pil[i].q.visible=Math.hypot(p.x+ax*k-q.x,p.z+az*k-q.z)>.8}}};

/* ───────── 計算側の出来事 → 絵と音 ───────── */
const calm=()=>SV.set.calm,live=()=>G.mode!=='demo';
function impact(n,inv){if(G.mode==='demo')return;if(calm()){FX.flash=.15;return}FX.bw=n;FX.invT=inv||0}
function shake(v){FX.shake=Math.max(FX.shake,v)}
function onEv(e,S){const f=S.fs[e.i],A=G.A[e.i],c=e.i!=null&&A?col(e.i):hex('#fff'),warm=hex('#ffd08a'),snd=live(),p=A?pos(e.i):V3();
  switch(e.k){
  case'mv':{const M=SIM.MV[e.mv];if(snd)SE.swing(!M.m1);if(M.n&&snd)UI.move(e.i,M.n);break}
  case'hit':{const k=e.d,big=e.heavy||e.ty==='blow'||e.ty==='slam'||e.ty==='launch',hc=f.awk?c:warm,q=V3(e.x,e.y,e.z);VFX.star(q.x,q.y,q.z,(big?.95:.5)+k*.02,hc,big?.2:.13);VFX.spark(q.x,q.y,q.z,big?22:9,hc,{a:e.a,w:big?1.4:1,v:big?15:10,up:e.ty==='launch'?13:6});VFX.ring(q.x,q.y,q.z,big?1.9:.9,hc,{face:1,d:big?.3:.2});G.A[1-e.i].b.flash.value=1;
    const w=e.a;FX.kick.set(Math.sin(w),e.ty==='launch'?.8:e.ty==='slam'?-.9:0,Math.cos(w)).multiplyScalar(big?.28:.07);shake(e.heavy?1:big?.6:.16);FX.chroma=Math.max(FX.chroma,e.heavy?1.3:big?.7:.12);
    if(big){const o=S.fs[1-e.i];VFX.puff(o.x,.1+o.y*.2,o.z,7,{a:w,v:6,s:.5});if(e.ty==='blow')VFX.ring(q.x,q.y,q.z,2.6,hc,{n:w,d:.35})}if(e.heavy){impact(4,2);FX.blur=.3;VFX.puff(q.x,.3,q.z,8,{a:w,v:12,s:.8});for(let j=0;j<4;j++)VFX.bolt(q,q.clone().add(V3(rnd(-2.4,2.4),rnd(-1,2),rnd(-2.4,2.4))),hc,.09)}
    if(snd){big?e.heavy?SE.heavy():SE.hit(12):SE.hit(k);UI.combo(e);if(!G.hot){G.hot=1;if(G.mode==='fight')AU.hot()}}break}
  case'whiff':break;
  case'block':VFX.spark(e.x,e.y,e.z,7,hex('#bfe4ff'),{v:7,up:4});VFX.ring(e.x,e.y,e.z,.9,hex('#9fd4ff'),{face:1,d:.2});shake(.15);if(snd)SE.guard();break;
  case'jguard':VFX.star(e.x,1.35,e.z,2.3,hex('#8fe9ff'),.26);VFX.ring(e.x,1.35,e.z,2.8,hex('#8fe9ff'),{face:1,d:.35});VFX.spark(e.x,1.35,e.z,26,hex('#8fe9ff'),{v:13,up:9});FX.chroma=.9;FX.flash=.18;shake(.5);if(snd){SE.just();UI.call(e.i,'見切り')}break;
  case'jdodge':VFX.ring(p.x,1.1,p.z,3.4,hex('#b8f4ff'),{face:1,d:.5});FX.tk=.75;FX.chroma=1;if(snd){SE.jd();UI.call(e.i,'紙一重')}break;
  case'counter':VFX.ring(p.x,1.2,p.z,2.4,c,{face:1,d:.35,s0:2.6});VFX.star(p.x,1.35,p.z,2.2,c,.3);impact(3);shake(.5);if(snd){SE.just();UI.call(e.i,'返し')}break;
  case'gbreak':VFX.spark(p.x,1.3,p.z,40,hex('#8fc8ff'),{v:12,up:9,s:1.6});VFX.ring(p.x,1.3,p.z,2.6,hex('#8fc8ff'),{face:1});shake(.8);if(snd){SE.brk();UI.call(1-e.i,'守り砕き')}break;
  case'dash':{const a=Math.atan2(f.dx,f.dz);VFX.puff(p.x,.05,p.z,5,{a:a+Math.PI,v:5,s:.38,d:.6});VFX.ring(p.x,.9,p.z,1.1,f.awk?c:hex('#ffffff'),{n:a,d:.22});if(snd)SE.dash();break}
  case'jump':VFX.puff(p.x,.05,p.z,5,{v:3.5,s:.3,d:.5});if(snd)SE.dash();break;
  case'chase':VFX.puff(p.x,.05,p.z,10,{v:6,s:.5});VFX.ring(p.x,.06,p.z,2.4,c,{d:.35});VFX.crack(p.x,p.z,1.2,c);shake(.3);if(snd)SE.dash();break;
  case'land':VFX.puff(f.x,.04,f.z,e.hard?12:4,{v:e.hard?7:3,s:e.hard?.6:.3,d:.6});if(snd)SE.thud(e.hard);break;
  case'ground':{const b=e.mv==='z3',R=b?4.2:e.mv==='dive'?1:2;if(b){p.x=f.x;p.z=f.z}VFX.crater(f.x,f.z,R,f.awk?c:warm);VFX.ring(f.x,.1,f.z,e.r*1.35,f.awk?c:hex('#fff2dc'),{d:.5});VFX.puff(f.x,.1,f.z,b?34:16,{v:b?15:9,s:b?1.1:.7,r:R*.8});VFX.rubble(f.x,.1,f.z,b?46:20,{v:b?11:7,up:b?14:9,s:b?1.5:1});shake(b?1.5:.8);FX.chroma=b?1.4:.5;if(b){impact(4,2);FX.blur=.35}if(snd)b?SE.boom():(SE.crash(),SE.thud(1));break}
  case'shot':VFX.ring(f.x+Math.sin(f.a),1.3,f.z+Math.cos(f.a),3,c,{n:f.a,d:.35});VFX.puff(f.x,.1,f.z,10,{a:f.a+Math.PI,v:9,s:.6});shake(.7);FX.blur=.18;if(snd){SE.boom();AU.s('ki',.5,1.4)}break;
  case'pillar':VFX.rubble(e.x,2,e.z,38,{a:Math.atan2(e.vx,e.vz),v:10,up:7,h:3.4,s:2,c:'#dccdc6'});VFX.rubble(e.x,4.4,e.z,9,{v:6,up:5,s:2.4,c:'#a53c48'});VFX.puff(e.x,.3,e.z,20,{v:6,s:1.1,up:3.2,d:1.3});shake(.8);STAGE.sync(S);if(snd)SE.crash();break;
  case'wall':VFX.rubble(e.x,Math.max(.6,e.y),e.z,e.hp?18:44,{a:e.a+Math.PI,v:e.hp?6:10,up:8,h:2,s:e.hp?1.2:2.2,c:'#d9c8c2'});VFX.puff(e.x,Math.max(.3,e.y),e.z,e.hp?10:24,{a:e.a+Math.PI,v:6,s:.9,d:1.1});VFX.ring(e.x,Math.max(1,e.y+.8),e.z,2.8,hex('#fff0dc'),{n:e.a,d:.35});shake(1);FX.chroma=.8;STAGE.sync(S);if(snd)SE.crash();break;
  case'thud':VFX.puff(e.x,.05,e.z,e.hard?16:6,{v:e.hard?8:3.5,s:e.hard?.7:.4});if(e.hard){VFX.crater(e.x,e.z,.95,warm);VFX.rubble(e.x,.1,e.z,16,{v:6,up:9});VFX.ring(e.x,.08,e.z,2.8,hex('#fff0dc'),{d:.35});shake(.75)}if(snd)e.hard?SE.crash():SE.thud();break;
  case'burst':VFX.ring(f.x,1.1,f.z,5.5,c,{face:1,d:.5});VFX.ring(f.x,.1,f.z,6,c,{d:.5});VFX.star(f.x,1.1,f.z,3,c,.3);VFX.spark(f.x,1.1,f.z,40,c,{v:16,up:10});VFX.puff(f.x,.1,f.z,18,{v:12,s:.7});shake(1);FX.flash=calm()?.1:.35;FX.flashC.copy(c);if(snd){SE.burst();UI.call(e.i,'脱出')}break;
  case'awake':if(snd){SE.awake();AU.setDuck(.25)}break;
  case'awakeBoom':VFX.crater(f.x,f.z,2.6,c);VFX.ring(f.x,.1,f.z,11,c,{d:.7});VFX.ring(f.x,1.2,f.z,8,c,{face:1,d:.6});VFX.star(f.x,1.2,f.z,4.5,c,.4);VFX.spark(f.x,1,f.z,60,c,{v:18,up:16});VFX.puff(f.x,.1,f.z,26,{v:17,s:.7,r:1.4});VFX.rubble(f.x,.1,f.z,36,{v:10,up:15,s:1.4});impact(5,3);shake(1.5);FX.chroma=.9;FX.blur=.2;if(snd){SE.awakeBoom();AU.setDuck(1);AU.hot();UI.cine('覚醒',e.i)}break;
  case'calm':VFX.ring(p.x,1,p.z,2,c,{face:1});break;
  case'grab':VFX.puff(p.x,.05,p.z,10,{a:f.a+Math.PI,v:8,s:.5});VFX.crack(p.x,p.z,1.6,c);if(snd)SE.dash();break;
  case'ult':G.ui=e.i;impact(2);if(snd){SE.hit(10);AU.setDuck(.35)}break;
  case'ultHit':VFX.crater(e.x,e.z,6,c);VFX.crater(e.x,e.z,3,c);VFX.ring(e.x,.1,e.z,17,c,{d:.9});VFX.ring(e.x,.15,e.z,11,hex('#ffffff'),{d:.6});VFX.ring(e.x,2,e.z,12,c,{face:1,d:.7});VFX.star(e.x,1,e.z,8,c,.5);VFX.spark(e.x,.5,e.z,120,c,{v:26,up:24,s:1.6});VFX.puff(e.x,.2,e.z,48,{v:30,s:1.15,d:1.3,up:3,r:2.6});VFX.rubble(e.x,.2,e.z,100,{v:16,up:20,s:2.2});impact(9,4);shake(2.6);FX.chroma=1.3;FX.blur=.25;if(snd){SE.boom();SE.brk();AU.setDuck(1);UI.ultDmg(S.fs[e.i])}break;
  case'ko':G.slow=.22;G.slowT=.95;impact(7,4);shake(1.4);FX.chroma=1.6;if(snd){SE.boom();AU.setDuck(0);UI.ko()}break;
  }
  UI.task(e,S)}
/* 演出の途中で毎歩出すもの */
function cineFx(S){const C=S.cine;if(!C)return;const f=S.fs[C.i],c=col(C.i),t=C.t,snd=live();
  if(C.k==='awake'){if(t>16&&t<62&&t%2===0){const a=rnd(TAU),r=rnd(.5,3.4);VFX.rubble(f.x+Math.sin(a)*r,.05,f.z+Math.cos(a)*r,1,{fl:rnd(1,2.6),v:1,s:.9})}if(t===18||t===40){VFX.crack(f.x,f.z,1.6+t*.05,c);shake(.3);if(snd)SE.thud(1)}if(t>20&&t<62)shake(.08+t*.004);return}
  const o=S.fs[1-C.i],y=ultY(t);
  if(t===29){VFX.star(o.x,1.7,o.z,2.8,c,.25);VFX.ring(o.x,1.6,o.z,3.6,c,{d:.35});VFX.crater(f.x,f.z,1.5,c);VFX.puff(f.x,.1,f.z,16,{v:9,s:.7});impact(4,2);shake(1);if(snd)SE.heavy()}
  if(t===58){VFX.crater(f.x,f.z,2,c);VFX.ring(f.x,.1,f.z,7,c,{d:.5});VFX.puff(f.x,.1,f.z,24,{v:12,s:.9});shake(.9);if(snd){SE.crash();SE.dash()}}
  if(t>=80&&t<190&&(t-80)%3===0){const b=(t-80)%12===0,q=V3(o.x-Math.sin(f.a)*.35+rnd(-.25,.25),y+1.2+rnd(-.4,.45),o.z-Math.cos(f.a)*.35+rnd(-.25,.25));VFX.star(q.x,q.y,q.z,b?1.8:1,Math.random()<.5?c:hex('#fff'),.1);VFX.spark(q.x,q.y,q.z,b?12:5,c,{a:f.a,w:2.2,v:14,up:8});if(b)VFX.ring(q.x,q.y,q.z,3.2,c,{n:f.a,d:.3});shake(b?.55:.25);FX.chroma=b?.8:.35;G.A[1-C.i].b.flash.value=.8;if(snd)b?SE.hit(9):SE.hit(4)}
  if(t===192&&snd){AU.setDuck(0);AU.muffle(1);AU.s('ki',.8,.7);UI.cine('昂界・百砕',C.i,1)}
  if(t>192&&t<226){const q=G.A[C.i].b.at('rh');VFX.spark(q.x+rnd(-.9,.9),q.y+rnd(-.9,.9),q.z+rnd(-.9,.9),2,c,{v:1.5,up:1.5,g:0});if(t%3===0)VFX.bolt(q,q.clone().add(V3(rnd(-1,1),rnd(-1,1),rnd(-1,1))),c,.07)}
  if(t===226){if(snd)SE.swing(1);AU.muffle(0);FX.blur=.4}}

/* ───────── 試合の進行 ───────── */
function newMatch(mode,o={}){const skins=[G.who,G.who==='kai'?'shion':'kai'];for(const a of G.A)GFX.sc.remove(a.b.g);G.A=skins.map(s=>{G.bodies[s]=G.bodies[s]||new Body(s);GFX.sc.add(G.bodies[s].g);return new Actor(G.bodies[s])});const seed=o.seed??(Math.random()*1e9|0);G.S=SIM.create(seed,o.opt||{});G.seed=seed;G.opt=o.opt||{};G.acc=0;G.slow=1;G.slowT=0;G.hot=0;VFX.reset();STAGE.sync(G.S);CAM.cut=true;CAM.won=0;G.mode=mode;FX.bw=FX.flash=FX.shake=FX.blur=FX.chroma=0;FX.invT=0;AU.muffle(0);AU.setDuck(1);UI.clear()}
function demo(){newMatch('demo');G.bots=[new Bot(G.seed+1,3),new Bot(G.seed+2,3)];for(const f of G.S.fs){f.rg=70}UI.show('title');AU.play('title');IN.on=false}
function fight(lv){G.lv=lv;G.train=false;newMatch('intro',{opt:{b:{pw:PW[lv]}}});G.bots=[null,new Bot(G.seed^0x5bd1,lv)];G.log=[];G.hl=null;G.cs=0;G.introT=0;AU.play('battle',TRACKS.battle.in);UI.show('hud');UI.names();IN.on=false;IN.clear();SV.plays++;save()}
function training(){G.train=true;newMatch('fight',{opt:{train:true}});G.bots=[null,null];G.log=[];G.introT=9;UI.show('hud');UI.names();IN.on=true;IN.clear();AU.play('battle',TRACKS.battle.in);UI.tasks()}
function stepOnce(){const S=G.S,I=G.bots;let inp;
  if(G.mode==='replay'){inp=G.log[S.f];if(!inp||S.f>=G.rEnd){return UI.replayEnd()}}
  else{const idle={x:0,z:0,b:0};inp=[I[0]?I[0].in(S,0):IN.on?IN.read(CAM.yaw):idle,I[1]?I[1].in(S,1):G.train?UI.dummy(S):idle];if(G.mode==='fight'&&!G.train)G.log.push(inp)}
  const m=S.fs[0].s.max;SIM.step(S,inp);
  if(G.mode==='fight'){const o=S.fs[1];if(o.cb.n===1&&o.cb.t<=1)G.cs=S.f;if(S.cine?.k==='ult'&&S.cine.i===0&&S.cine.t===1)G.cs=S.f;if(S.fs[0].s.max>m)G.hl={a:Math.max(0,G.cs-50),b:S.f+110,d:S.fs[0].s.max}}
  for(const e of S.ev)onEv(e,S);cineFx(S);
  if(S.over===200){if(G.mode==='demo')demo();else if(G.mode==='fight')finish()}}
function finish(){UI.clear();const g=SIM.grade(G.S,0),S=G.S;IN.on=false;G.mode='result';let rec=false;const order=['C','B','A','S','SS','SSS','零'],b=SV.best[G.lv];if(g.win){SV.wins++;if(!b||order.indexOf(g.r)>order.indexOf(b.r)||g.r===b.r&&S.time<b.t){SV.best[G.lv]={r:g.r,t:S.time};rec=true}}const md=Math.round(S.fs[0].s.max);if(md>(SV.best.dmg||0)){SV.best.dmg=md}save();AU.setDuck(1);AU.play('result');UI.result(g,rec)}
function replay(){if(!G.hl)G.hl={a:Math.max(0,G.log.length-420),b:G.log.length};const h=G.hl;newMatch('replay',{seed:G.seed,opt:G.opt});for(let i=0;i<h.a;i++)SIM.step(G.S,G.log[i]);STAGE.sync(G.S);G.rEnd=Math.min(h.b,G.log.length-1);G.rs=1;G.hot=1;CAM.or={a:fv(0).a+1.35,h:.12,d:4.4};UI.show('replay');UI.free=true;AU.play('battle',40)}

/* ───────── 表示 ───────── */
const UI={free:false,
  show(n){for(const s of document.querySelectorAll('.scr'))s.hidden=s.id!==n;document.body.dataset.scr=n;this.free=n==='replay';if(n==='title')this.title();if(n==='res'&&!document.body.classList.contains('touch'))$('#res button').focus({preventScroll:true})},
  title(){$('#lvs').innerHTML=LV.map(([k,t],i)=>{const b=SV.best[i];return`<button class="lv" data-lv="${i}"><b>${k}</b><span>${t}</span><i>${b?esc(b.r)+' '+(b.t/60).toFixed(1)+'秒':'未勝利'}</i></button>`}).join('');for(const b of document.querySelectorAll('#who button'))b.setAttribute('aria-pressed',b.dataset.w===G.who);$('#rec').textContent=SV.wins?`通算 ${SV.wins}勝 / ${SV.plays}戦　最大威力 ${SV.best.dmg||0}`:''},
  names(){$('#n0').textContent=NAME[G.who];$('#n1').textContent=NAME[G.who==='kai'?'shion':'kai'];$('#l1').textContent=G.train?'稽古':LV[G.lv][0];$('#tasks').hidden=!G.train;$('#bt').hidden=!G.train;document.documentElement.style.setProperty('--me',G.A[0].b.skin.aura);document.documentElement.style.setProperty('--op',G.A[1].b.skin.aura);this.h=[1,1]},
  clear(){for(const k of ['#mvA','#mvB','#callA','#callB','#cine','#ko','#cmb'])$(k).className='';this.cmbT=0;document.body.classList.remove('bars')},
  pop(s,t){const e=$(s);e.textContent=t;e.className='';void e.offsetWidth;e.className='go'},
  move(i,n){this.pop(i?'#mvB':'#mvA',n)},call(i,n){this.pop(i?'#callB':'#callA',n)},
  cine(n,i,big){const e=$('#cine');e.style.setProperty('--c',G.A[i].b.skin.aura);e.innerHTML=[...n].map((c,k)=>`<span style="--k:${k}">${c}</span>`).join('');e.className='';void e.offsetWidth;e.className='go'+(big?' big':'')},
  ko(){this.pop('#ko','決着')},
  combo(e){if(e.i!==0&&G.mode!=='replay')return;$('#cn').textContent=e.n;$('#cd').textContent=Math.round(e.total);const c=$('#cmb');c.className='';void c.offsetWidth;c.className='go';this.cmbT=1.1},
  ultDmg(f){this.pop('#callA','');$('#cn').textContent='百';$('#cd').textContent=Math.round(f.s.max);$('#cmb').className='go';this.cmbT=1.6},
  hud(dt){const S=G.S;if(document.body.dataset.scr!=='hud'&&G.mode!=='replay')return;for(let i=0;i<2;i++){const f=S.fs[i],h=f.hp/f.max;this.h[i]=['hurt','air','held'].includes(f.st)?Math.max(h,this.h[i]):damp(this.h[i],h,5,dt);$('#h'+i).style.transform=`scaleX(${h})`;$('#g'+i).style.transform=`scaleX(${this.h[i]})`;$('#r'+i).style.transform=`scaleX(${f.rg/100})`;$('#d'+i).style.transform=`scaleX(${f.gd/100})`;$('#p'+i).classList.toggle('full',f.rg>=100&&!f.awk);$('#p'+i).classList.toggle('awk',f.awk>0);$('#b'+i).classList.toggle('used',!f.bst)}
    const f=S.fs[0];$('#tm').textContent=S.train?'∞':Math.max(0,Math.ceil((S.limit-S.time)/60));const aw=f.awk>0;if(aw!==this.aw){this.aw=aw;for(const e of document.querySelectorAll('.sk'))e.querySelector('b').textContent=SIM.MV[(aw?'z':'s')+e.dataset.k].n}for(const e of document.querySelectorAll('.sk')){const k=+e.dataset.k-1,c=f.cds[k],M=SIM.MV['s'+e.dataset.k].cd;e.style.setProperty('--cd',clamp(c/M));e.classList.toggle('no',c>0)}
    const u=!aw&&f.rg>=100?'覚醒':aw&&f.ug?'百砕':['hurt','air'].includes(f.st)&&f.bst&&f.cb.n>1?'脱出':'';if(u!==this.ul){this.ul=u;for(const e of document.querySelectorAll('.ult')){e.classList.toggle('ready',!!u);e.querySelector('b').textContent=u||'昂'}}
    document.body.classList.toggle('bars',!!S.cine||G.mode==='intro'&&G.introT<2.2);if(this.cmbT>0){this.cmbT-=dt;if(this.cmbT<=0)$('#cmb').className=''}},
  /* 稽古の課題 */
  TK:[['m3','攻撃を3回つなぐ'],['fUp','3回のあと 跳ぶ で打ち上げ'],['chase','打ち上げた相手へ もう一度 跳ぶ'],['a3','空中で攻撃を3回、叩き落とす'],['s','技を4つとも使う'],['jd','相手の攻撃の寸前に避ける'],['jg','相手の攻撃の寸前に守る'],['aw','昂りをためて覚醒する'],['ult','覚醒中に 百砕 を当てる']],
  tasks(){this.dn={};this.sk=new Set();this.dm='stand';this.dt=0;this.draw();this.bt()},draw(){let cur=0;$('#tasks').innerHTML=this.TK.map(([k,t])=>{const d=this.dn[k],n=!d&&!cur++;return`<li class="${d?'ok':n?'cur':''}">${t}</li>`}).join('')},
  task(e,S){if(!G.train||G.mode!=='fight')return;const D=k=>{if(!this.dn[k]){this.dn[k]=1;SE.ring();this.draw()}};if(e.i===0){if(e.k==='hit'){if(e.mv==='m3')D('m3');if(e.mv==='fUp')D('fUp');if(e.mv==='a3')D('a3')}if(e.k==='chase')D('chase');if(e.k==='mv'&&/^[sz]\d/.test(e.mv)){this.sk.add(e.mv[1]);if(this.sk.size>3)D('s')}if(e.k==='jdodge')D('jd');if(e.k==='jguard')D('jg');if(e.k==='awakeBoom')D('aw');if(e.k==='ult')D('ult')}},
  bt(){$('#bt').textContent='相手: '+{stand:'立つ',atk:'攻撃してくる',guard:'守る'}[this.dm]},
  dummy(S){const q={x:0,z:0,b:0},f=S.fs[1],o=S.fs[0],d=SIM.dst(f,o);f.rg=0;o.rg=Math.max(o.rg,o.awk?0:Math.min(100,o.rg+.06));if(this.dm==='guard')q.b=SIM.BTN.GUARD;if(this.dm==='atk'){const w=Math.atan2(o.x-f.x,o.z-f.z);if(d>1.8){q.x=Math.sin(w)*.8;q.z=Math.cos(w)*.8}else if(++this.dt%95===0)q.b=SIM.BTN.ATK}return q},
  result(g,rec){const S=G.S,f=S.fs[0];this.show('res');document.body.classList.remove('bars');$('#rk').textContent=g.win?g.r:'敗';$('#rk').className=g.win?'':'lose';$('#rt').textContent=g.win?(rec?'自己最高を更新':'勝利'):S.time>=S.limit?'時間切れ':'あと '+Math.ceil(S.fs[1].hp/S.fs[1].max*100)+'%';
    $('#rl').innerHTML=[['一連の最大威力',Math.round(f.s.max)],['決着まで',(S.time/60).toFixed(1)+'秒'],['受けた被害',Math.round(f.s.taken/f.max*100)+'%'],['紙一重・見切り',f.s.jd+f.s.jg+'回'],['壁と柱にぶつけた',f.s.wall+'回']].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');const mx={被害:35,速さ:20,技の多さ:20,さばき:15,一撃:10};$('#rp').innerHTML=Object.entries(g.p).map(([k,v])=>`<div><span>${k}</span><i style="--v:${v/mx[k]}"></i><b>${v}/${mx[k]}</b></div>`).join('');const nx=$('#nx');nx.hidden=!g.win||G.lv>=4;},
  replayEnd(){const h=G.hl,o=CAM.or;replay();CAM.or=o},
  pause(){if(G.mode==='replay')return this.back();if(!['fight','intro'].includes(G.mode)&&!G.pause)return;G.pause=!G.pause;$('#pz').hidden=!G.pause;AU.hold(G.pause);IN.clear();if(G.pause)$('#pz button').focus({preventScroll:true})},
  blur(){if(['fight','intro'].includes(G.mode)&&!G.pause)this.pause()},
  back(){if(G.pause){G.pause=false;$('#pz').hidden=true;AU.hold(false)}demo()},
  opts(o){$('#op').hidden=!o;if(o){for(const k in SV.set){const e=$('#o-'+k);if(e)e.type==='checkbox'?e.checked=!!SV.set[k]:e.value=SV.set[k]}$('#op input').focus({preventScroll:true})}},
  init(){document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('#pad'))return;AU.init();SE.ui();const a=b.dataset.a;if(b.dataset.lv)return SE.ok(),fight(+b.dataset.lv);if(b.dataset.w){G.who=b.dataset.w;return demo()}
      if(a==='train')training();else if(a==='opt')this.opts(1);else if(a==='optx'){this.opts(0);save()}else if(a==='how')$('#ho').hidden=false;else if(a==='howx')$('#ho').hidden=true;else if(a==='again')G.train&&G.pause?(this.pause(),training()):(G.pause&&this.pause(),fight(G.lv));else if(a==='next')fight(G.lv+1);else if(a==='home')this.back();else if(a==='rep')replay();else if(a==='pause')this.pause();else if(a==='spd'){G.rs=G.rs===1?.4:G.rs===.4?.12:1;b.textContent='速さ '+{1:'ふつう',.4:'ゆっくり',.12:'超ゆっくり'}[G.rs]}else if(a==='stop'){G.rp=!G.rp;b.textContent=G.rp?'動かす':'止める'}else if(a==='dummy'){this.dm={stand:'atk',atk:'guard',guard:'stand'}[this.dm];this.bt();b.blur()}});
    for(const k of ['mus','se','shake','low','calm'])$('#o-'+k).addEventListener('input',e=>{const t=e.target;SV.set[k]=t.type==='checkbox'?+t.checked:+t.value;AU.vol();if(k==='low')GFX.size()});$('#view').addEventListener('wheel',e=>{if(this.free)CAM.or.d=clamp(CAM.or.d+e.deltaY*.004,1.8,12)},{passive:true})}};

/* ───────── 毎フレーム ───────── */
const bodyPts=['lh','rh','lf','rf'],lastP=[0,1].map(()=>bodyPts.map(()=>V3()));
function look(dt,t){const S=G.S,C=S.cine;
  for(let i=0;i<2;i++){const A=G.A[i],f=S.fs[i],c=col(i),aw=f.awk>0&&!(C&&C.k==='awake'&&C.i===i&&C.t<60),cu=C&&C.k==='awake'&&C.i===i?clamp(C.t/60):0;A.up=aw?.75:cu*1.1;A.upd(f,S.fs[1-i],S,dt,t,clamp(G.acc*60));const b=A.b;b.flash.value=Math.max(0,b.flash.value-dt*9);const gl=aw?.34+.08*Math.sin(t*9):cu*.4;b.hairG.value.copy(c).multiplyScalar(gl);b.eyeG.copy(c).multiplyScalar(aw?.8:cu>.25?.8:0);
    const q=VFX.aura[i],p=pos(i),on=aw||cu>.2,a=clamp(gl*2.6);q.visible=on&&!(S.over&&f.hp<=0);if(q.visible){const cam=GFX.cam.position;q.position.set(p.x-(cam.x-p.x)*.06,p.y+1.25,p.z-(cam.z-p.z)*.06);q.rotation.y=Math.atan2(cam.x-p.x,cam.z-p.z);q.scale.set(1.15,1.75,1);const u=q.material.uniforms;u.c.value.copy(c);u.c2.value.copy(col2(i));u.o.value=a;if(Math.random()<dt*7){const s=V3(p.x+rnd(-.5,.5),p.y+rnd(.1,1.7),p.z+rnd(-.5,.5));VFX.bolt(s,s.clone().add(V3(rnd(-.7,.7),rnd(-.6,.6),rnd(-.7,.7))),col2(i),.035,.07)}if(Math.random()<dt*16)VFX.spark(p.x+rnd(-.5,.5),p.y+.1,p.z+rnd(-.5,.5),1,c,{v:.4,up:3.5,dn:.6,g:-2,d:2})}
    const ult=C&&C.k==='ult'&&C.i===i,act=f.st==='atk'||ult;bodyPts.forEach((k,n)=>{const w=b.at(k),L=lastP[i][n],v=w.distanceTo(L)/Math.max(dt,.004);L.copy(w);const moving=act&&!S.stop?v>5.5&&v<90:VFX.trails[i*4+n].on&&S.stop>0;VFX.trail(i*4+n,w,moving,f.awk?c:hex('#ffe9cf'),n<2?.07:.1,dt)});
    const s=S.shots.find(s=>s.i===i),o=VFX.orb[i];o.visible=!!s;if(s){o.position.set(s.x,1.25,s.z);o.material.uniforms.c.value.copy(c);o.scale.setScalar(.9+.08*Math.sin(t*40));if(!S.stop&&Math.random()<dt*50){VFX.puff(s.x,.05,s.z,1,{v:3,s:.6});VFX.rubble(s.x,.05,s.z,2,{v:4,up:6});VFX.spark(s.x,1.2,s.z,3,c,{v:5})}}}
  const g=S.fs[0].awk?0:S.fs[1].awk?1:-1,F=STAGE.floor.material.uniforms;F.gk.value=damp(F.gk.value,g>=0?1:0,6,dt);if(g>=0){F.ga.value.copy(pos(g));F.ga.value.y=0;F.gac.value.copy(col(g))}
  const k=FX;k.shake=Math.max(0,k.shake-dt*3.4);k.kick.multiplyScalar(Math.exp(-13*dt));k.chroma=Math.max(0,k.chroma-dt*3.6);k.flash=Math.max(0,k.flash-dt*3);k.blur=damp(k.blur,0,7,dt);k.tk=Math.max(0,(k.tk||0)-dt*1.1);let dk=0,ln=0,tint=k.tk*.8;k.tint.set('#9fd8ff');
  if(C){if(C.k==='awake'){dk=C.t<62?.62*clamp(C.t/12):.3;ln=C.t>=62&&C.t<84?.5:0}else{dk=C.t<29?.35:C.t<80?.55:C.t<192?.72:C.t<252?.92:.25;ln=C.t>58&&C.t<78||C.t>=226&&C.t<252?.75:C.t>=80&&C.t<192?.3:0}}
  k.linesC.copy(hex('#ffffff'));if(!C){for(const f of S.fs)if(f.st==='atk'&&SIM.MV[f.mv].seek&&f.t>SIM.MV[f.mv].seek[0]&&f.t<SIM.MV[f.mv].seek[1])ln=.32;if(S.fs[0].awk>0||S.fs[1].awk>0)dk=.16}
  k.dark=damp(k.dark,dk,C?14:6,dt);k.lines=damp(k.lines,ln,16,dt);k.tintK=tint;LIGHT.shade.value.set('#a283ab').lerp(hex('#4a4170'),k.dark);LIGHT.tint.value.set('#ffffff').lerp(hex('#b9b4dd'),k.dark*.7);
  LIGHT.bo.value=k.bw>0?1:0;k.inv=k.bw>0&&k.invT>0;if(k.bw>0){const n=dt*60;k.bw-=n;k.invT-=n}}
let lastT=0,slowF=0,frames=0;
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.1,(now-lastT)/1000);lastT=now;if(G.mode==='boot')return;
  if(!G.pause&&!document.hidden){if(dt>1/34)slowF++;if(++frames>=150){if(slowF>75&&(GFX.k||1)>.5&&!window.__test){GFX.k=(GFX.k||1)*.8;GFX.size()}slowF=frames=0}}
  tick(dt)}
function tick(dt){AU.tick();if(G.pause){return}dt=Math.min(dt,.05);if(G.mode==='intro'){G.introT+=dt;if(!G.i0){G.i0=1}if(G.introT>2.2&&!G.beg){G.beg=1;CAM.cut=true;UI.pop('#ko','始');SE.ok()}if(G.introT>2.75){G.mode='fight';G.beg=0;IN.on=true}}
  if(G.slowT>0){G.slowT-=dt;if(G.slowT<=0)G.slow=1}
  const run=G.mode==='replay'&&G.rp?0:G.mode==='intro'||G.mode==='result'?0:G.mode==='replay'?G.rs*G.slow:G.slow;G.acc+=dt*run;let n=0;while(G.acc>=1/60&&n++<5){G.acc-=1/60;stepOnce();if(G.pause||G.mode==='boot')break}if(n>=5)G.acc=0;
  if(UI.free){CAM.or.a-=IN.look.x;CAM.or.h=clamp(CAM.or.h+IN.look.y,-.15,1.35)}IN.look.x=IN.look.y=0;
  const vd=G.mode==='replay'&&G.rp?0:G.mode==='replay'?dt*G.rs:dt*Math.max(G.slow,.3);FX.t+=dt;look(Math.max(vd,.0001),FX.t);CAM.upd(dt,FX.t);VFX.upd(vd*(G.S.stop>0?.35:1),GFX.cam);UI.hud(dt);
  const fc=G.S.cine?.k==='awake'?G.S.cine.i:1,p=GFX.scr(pos(fc).add(V3(0,1.1,0)));GFX.mF.uniforms.cn.value.set(clamp(p[0]),clamp(p[1]));GFX.render()}
addEventListener('pointerdown',()=>AU.init(),true);
window.addEventListener('load',()=>{const h=window.claude?.hot;try{h?.snapshot?.(()=>({save:SV}))}catch(e){}h?.ready?h.ready(boot):boot(h?.data)});
async function boot(hot){loadSave(hot);
  try{GFX.init($('#view'));await RIG.load();bindInput($('#view'));UI.init();G.bodies={};demo();$('#ld').remove();requestAnimationFrame(t=>{lastT=t;frame(t)})}catch(e){console.error(e);$('#ld').textContent='この端末では3Dを表示できませんでした。ブラウザを新しくするか、別の端末でお試しください。'}}
