'use strict';
/* 昂闘 — 戦いの計算。表示・音・時計・Math.random に触れない。同じ入力なら必ず同じ結果になる(再生と通信対戦の土台)。
   1歩=1/60秒。長さはm、速さはm/秒。 */
const SIM=(()=>{
const DT=1/60,RING=19,BTN={ATK:1,DASH:2,GUARD:4,JUMP:8,S1:16,S2:32,S3:64,S4:128,ULT:256};
const cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
/* hits: [発生, {d:威力, st:のけぞり, kb:押し, ty:種類}]  ty: hit / launch(打ち上げ) / blow(吹き飛ばし) / slam(叩きつけ) / heavy
   end=全体, can=次へつなげる時刻, r=届く距離, w=横幅(cos), fwd:[[開始,終了,速さ]] */
const MV={
 m1:{end:22,can:12,r:2.1,w:.3,hits:[[5,{d:3.2,st:24,kb:2.6}]],fwd:[[1,6,6.8]],m1:1},
 m2:{end:23,can:13,r:2.1,w:.3,hits:[[6,{d:3.2,st:25,kb:2.6}]],fwd:[[1,7,6.5]],m1:1},
 m3:{end:28,can:17,r:2.2,w:.2,hits:[[8,{d:4.2,st:30,kb:3}]],fwd:[[2,9,5.8]],m1:1},
 fBlow:{end:44,can:34,r:2.4,w:.2,hits:[[14,{d:7,ty:'blow',kb:17,up:4.2,brk:28}]],fwd:[[6,14,7]],fin:1},
 fUp:{end:42,can:22,r:2.2,w:.2,hits:[[11,{d:5.5,ty:'launch',kb:1.2,up:10.6,brk:22}]],fwd:[[3,11,5]],fin:1},
 fSlam:{end:46,can:34,r:2.2,w:.2,hits:[[15,{d:7,ty:'slam',kb:2.5,up:-14,brk:34}]],fwd:[[5,15,4]],fin:1},
 a1:{end:22,can:12,r:2.5,w:-.2,air:1,hits:[[6,{d:3.4,ty:'air',up:4.6}]],m1:1},
 a2:{end:23,can:13,r:2.5,w:-.2,air:1,hits:[[7,{d:3.4,ty:'air',up:4.6}]],m1:1},
 a3:{end:36,can:40,r:2.8,w:-.4,air:1,hits:[[10,{d:7.5,ty:'slam',kb:5,up:-24,brk:20}]],fin:1},
 dive:{end:60,can:60,r:2.3,w:-.5,air:1,dive:1,hits:[],fin:1},
 s1:{n:'連牙',cd:420,end:66,can:60,r:2.4,w:.1,hits:[[8,{d:1.7,st:16,kb:1.2}],[14,{d:1.7,st:16,kb:1.2}],[20,{d:1.7,st:16,kb:1.2}],[26,{d:1.7,st:16,kb:1.2}],[32,{d:1.7,st:20,kb:1.2}],[46,{d:5.5,ty:'blow',kb:12,up:3.5,brk:16}]],fwd:[[4,34,1.9],[38,46,6]],multi:1},
 s2:{n:'踏破',cd:540,end:54,can:46,r:2.1,w:.1,hits:[[16,{d:11,ty:'blow',kb:24,up:3.4,brk:36,heavy:1}]],seek:[10,26],fwd:[[10,26,25]],armor:0},
 s3:{n:'地砕き',cd:600,end:58,can:48,r:4.6,w:-2,ground:1,hits:[[24,{d:9,ty:'launch',kb:3,up:9.2,brk:40,heavy:1}]],fwd:[[8,20,3]]},
 s4:{n:'返し',cd:660,end:48,can:48,r:0,hits:[],counter:[3,30]},
 cnt:{end:40,can:34,r:3,w:-2,hits:[[6,{d:13,ty:'blow',kb:20,up:5,brk:50,heavy:1}]],inv:[0,20]},
 /* 覚醒中の技 */
 z1:{n:'連牙・嵐',cd:420,end:74,can:68,r:2.9,w:0,hits:[[8,{d:1.9,st:16,kb:1}],[12,{d:1.9,st:16,kb:1}],[16,{d:1.9,st:16,kb:1}],[20,{d:1.9,st:16,kb:1}],[24,{d:1.9,st:16,kb:1}],[28,{d:1.9,st:16,kb:1}],[32,{d:1.9,st:16,kb:1}],[36,{d:1.9,st:24,kb:1}],[54,{d:8,ty:'blow',kb:20,up:4.5,brk:40,heavy:1}]],fwd:[[4,38,2.6],[44,54,7]],multi:1,armor:1},
 z2:{n:'穿空',cd:540,end:52,can:44,r:2.6,w:0,hits:[[12,{d:15,ty:'blow',kb:34,up:3.6,brk:70,heavy:1}]],seek:[6,20],fwd:[[6,20,40]],armor:1},
 z3:{n:'天墜',cd:660,end:84,can:76,r:6.4,w:-2,ground:1,hits:[[46,{d:15,ty:'launch',kb:6,up:10,brk:100,heavy:1}]],leap:[8,46],inv:[6,46]},
 z4:{n:'零掌',cd:660,end:60,can:52,r:2,w:0,hits:[],shot:22,armor:1}};
const ULT_LEN=300,AWAKE_LEN=96,BURST_LEN=34;
const fighter=(x,a,o={})=>({x,y:0,z:0,vx:0,vy:0,vz:0,a,hp:o.hp||260,max:o.hp||260,pw:o.pw||1,rg:o.rg||0,awk:0,gd:100,st:'idle',t:0,mv:'',hit:0,chain:0,cT:0,air:0,stun:0,inv:0,slow:0,cds:[0,0,0,0],dcd:0,buf:0,bufT:0,prev:0,dx:0,dz:1,bst:1,wake:0,jd:0,ok:0,mx:0,mz:0,atkHeld:0,
  cb:{n:0,d:0,t:0,l:0,w:0,b:0,k:0},s:{dmg:0,taken:0,max:0,maxHits:0,jd:0,jg:0,hitsIn:0,wall:0,kinds:{},m1:0},last:'',ug:0});
const create=(seed=1,o={})=>({f:0,seed:seed>>>0,fs:[fighter(-3.2,Math.PI/2,o.a),fighter(3.2,-Math.PI/2,o.b)],pil:o.pil||[[-9,-7],[-9,7],[9,-7],[9,7],[0,-11],[0,11],[-14,0],[14,0]].map(([x,z])=>({x,z,hp:1})),wall:Array(20).fill(2),shots:[],stop:0,cine:null,over:0,win:-1,time:0,limit:o.limit??60*150,train:!!o.train,ev:[]});
function step(S,inp){S.ev=[];S.f++;const F=S.fs;
  for(let i=0;i<2;i++){const f=F[i],b=inp[i].b,pr=b&~f.prev;f.prev=b;f.mx=inp[i].x;f.mz=inp[i].z;f.held=b;if(pr){/* 使える技を押した直後の連打で、技の入力を消さない */const k=[16,32,64,128].findIndex(q=>f.buf&q);if(!(pr===BTN.ATK&&k>=0&&f.cds[k]<=0&&f.y<=0)){f.buf=pr;f.bufT=pr&240?40:14}}else if(!S.stop&&!S.cine&&f.bufT>0&&--f.bufT===0)f.buf=0}
  if(S.cine){cine(S);return S}
  if(S.stop>0){S.stop--;return S}
  if(!S.over){S.time++}
  for(let n=0;n<2;n++){const i=(n+S.f)&1,f=F[i];if(f.slow>0){f.slow--;if(S.f%3)continue}act(S,i)}
  shots(S);push(S);
  if(!S.over&&!S.train){if(F[0].hp<=0||F[1].hp<=0||S.time>=S.limit){S.over=1;S.win=F[0].hp<=0?1:F[1].hp<=0?0:F[0].hp/F[0].max>=F[1].hp/F[1].max?0:1;for(const f of F)if(f.hp<=0&&f.st!=='air'&&f.st!=='down'){f.st='air';f.t=0;f.vy=5;f.y=Math.max(f.y,.05)}S.ev.push({k:'ko',i:S.win})}}else if(S.over)S.over++;
  return S}
const face=(f,o,k=1)=>{const w=Math.atan2(o.x-f.x,o.z-f.z);f.a=wrap(f.a+wrap(w-f.a)*k)};
const dst=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const set=(f,st,mv='')=>{f.st=st;f.t=0;f.mv=mv;f.hit=0};
const free=f=>f.st==='idle'||f.st==='guard'||f.st==='dash';
function gain(f,v){if(!f.awk)f.rg=cl(f.rg+v,0,100)}
function start(S,i,mv){const f=S.fs[i],o=S.fs[1-i];set(f,'atk',mv);f.ok=0;if(dst(f,o)<9)face(f,o,1);else if(f.mx||f.mz)f.a=Math.atan2(f.mx,f.mz);S.ev.push({k:'mv',i,mv})}
/* 押されたボタンから次の行動を決める。to=いまの技を途中で切り替えるとき */
function decide(S,i){const f=S.fs[i],o=S.fs[1-i],b=f.buf,use=()=>{f.buf=0;f.bufT=0};if(!b||S.over)return false;const at=f.st==='atk',M=MV[f.mv],can=at&&f.t>=(M.n&&f.ok&&!M.multi?M.can-16:M.can),hitOK=at&&f.ok&&f.t>=M.can-3;
  if(b&BTN.ULT){if(f.awk&&!at||f.awk&&hitOK){if(f.ug){use();set(f,'grab');face(f,o);f.ug=0;S.ev.push({k:'grab',i});return true}}else if(!f.awk&&f.rg>=100&&(free(f)||can||hitOK)&&f.y<=0){use();f.rg=100;f.awk=60*17;f.ug=1;f.inv=20;S.cine={k:'awake',i,t:0,len:AWAKE_LEN};S.ev.push({k:'awake',i});return true}}
  const sk=b&BTN.S1?0:b&BTN.S2?1:b&BTN.S3?2:b&BTN.S4?3:-1;
  if(sk>=0&&f.y<=0&&(free(f)||can||hitOK&&!M.skill||f.st==='run')&&f.cds[sk]<=0){const mv=(f.awk?'z':'s')+(sk+1);if(!(at&&M.n&&f.t<M.can)){use();f.cds[sk]=MV[mv].cd;f.chain=0;start(S,i,mv);return true}}
  if(b&BTN.DASH&&f.dcd<=0&&f.y<=.01&&(free(f)||at&&f.t>=Math.min(M.can-4,10)&&!M.n||can)){use();const m=Math.hypot(f.mx,f.mz);f.dx=m>.2?f.mx/m:-Math.sin(f.a);f.dz=m>.2?f.mz/m:-Math.cos(f.a);set(f,'dash');f.dcd=38;f.chain=0;S.ev.push({k:'dash',i});return true}
  /* 3発目のあと: 跳ぶ=打ち上げ / 守る=叩きつけ(攻撃を同時に押さなくてよい) */
  if(!(b&BTN.ATK)&&b&(BTN.JUMP|BTN.GUARD)&&at&&f.mv==='m3'&&(can||hitOK)&&o.st==='hurt'){use();f.chain=0;f.cT=0;start(S,i,b&BTN.JUMP?'fUp':'fSlam');return true}
  if(b&BTN.JUMP&&f.y<=0&&(free(f)||can||hitOK)){use();
    if(o.st==='air'&&o.y>.6&&o.cb.l&&dst(f,o)<7){set(f,'chase');f.chain=0;face(f,o);S.ev.push({k:'chase',i})}else{set(f,'jump');f.vy=7.6;f.y=.01;S.ev.push({k:'jump',i})}return true}
  if(b&BTN.ATK){if(f.y>.3&&(f.st==='jump'||f.st==='float')){use();if(f.st==='float'){f.chain++;start(S,i,f.chain>=3?'a3':'a'+f.chain)}else{set(f,'atk','dive');f.vy=-15;face(f,o);S.ev.push({k:'mv',i,mv:'dive'})}return true}
    if(f.st==='float')return false;
    if(at&&M.air&&can&&f.chain<3){use();f.chain++;start(S,i,f.chain>=3?'a3':'a'+f.chain);return true}
    if(f.y<=0&&(free(f)||can&&!M.air)){use();if(at&&M.m1||f.cT>0)f.chain=f.chain%4+1;else f.chain=1;if(f.chain===4){f.chain=0;f.cT=0;start(S,i,f.held&BTN.JUMP?'fUp':f.held&BTN.GUARD?'fSlam':'fBlow')}else start(S,i,'m'+f.chain);return true}}
  return false}
function act(S,i){const f=S.fs[i],o=S.fs[1-i];f.t++;if(f.inv>0)f.inv--;if(f.dcd>0)f.dcd--;if(f.cT>0)f.cT--;for(let k=0;k<4;k++)if(f.cds[k]>0)f.cds[k]--;if(f.awk>0){f.awk--;f.rg=f.awk/(60*17)*100;if(!f.awk){f.rg=0;f.ug=0;S.ev.push({k:'calm',i})}}
  if(S.train){for(const c in f.cds)f.cds[c]=Math.min(f.cds[c],60)}
  if(f.st!=='guard'&&f.gd<100)f.gd=Math.min(100,f.gd+.28);
  if(f.cb.n&&!['hurt','air','down'].includes(f.st)&&++f.cb.k>14)f.cb={n:0,d:0,t:0,l:0,w:0,b:0,k:0};else if(['hurt','air'].includes(f.st)){f.cb.t++;f.cb.k=0}
  const sp=f.awk?7.2:5.8;
  switch(f.st){
  case'idle':{if(decide(S,i))break;if(f.held&BTN.GUARD&&!S.over){set(f,'guard');break}move(f,sp);if(dst(f,o)<11||!(f.mx||f.mz))face(f,o,.22);else f.a=wrap(f.a+wrap(Math.atan2(f.mx,f.mz)-f.a)*.25);break}
  case'guard':{if(decide(S,i))break;move(f,1.9);face(f,o,.3);if(!(f.held&BTN.GUARD)){set(f,'idle')}break}
  case'dash':{const v=f.t<11?17.5*(f.awk?1.15:1):17.5*Math.max(0,1-(f.t-10)/9);f.vx=f.dx*v;f.vz=f.dz*v;f.x+=f.vx*DT;f.z+=f.vz*DT;if(dst(f,o)<9)face(f,o,.2);if(f.t>=10&&decide(S,i))break;if(f.t>=12&&f.held&BTN.GUARD){set(f,'guard');break}if(f.t>=17)set(f,'idle');break}
  case'jump':{f.vy-=22*DT;f.y+=f.vy*DT;f.x+=f.mx*4.5*DT;f.z+=f.mz*4.5*DT;f.vx=f.mx*4.5;f.vz=f.mz*4.5;face(f,o,.15);if(decide(S,i))break;if(f.y<=0){f.y=0;f.vy=0;set(f,'idle');S.ev.push({k:'land',i})}break}
  case'chase':{const k=cl(f.t/9,0,1);const w=Math.atan2(f.x-o.x,f.z-o.z),tx=o.x+Math.sin(w)*1.15,tz=o.z+Math.cos(w)*1.15;f.x+=(tx-f.x)*.32;f.z+=(tz-f.z)*.32;f.y+=(Math.max(1.5,o.y)-f.y)*.34;face(f,o);if(o.st==='air'){o.vy=Math.max(o.vy,1.2);}if(f.t>=10){set(f,'float');f.vy=2.5;f.chain=0}break}
  case'float':{f.vy-=(f.t<16?6:20)*DT;f.y+=f.vy*DT;face(f,o,.3);if(decide(S,i))break;if(f.y<=0){f.y=0;f.vy=0;set(f,'idle');S.ev.push({k:'land',i})}break}
  case'grab':{const v=f.t<5?0:f.t<22?27:0;face(f,o,.2);f.x+=Math.sin(f.a)*v*DT;f.z+=Math.cos(f.a)*v*DT;f.vx=Math.sin(f.a)*v;f.vz=Math.cos(f.a)*v;if(f.t>=5&&f.t<23&&dst(f,o)<1.7&&o.inv<=0&&o.y<3&&!['down','dash'].includes(o.st)){f.awk=Math.max(1,f.awk-240);S.cine={k:'ult',i,t:0,len:ULT_LEN};o.y=0;const w=f.a;o.x=f.x+Math.sin(w)*1.15;o.z=f.z+Math.cos(w)*1.15;set(o,'held');S.ev.push({k:'ult',i});break}if(f.t>=46){set(f,'idle');f.ug=1;f.awk=Math.max(1,f.awk-120)}break}
  case'atk':{const M=MV[f.mv];
    if(M.fwd)for(const[a,b,v]of M.fwd)if(f.t>=a&&f.t<b){const near=dst(f,o)<1.25&&!M.leap;if(!near){const d=dst(f,o),w=M.m1&&!M.air&&d>1.9&&d<4?v*2:v;f.vx=Math.sin(f.a)*w;f.vz=Math.cos(f.a)*w;f.x+=f.vx*DT;f.z+=f.vz*DT}}
    if(M.seek&&f.t<M.seek[1])face(f,o,f.t<M.seek[0]?.35:.06);else if(f.t<6||M.multi)face(f,o,.25);
    if(M.inv&&f.t>=M.inv[0]&&f.t<M.inv[1])f.inv=Math.max(f.inv,2);
    if(M.leap){const[a,b]=M.leap;if(f.t>=a&&f.t<b){const k=(f.t-a)/(b-a);f.y=k<.55?8*(1-(1-k/.55)**3):8*(1-((k-.55)/.45)**2);if(k>.2&&k<.7){f.x+=(o.x-f.x)*.1;f.z+=(o.z-f.z)*.1}}else if(f.t===b)f.y=0}
    if(M.dive){f.vy-=10*DT;f.y+=f.vy*DT;f.x+=Math.sin(f.a)*7*DT;f.z+=Math.cos(f.a)*7*DT;if(f.y<=0){f.y=0;f.vy=0;S.ev.push({k:'land',i,hard:1});area(S,i,2.3,{d:6,ty:'slam',kb:3,up:-8,brk:22});set(f,'lag')}break}
    if(M.air){f.vy=f.t<M.can?0:f.vy-14*DT;f.y+=f.vy*DT;if(f.y<=0){f.y=0;f.vy=0;set(f,'lag');S.ev.push({k:'land',i});break}}
    if(M.shot===f.t){S.shots.push({i,x:f.x+Math.sin(f.a)*1.2,z:f.z+Math.cos(f.a)*1.2,a:f.a,t:0});S.ev.push({k:'shot',i})}
    for(let h=0;h<M.hits.length;h++){const[t,H]=M.hits[h];if(M.seek?f.t>=M.seek[0]+2&&f.t<M.seek[1]&&!f.hit:f.t===t){if(M.ground)S.ev.push({k:'ground',i,r:M.r,mv:f.mv});if(reach(f,o,M)){if(M.seek)f.hit=1;strike(S,i,H,M)}else if(!M.seek)S.ev.push({k:'whiff',i})}}
    /* 押しっぱなしでも続く / 基本の攻撃は途中から守りへ移れる */
    if(!f.buf&&f.held&BTN.ATK&&M.m1&&f.t>=M.can){f.buf=BTN.ATK;f.bufT=2}
    if(decide(S,i))break;if(M.m1&&!M.air&&f.t>=M.can&&f.held&BTN.GUARD&&!S.over){set(f,'guard');break}if(M.m1&&f.t===M.can)f.cT=26;if(f.t>=M.end){if(M.air&&f.y>0)set(f,'fall');else set(f,'idle');f.ok=0}break}
  case'fall':{f.vy-=22*DT;f.y+=f.vy*DT;if(f.y<=0){f.y=0;f.vy=0;set(f,'idle');S.ev.push({k:'land',i})}break}
  case'lag':if(f.t>=(f.buf?8:13))set(f,'idle');break;
  case'hurt':{if(burst(S,i))break;f.x+=f.vx*DT;f.z+=f.vz*DT;f.vx*=.86;f.vz*=.86;if(f.t>=f.stun)set(f,'idle');break}
  case'broke':{if(f.t>=78){set(f,'idle');f.gd=60}break}
  case'air':{if(burst(S,i))break;f.vy-=(f.cb.l&&f.fly!=='blow'?17:20)*DT;f.x+=f.vx*DT;f.z+=f.vz*DT;f.y+=f.vy*DT;const v=Math.hypot(f.vx,f.vz);
    if(v>7){for(let k=0;k<S.pil.length;k++){const p=S.pil[k];if(p.hp>0&&f.y<4&&Math.hypot(f.x-p.x,f.z-p.z)<1.25){p.hp=0;S.ev.push({k:'pillar',n:k,x:p.x,z:p.z,vx:f.vx,vz:f.vz});splat(S,i,4,.55);break}}
      const r=Math.hypot(f.x,f.z);if(r>RING-.8&&f.x*f.vx+f.z*f.vz>0){const a=Math.atan2(f.x,f.z),n=((Math.round(a/(2*Math.PI)*20)%20)+20)%20;if(S.wall[n]>0)S.wall[n]--;f.x=Math.sin(a)*(RING-.9);f.z=Math.cos(a)*(RING-.9);S.ev.push({k:'wall',n,a,x:f.x,y:f.y,z:f.z,hp:S.wall[n]});splat(S,i,4,-.28)}}
    if(f.y<=0&&f.vy<0){const hard=f.vy<-9;f.y=0;S.ev.push({k:'thud',i,hard,x:f.x,z:f.z});if(hard&&!f.cb.b&&f.hp>0){f.cb.b=1;f.vy=7.2;f.vx*=.4;f.vz*=.4;f.fly='bounce'}else{f.vy=0;set(f,'down')}}break}
  case'down':{f.x+=f.vx*DT;f.z+=f.vz*DT;f.vx*=.88;f.vz*=.88;f.inv=2;if(f.hp<=0&&!S.train)break;const q=f.held&(BTN.JUMP|BTN.DASH)?16:30;if(f.t>=q){set(f,'up');f.inv=34;f.cb={n:0,d:0,t:0,l:0,w:0,b:0,k:0}}break}
  case'up':if(f.t>=18){set(f,'idle')}break;
  case'burst':if(f.t>=BURST_LEN)set(f,'idle');f.y=Math.max(0,f.y-4*DT);break;
  }
  if(f.st!=='air'&&f.st!=='hurt'&&f.st!=='down'&&f.y<0)f.y=0;
  const r=Math.hypot(f.x,f.z);if(r>RING-.7){f.x*=(RING-.7)/r;f.z*=(RING-.7)/r}
  if(f.st!=='air')for(const p of S.pil)if(p.hp>0){const d=Math.hypot(f.x-p.x,f.z-p.z);if(d<1.15&&d>.001){if(f.st==='atk'&&MV[f.mv].seek&&f.awk){p.hp=0;S.ev.push({k:'pillar',n:S.pil.indexOf(p),x:p.x,z:p.z,vx:f.vx,vz:f.vz})}else{f.x=p.x+(f.x-p.x)/d*1.15;f.z=p.z+(f.z-p.z)/d*1.15}}}}
function move(f,sp){const k=Math.hypot(f.mx,f.mz)>.1?.34:.45;f.vx+=(f.mx*sp-f.vx)*k;f.vz+=(f.mz*sp-f.vz)*k;f.x+=f.vx*DT;f.z+=f.vz*DT}
function reach(f,o,M){const d=dst(f,o),dy=Math.abs(o.y-f.y);if(M.ground)return d<M.r&&o.y<2.2;if(d>M.r||dy>(M.air?2.6:2.1))return false;if(d<.9)return true;const w=Math.atan2(o.x-f.x,o.z-f.z);return Math.cos(wrap(w-f.a))>M.w}
function area(S,i,r,H){const f=S.fs[i],o=S.fs[1-i];S.ev.push({k:'ground',i,r,mv:'dive'});if(dst(f,o)<r&&o.y<1.6)strike(S,i,H,{})}
function splat(S,i,d,keep){const f=S.fs[i],o=S.fs[1-i];if(f.cb.w){f.vx*=.3;f.vz*=.3;return}f.cb.w=1;o.s.wall++;hurt(S,1-i,d);f.vx*=keep;f.vz*=keep;if(keep<0){f.vy=5.2;f.fly='splat'}S.stop=Math.max(S.stop,7)}
function hurt(S,i,d){const f=S.fs[i],o=S.fs[1-i];const k=Math.max(.45,.93**Math.max(0,o.cb.n-1));d=d*k*f.pw*(f.awk?1.12:1);o.hp=Math.max(S.train?1:0,o.hp-d);o.cb.d+=d;f.s.dmg+=d;o.s.taken+=d;if(o.cb.d>f.s.max)f.s.max=o.cb.d;if(o.cb.n>f.s.maxHits)f.s.maxHits=o.cb.n;if(S.train&&o.hp<=1)o.hp=o.max;return d}
function strike(S,i,H,M){const f=S.fs[i],o=S.fs[1-i];if(S.over>40)return;
  /* ぎりぎりでかわした */
  if(o.st==='dash'&&o.t<=12){if(!o.jd||S.f-o.jd>30){o.jd=S.f;o.s.jd++;f.slow=46;gain(o,14);o.dcd=0;S.ev.push({k:'jdodge',i:1-i})}return}
  if(o.inv>0||o.st==='held'||o.st==='burst')return;
  const oM=o.st==='atk'&&MV[o.mv];
  if(oM&&oM.counter&&o.t>=oM.counter[0]&&o.t<oM.counter[1]){o.ok=0;face(o,f,1);set(o,'atk','cnt');o.inv=20;S.stop=14;set(f,'hurt');f.stun=40;f.vx=f.vz=0;S.ev.push({k:'counter',i:1-i});return}
  const fr=Math.cos(wrap(Math.atan2(f.x-o.x,f.z-o.z)-o.a))>-.1;
  if(o.st==='guard'&&fr){if(o.t<=7){o.s.jg++;gain(o,16);o.gd=Math.min(100,o.gd+25);set(f,'hurt');f.stun=34;f.vx=-Math.sin(f.a)*5;f.vz=-Math.cos(f.a)*5;S.stop=11;S.ev.push({k:'jguard',i:1-i,x:(f.x+o.x)/2,z:(f.z+o.z)/2});o.buf=o.buf&BTN.GUARD?0:o.buf;return}
    o.gd-=H.brk||9;o.hp=Math.max(1,o.hp-H.d*.12*f.pw);o.x+=Math.sin(f.a)*.16;o.z+=Math.cos(f.a)*.16;f.ok=1;if(o.gd<=0){o.gd=0;set(o,'broke');S.stop=14;S.ev.push({k:'gbreak',i:1-i})}else{S.stop=Math.max(S.stop,4);S.ev.push({k:'block',i:1-i,x:(f.x+o.x)/2,y:f.y+1.25,z:(f.z+o.z)/2})}return}
  if(o.cb.n>=11){return}
  f.ok=1;o.cb.n++;o.s.hitsIn++;const key=f.mv||'x',rep=f.s.kinds[key]||0;f.s.kinds[key]=rep+1;gain(f,H.d*(f.last===key&&!M.multi?.55:1.15));f.last=key;gain(o,H.d*.7);if(!f.awk)0;
  const d=hurt(S,i,H.d),ty=H.ty||'hit',heavy=!!H.heavy,arm=oM&&oM.armor&&ty!=='launch'&&!heavy&&o.awk;
  S.ev.push({k:'hit',i,ty,heavy,d,n:o.cb.n,x:o.x*.7+f.x*.3,y:Math.max(f.y,o.y)+(ty==='slam'?1.5:ty==='launch'?1.1:1.3),z:o.z*.7+f.z*.3,a:f.a,mv:f.mv,total:o.cb.d});S.stop=Math.max(S.stop,heavy?15:ty==='hit'||ty==='air'?M.multi?2:4:10);if(arm)return;
  const end=o.cb.n>=10||o.cb.t>230;o.a=wrap(f.a+Math.PI);o.hit=0;o.chain=0;let vx=Math.sin(f.a),vz=Math.cos(f.a);if(M.ground){const w=Math.atan2(o.x-f.x,o.z-f.z);vx=Math.sin(w);vz=Math.cos(w)}
  if(end&&ty!=='slam'){set(o,'air');o.fly='blow';o.vx=vx*13;o.vz=vz*13;o.vy=5;o.y=Math.max(o.y,.1);o.cb.l=1;return}
  if(ty==='blow'){set(o,'air');o.fly='blow';o.vx=vx*H.kb;o.vz=vz*H.kb;o.vy=H.up;o.y=Math.max(o.y,.15)}
  else if(ty==='launch'){const again=o.cb.l;set(o,'air');o.fly='up';o.vx=vx*H.kb;o.vz=vz*H.kb;o.vy=again?5.5:H.up;o.y=Math.max(o.y,.1);o.cb.l=1}
  else if(ty==='slam'){set(o,'air');o.fly='slam';o.vx=vx*H.kb;o.vz=vz*H.kb;o.y=Math.max(o.y,.5);o.vy=H.up}
  else if(o.y>.05||ty==='air'){set(o,'air');o.fly='up';o.vx=vx*.8;o.vz=vz*.8;o.vy=H.up||3.4;if(ty==='air'){o.y+=(f.y-o.y)*.5}}
  else{set(o,'hurt');o.stun=H.st;o.vx=vx*H.kb;o.vz=vz*H.kb}}
function burst(S,i){const f=S.fs[i],o=S.fs[1-i];if(!(f.buf&BTN.ULT)||!f.bst||f.cb.n<2||f.hp<=0)return false;f.buf=0;f.bst=0;set(f,'burst');f.inv=BURST_LEN+14;f.vx=f.vz=f.vy=0;f.cb={n:0,d:0,t:0,l:0,w:0,b:0,k:0};if(dst(f,o)<6&&o.inv<=0){const w=Math.atan2(o.x-f.x,o.z-f.z);set(o,'hurt');o.stun=34;o.y=0;o.vx=Math.sin(w)*17;o.vz=Math.cos(w)*17}S.stop=12;S.ev.push({k:'burst',i});return true}
function shots(S){for(const s of S.shots){s.t++;s.x+=Math.sin(s.a)*19*DT;s.z+=Math.cos(s.a)*19*DT;const o=S.fs[1-s.i];for(let k=0;k<S.pil.length;k++){const p=S.pil[k];if(p.hp>0&&Math.hypot(s.x-p.x,s.z-p.z)<1.9){p.hp=0;S.ev.push({k:'pillar',n:k,x:p.x,z:p.z,vx:Math.sin(s.a)*14,vz:Math.cos(s.a)*14})}}
    if(!s.h&&Math.hypot(s.x-o.x,s.z-o.z)<1.9&&o.y<2.6){s.h=1;const f=S.fs[s.i],a=f.a;f.a=s.a;strike(S,s.i,{d:14,ty:'blow',kb:26,up:5,brk:100,heavy:1},{});f.a=a}if(Math.hypot(s.x,s.z)>RING+1)s.t=999}S.shots=S.shots.filter(s=>s.t<75)}
function push(S){const[a,b]=S.fs;if(['air','down','held'].includes(a.st)||['air','down','held'].includes(b.st)||Math.abs(a.y-b.y)>1.2)return;const d=dst(a,b)||.001,m=.95;if(d<m){const k=(m-d)/2/d,x=(a.x-b.x)*k,z=(a.z-b.z)*k;a.x+=x;a.z+=z;b.x-=x;b.z-=z}}
function cine(S){const C=S.cine,f=S.fs[C.i],o=S.fs[1-C.i];C.t++;
  if(C.k==='awake'){if(C.t===1){set(f,'cine','awake');if(['hurt'].includes(o.st))set(o,'idle')}f.t=C.t;if(C.t===62){S.ev.push({k:'awakeBoom',i:C.i});if(dst(f,o)<7&&o.y<2){const w=Math.atan2(o.x-f.x,o.z-f.z);o.vx=Math.sin(w)*13;o.vz=Math.cos(w)*13;if(o.st!=='air'&&o.st!=='down'){set(o,'hurt');o.stun=26}}}if(C.t>62&&o.st==='hurt'){o.x+=o.vx*DT;o.z+=o.vz*DT;o.vx*=.9;o.vz*=.9}if(C.t>=C.len){S.cine=null;set(f,'idle');f.cds=[0,0,0,0]}}
  else{if(C.t===1){set(f,'cine','ult')}f.t=C.t;o.t=C.t;if(C.t===252){const d=hurt(S,C.i,0);o.cb.n=0;const v=62*f.pw;o.hp=Math.max(S.train?1:0,o.hp-v);f.s.dmg+=v;o.s.taken+=v;f.s.max=Math.max(f.s.max,v);S.ev.push({k:'ultHit',i:C.i,x:o.x,z:o.z});for(let k=0;k<S.pil.length;k++){const p=S.pil[k];if(p.hp>0&&Math.hypot(p.x-o.x,p.z-o.z)<9){p.hp=0;S.ev.push({k:'pillar',n:k,x:p.x,z:p.z,vx:(p.x-o.x)*2,vz:(p.z-o.z)*2})}}}
    if(C.t>=C.len){S.cine=null;set(f,'idle');f.x-=Math.sin(f.a)*1.2;f.z-=Math.cos(f.a)*1.2;set(o,'down');o.vx=o.vz=0;if(S.train&&o.hp<=1)o.hp=o.max}}}
/* 勝敗の評価。0〜100 */
function grade(S,i){const f=S.fs[i],o=S.fs[1-i],hp=f.hp/f.max,kinds=Object.keys(f.s.kinds).length,sec=S.time/60;const p={被害:Math.round(35*Math.max(0,1-f.s.taken/f.max)),速さ:Math.round(20*cl(1-(sec-35)/85,0,1)),技の多さ:Math.round(20*cl(kinds/9,0,1)),さばき:Math.round(15*cl((f.s.jd+f.s.jg)/5,0,1)),一撃:Math.round(10*cl(f.s.max/62,0,1))};let n=0;for(const k in p)n+=p[k];const win=S.win===i;if(!win)n=Math.min(n,48);return{n,p,win,r:f.s.taken===0&&win?'零':n>=86?'SSS':n>=76?'SS':n>=66?'S':n>=54?'A':n>=40?'B':'C'}}
return{create,step,MV,BTN,RING,grade,ULT_LEN,AWAKE_LEN,BURST_LEN,dst,wrap}})();

/* 相手の思考。乱数は自分で持ち、出力は人と同じ「入力」だけ。強さ lv 0〜4 */
class Bot{
  constructor(seed,lv){this.s=seed>>>0||1;this.lv=lv;this.b=0;this.plan=null;this.wait=40;this.h=0;this.mem={dash:0,guard:0,atk:0}}
  r(){let t=this.s=this.s+0x6D2B79F5|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  in(S,i){const B=SIM.BTN,f=S.fs[i],o=S.fs[1-i],d=SIM.dst(f,o),lv=this.lv,w=Math.atan2(o.x-f.x,o.z-f.z),q={x:0,z:0,b:0};if(S.over||S.cine)return q;const go=(a,m=1)=>{q.x=Math.sin(a)*m;q.z=Math.cos(a)*m};this.wait--;
    const M=o.st==='atk'&&SIM.MV[o.mv];
    /* 受け: 反応の速さと確率だけが強さで変わる */
    if(M&&['idle','guard'].includes(f.st)&&d<(M.seek?9:M.ground?M.r+1:3.4)){if(this.saw!==o.mv+o.chain+(S.f-o.t)){this.saw=o.mv+o.chain+(S.f-o.t);this.re=this.r();this.del=Math.round(13-lv*2.3+this.r()*5)}const t0=M.seek?M.seek[0]:M.hits[0]?M.hits[0][0]:20;const p=[.1,.26,.48,.74,.92][lv];if(this.re<p){if(M.counter){if(d<3)go(w+Math.PI,.5);return q}if(this.re<p*(M.ground||M.n?.75:.35)){if(o.t>=Math.max(this.del*.5,t0-9)&&f.dcd<=0){go(w+(this.r()<.5?1.5:-1.5));q.b=B.DASH;return q}}else if(o.t>=Math.min(this.del,t0-2)){q.b=B.GUARD;this.h=10;return q}}}
    if(this.h>0){this.h--;q.b=B.GUARD;return q}
    if(['hurt','air'].includes(f.st)){if(f.bst&&f.cb.n>=4&&f.cb.d>16-lv*1.2&&this.r()<[0,.01,.03,.06,.1][lv])q.b=B.ULT;return q}
    if(f.st==='down'){q.b=this.r()<.3?B.JUMP:0;return q}
    if(f.rg>=100&&!f.awk&&d>2.5&&this.r()<.03+lv*.02){q.b=B.ULT;return q}
    /* 続き */
    if(f.st==='atk'||f.st==='float'){const K=f.st==='atk'?SIM.MV[f.mv]:null;if(f.st==='float'){q.b=f.t>3+(4-lv)*2?B.ATK:0;if(q.b&&f.prev&B.ATK)q.b=0;return q}
      if(f.ok&&f.t>=K.can-5){if(this.mk!==S.f-f.t){this.mk=S.f-f.t;this.nx=this.r();this.fn=this.r()}const keep=[.5,.68,.82,.92,.98][lv];if(this.nx<keep){if(f.mv==='fUp'){q.b=f.t%4<2?B.JUMP:0}else if(K.m1){const fin=this.fn;let b=B.ATK;if(f.mv==='m3'){if(fin<.35+lv*.04)b|=B.JUMP;else if(fin<.55)b|=B.GUARD}if(f.mv==='m2'&&fin<.25&&f.cds[0]<=0&&lv>1)b=B.S1;q.b=f.prev&B.ATK?b&~B.ATK:b}else if(K.fin&&!K.air&&lv>1&&d<7&&this.fn<.5){q.b=f.cds[1]<=0?B.S2:0}}}return q}
    if(o.st==='air'&&o.y>1&&o.cb.l&&d<5&&f.st==='idle'&&this.r()<.1+lv*.1){q.b=B.JUMP;return q}
    if(o.st==='broke'&&d>1.8){go(w);return q}
    /* 立ち回り */
    if(this.wait<=0||!this.plan){const r=this.r(),ag=[.42,.56,.68,.78,.86][lv];this.plan=f.ug&&f.awk&&r<.25+lv*.08&&d<7?'ult':r<ag?d>6&&f.cds[1]<=0&&this.r()<.45?'s2':d<4.4&&f.cds[2]<=0&&this.r()<.22?'s3':d<3&&f.cds[3]<=0&&this.r()<.1+lv*.02?'s4':'rush':r<ag+.1?'back':'side';this.wait=this.plan==='side'||this.plan==='back'?22+this.r()*[60,45,32,24,16][lv]|0:60;this.dir=this.r()<.5?1:-1}
    const P=this.plan,done=b=>{q.b=b;this.plan=null;this.wait=[34,24,15,9,5][lv]+this.r()*14|0};
    if(['down','up'].includes(o.st)){go(w+1.5*this.dir,.6);return q}
    if(P==='rush'){go(w);if(d>6&&f.dcd<=0&&this.r()<.03+lv*.015)q.b=B.DASH;if(d<1.95)done(B.ATK)}
    else if(P==='s2'||P==='s3'||P==='s4')done(B[P.toUpperCase()]);else if(P==='ult'){if(d<5.5)done(B.ULT);else go(w)}
    else if(P==='side')go(w+1.45*this.dir+(d<3?.5:-.2),.75);else go(w+Math.PI+.5*this.dir,.8);
    return q}}
if(typeof module!=='undefined')module.exports={SIM,Bot};
