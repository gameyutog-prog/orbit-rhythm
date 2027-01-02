'use strict';
/* ボス: 姿(model)と技(atk)。技はジェネレーターで、yield 秒 だけ待つ。
   金(1)=弾ける。赤(0)=避けるだけ。弾く合図の光は、いつも当たる一定時間前に出る。 */
const g1=1,r0=0;
const wk=b=>{ /* 腕のふりかぶり。0→1 でためて、打った瞬間に -1 へ跳ねる */ if(b.wT<b.wD)return ease(clamp(b.wT/b.wD))*.9;const k=(b.wT-b.wD)/.45;return k<1?-1+k:0};
const bm=()=>{const w=G.pal;const a=cel(w.body,w.shade,w.rim,{fog:0}),d=cel(w.mid,w.lo,w.hi,{fog:0}),e=new THREE.MeshBasicMaterial({color:'#fff'});return{a,d,e,all:[a,d]}};

const BOSSES=[
{id:'kannuki',n:'カンヌキ',k:'閉',sub:'門を守るもの',hp:[620,760],track:'battle',r:1.5,par:95,
 say:['ここから先は、閉まっている。','ずっと前から、だれかが内側で押さえている。'],end:'門のむこうは、思ったより近かった。',
 model(){const m=bm(),g=grp(GFX.scene),c=grp(g,0,2.6,0);const L=part(c,box(1.15,3,.55),m.a,-.62,0,0),R=part(c,box(1.15,3,.55),m.a,.62,0,0);for(const s of [L,R]){part(s,box(.95,.16,.62),m.d,0,1,0);part(s,box(.95,.16,.62),m.d,0,-1,0);part(s,sph(.09,8),m.e,s===L?.4:-.4,0,.31,{ink:0})}const roof=part(c,flat(cyl(1.1,2,.5,4)),m.d,0,1.85,0,{r:[0,Math.PI/4,0],s:[1.1,1,.6]});
  const arms=[-1,1].map(s=>{const a=grp(c,s*1.7,.7,0);part(a,sph(.42,14),m.d);const f=grp(a);part(f,box(.45,.45,2.5),m.a,0,0,1.25);part(f,box(.75,.75,.7),m.d,0,0,2.5);return{a,f}});
  return{g,m,upd(b,dt){const k=wk(b);c.position.y=2.6+Math.sin(G.t*1.6)*.12-(b.down?1:0);c.rotation.x=b.down?.5:k<0?k*-.25:-k*.14;L.position.x=-.62-(b.open||0);R.position.x=.62+(b.open||0);arms.forEach((a,i)=>{const on=b.arm==='B'||b.arm===(i?'R':'L'),s=i?1:-1;let rx=.6,ry=s*.35;if(on&&k>0){rx=.1;ry=s*(.35+k*1.7)}if(on&&k<0){rx=.45;ry=s*(-1.1*-k+.35)}if(b.arm==='S'){rx=k>0?.6-k*2.3:.9;ry=s*.15}a.f.rotation.x=lerp(a.f.rotation.x,rx,1-Math.exp(-(k<0?40:12)*dt));a.f.rotation.y=lerp(a.f.rotation.y,ry,1-Math.exp(-(k<0?40:12)*dt))})}}},
 atk:[
  {n:'横木',p:0,near:1,*f(b,S){yield*S.near(3.2,.7);S.arc(g1,{r:4.6,half:1.25,t:.95,arm:'R'});yield 1.3}},
  {n:'二度打ち',p:0,near:1,*f(b,S){yield*S.near(3.2,.6);S.arc(g1,{r:4.6,half:1.25,t:.85,arm:'L'});yield .88;S.arc(g1,{r:4.6,half:1.25,t:.6,arm:'R'});yield 1}},
  {n:'落とし戸',p:0,*f(b,S){b.arm='S';S.circ(r0,{x:P.x,z:P.z,r:2.6,t:.95,wind:1});yield 1;S.wave({x:b.x,z:b.z,v:8});yield .9}},
  {n:'閂投げ',p:0,*f(b,S){for(let i=0;i<3;i++){b.face();S.wind(.35,'R');yield .38;S.shot(g1,b.x,b.z,S.ang(),9.5,.42);yield .22}yield .8}},
  {n:'三度打ち',p:1,near:1,*f(b,S){yield*S.near(3.2,.5);S.arc(g1,{r:4.8,half:1.3,t:.7,arm:'R'});yield .73;S.arc(g1,{r:4.8,half:1.3,t:.45,arm:'L'});yield .48;S.arc(g1,{r:5,half:1.6,t:.95,arm:'B'});yield 1.35}},
  {n:'地鳴り',p:1,*f(b,S){yield*S.go(0,0,.5);for(let i=0;i<3;i++){S.wind(.5,'S');yield .52;S.wave({x:b.x,z:b.z,v:9});SE.slam();G.shake=.5;yield i===1?.55:.25}yield .9}},
  {n:'門扉',p:1,*f(b,S){const a=S.ang(),s=Math.random()<.5?1:-1;for(let i=0;i<5;i++){const o=(i-2)*s*2.7;S.line(r0,{x:b.x*.2+Math.cos(a)*o-Math.sin(a)*14,z:b.z*.2-Math.sin(a)*o-Math.cos(a)*14,a,len:28,w:1.3,t:.8});yield .24}yield 1}},
  {n:'締めだし',p:1,near:1,*f(b,S){yield*S.near(3.4,.45);b.open=.5;S.donut(r0,{x:b.x,z:b.z,r0:3.1,r:10,t:1.05});yield 1.1;b.open=0;S.arc(g1,{r:4.6,half:1.5,t:.55,arm:'B'});yield 1}}]},

{id:'awase',n:'アワセ',k:'似',sub:'ふたりでひとつ',hp:[640,900],track:'city',r:.95,par:100,twin:1,
 say:['わたしたちは、いつも半分ずつ。','きみは、だれの半分？'],end:'似ていることと、そばにいることは、ちがう。',
 model(){const m=bm(),mk=(a,d)=>{const g=grp(GFX.scene),c=grp(g,0,1.9,0);part(c,flat(new THREE.OctahedronGeometry(.75,0)),a,0,0,0,{s:[.8,1.75,.55]});part(c,sph(.13,10),m.e,0,.45,.36,{ink:0});const w=[-1,1].map(s=>{const k=grp(c,s*.55,.4,0);part(k,flat(new THREE.ConeGeometry(.28,2.3,4)),d,s*.2,-.9,0,{r:[Math.PI,0,s*.2],s:[1,1,.3]});return k});const h=part(c,tor(.62,.05,28),d,0,1.05,-.1,{ink:0});return{g,c,w,h}};const A=mk(m.a,m.d),B=mk(m.d,m.a);
  const pose=(q,x,z,a,b,dt,s)=>{const k=wk(b);q.g.position.set(x,0,z);q.g.rotation.y=a;q.c.position.y=1.9+Math.sin(G.t*2.2+s)*.15-(b.down?.9:0);q.c.rotation.x=b.down?.8:(k<0?.7*-k:-k*.25);q.w.forEach((w,i)=>{const e=i?1:-1;w.rotation.z=lerp(w.rotation.z,e*(k>0?.3+k*1.7:k<0?-.7:.25),1-Math.exp(-20*dt));w.rotation.x=k<0?-1.3:0});q.h.rotation.z+=dt};
  return{g:A.g,m,extra:[B.g],upd(b,dt){pose(A,b.x,b.z,b.a,b,dt,0);pose(B,b.tx,b.tz,b.ta,b,dt,3)}}},
 atk:[
  {n:'十文字',p:0,*f(b,S){for(const t of [.9,.7]){const a=Math.atan2(P.x-b.x,P.z-b.z),c=Math.atan2(P.x-b.tx,P.z-b.tz);S.line(g1,{x:b.x,z:b.z,a,len:13,w:.9,t,wind:1});S.line(r0,{x:b.tx,z:b.tz,a:c,len:13,w:.9,t:t+.28});yield t;S.go2(b.x+Math.sin(a)*11,b.z+Math.cos(a)*11,.16);yield .55}yield .7}},
  {n:'挟み',p:0,near:1,*f(b,S){const a=rnd(TAU);b.split=1;yield*S.goTwin(P.x+Math.sin(a)*2.4,P.z+Math.cos(a)*2.4,P.x-Math.sin(a)*2.4,P.z-Math.cos(a)*2.4,.5);S.arc(g1,{r:4,half:1,t:.8,arm:'B'});S.arc(g1,{twin:1,r:4,half:1,t:1.2});yield 1.6;b.split=0}},
  {n:'鏡弾',p:0,*f(b,S){for(let k=0;k<4;k++){const o=S.ang();for(let i=0;i<14;i++){S.shot(i%7===0?g1:r0,b.x,b.z,o+i/14*TAU+k*.11,5.4,.28);S.shot(r0,b.tx,b.tz,-o+(i+.5)/14*TAU-k*.11,5.4,.28)}SE.shot();yield .5}yield 1}},
  {n:'入れかわり',p:0,near:1,*f(b,S){for(let i=0;i<2;i++){S.puff();const a=S.ang()+Math.PI;yield .18;b.x=clamp(P.x+Math.sin(a)*2.6,-11,11);b.z=clamp(P.z+Math.cos(a)*2.6,-11,11);b.face();S.puff();S.arc(g1,{r:4,half:1.1,t:.68,arm:'B'});yield 1}yield .3}},
  {n:'輪舞',p:1,*f(b,S){const a0=Math.atan2(b.x,b.z);for(let i=0;i<30;i++){const a=a0+i*.16;b.x=Math.sin(a)*9;b.z=Math.cos(a)*9;b.face();if(i%3===0){S.shot(i%9===0?g1:r0,b.x,b.z,S.ang(),7,.32);S.shot(r0,b.tx,b.tz,Math.atan2(P.x-b.tx,P.z-b.tz)+.3,6,.3)}yield .1}yield .8}},
  {n:'四つ裂き',p:1,*f(b,S){for(let k=0;k<2;k++){const o=k*Math.PI/4;for(let i=0;i<2;i++){const a=o+i*Math.PI/2;S.line(r0,{x:P.x-Math.sin(a)*12,z:P.z-Math.cos(a)*12,a,len:24,w:.85,t:.75+i*.12})}yield .8}S.circ(g1,{x:P.x,z:P.z,r:3,t:.7});yield 1.2}},
  {n:'息あわせ',p:1,near:1,*f(b,S){const a=rnd(TAU);b.split=1;yield*S.goTwin(P.x+Math.sin(a)*2.3,P.z+Math.cos(a)*2.3,P.x-Math.sin(a)*2.3,P.z-Math.cos(a)*2.3,.45);for(let i=0;i<4;i++){S.arc(g1,{twin:i%2,r:4.2,half:1,t:i?.42:.75,arm:'B'});yield i?.44:.78}yield .7;b.split=0}}]},

{id:'itomaki',n:'イトマキ',k:'縁',sub:'たぐりよせるもの',hp:[760,980],track:'credits',r:1.25,par:110,
 say:['切れた糸の、反対側を知りたい？','ひっぱれば、わかるよ。'],end:'ほどけた糸は、まだ手のなかにある。',
 model(){const m=bm(),g=grp(GFX.scene),c=grp(g,0,2.2,0);part(c,cyl(.55,.55,2.3,16),m.d);const rg=[];for(let i=0;i<8;i++)rg.push(part(c,tor(.62,.1,26),i%2?m.a:m.e,0,-.85+i*.24,0,{r:[Math.PI/2,0,0],ink:0}));part(c,flat(cyl(1.25,1.25,.28,8)),m.a,0,1.25,0);part(c,flat(cyl(1.25,1.25,.28,8)),m.a,0,-1.25,0);part(c,flat(new THREE.ConeGeometry(.3,1.1,6)),m.a,0,1.9,0);const nd=[];for(let i=0;i<6;i++){const n=grp(c);part(n,flat(new THREE.ConeGeometry(.09,1.9,5)),m.a,0,0,0);nd.push(n)}
  return{g,m,upd(b,dt){const k=wk(b);c.position.y=2.2+Math.sin(G.t*1.9)*.14-(b.down?.9:0);c.rotation.z=b.down?.6:0;c.rotation.y+=dt*(1+(k>0?k*14:0)+(b.spin||0));rg.forEach((r,i)=>r.scale.setScalar(1+.14*Math.sin(G.t*3+i)));nd.forEach((n,i)=>{const a=i/6*TAU+G.t*.8,R=1.9+(k<0?1.2*-k:-k*.4);n.position.set(Math.sin(a)*R,.2+Math.sin(G.t*2+i)*.2,Math.cos(a)*R);n.rotation.set(Math.PI*.5*clamp(Math.abs(k)+.3),a,0)})}}},
 atk:[
  {n:'張り糸',p:0,*f(b,S){for(let k=0;k<2;k++){const a=rnd(Math.PI);for(let i=-3;i<=3;i++){const o=i*3.1+(k?1.5:0);S.beam({x:Math.cos(a)*o-Math.sin(a)*14,z:-Math.sin(a)*o-Math.cos(a)*14,a,len:28,w:.28,t:.9,dur:.35})}yield 1.15}yield .6}},
  {n:'針',p:0,*f(b,S){for(let i=0;i<6;i++){S.wind(.2,'B');yield .22;const a=S.ang();S.shot(g1,b.x,b.z,a,14,.3);if(i%2){S.shot(r0,b.x,b.z,a+.35,10,.26);S.shot(r0,b.x,b.z,a-.35,10,.26)}SE.shot();yield .2}yield .8}},
  {n:'手繰り',p:0,near:1,*f(b,S){b.face();const a=S.ang();S.line(r0,{x:b.x,z:b.z,a,len:16,w:.7,t:.75,wind:1,pull:1});yield 1.05;S.arc(g1,{r:4.4,half:1.7,t:.6,arm:'B'});yield 1}},
  {n:'繭',p:0,near:1,*f(b,S){const o=Math.random()<.5;for(let i=0;i<3;i++){if((i%2===0)===o)S.circ(r0,{x:b.x,z:b.z,r:4.2,t:.85,wind:1});else S.donut(r0,{x:b.x,z:b.z,r0:3.6,r:12,t:.85,wind:1});yield .95}yield .5}},
  {n:'針山',p:1,*f(b,S){for(let i=0;i<7;i++){S.circ(i===6?g1:r0,{x:P.x+P.vx*.35,z:P.z+P.vz*.35,r:i===6?3.2:1.9,t:.68});yield .3}yield 1.1}},
  {n:'糸車',p:1,*f(b,S){yield*S.go(0,0,.5);const a=S.ang()+.9,s=Math.random()<.5?1:-1;b.spin=12;for(let i=0;i<3;i++)S.beam({x:0,z:0,a:a+i*TAU/3,len:14,w:.3,t:.9,dur:3.4,spin:.78*s});yield 1.6;for(let i=0;i<3;i++){S.shot(g1,b.x,b.z,S.ang(),8,.36);yield .75}b.spin=0;yield .6}},
  {n:'綾取り',p:1,*f(b,S){const a=rnd(TAU);for(let i=0;i<6;i++){const q=a+i*2.4;S.beam({x:P.x-Math.sin(q)*15,z:P.z-Math.cos(q)*15,a:q,len:30,w:.28,t:.72,dur:.25});yield .33}S.arc(g1,{r:14,half:.5,t:.8,arm:'B'});yield 1.3}}]},

{id:'zanji',n:'ザンジ',k:'時',sub:'おくれて来るもの',hp:[860,1120],track:'battle',r:1.3,par:115,
 say:['間に合ったことなど、一度もないだろう。','なら、急ぐことはない。'],end:'おくれて着いても、灯りはついていた。',
 model(){const m=bm(),g=grp(GFX.scene),c=grp(g,0,2.7,0);const f=grp(c);part(f,tor(1.5,.17,48),m.a);part(f,cyl(1.34,1.34,.12,40),m.d,0,0,-.05,{r:[Math.PI/2,0,0]});for(let i=0;i<12;i++){const a=i/12*TAU;part(f,box(i%3?.07:.13,i%3?.2:.34,.08),m.a,Math.sin(a)*1.13,Math.cos(a)*1.13,.05,{r:[0,0,-a],ink:0})}part(f,sph(.17,12),m.e,0,0,.12,{ink:0});const H=[1.15,.8].map((l,i)=>{const h=grp(f,0,0,.13);part(h,flat(new THREE.ConeGeometry(.12+i*.04,l,4)),m.e,0,l/2,0,{s:[1,1,.3],ink:0});return h});const bl=[-1,1].map(s=>{const a=grp(c,s*1.75,0,0);part(a,flat(new THREE.ConeGeometry(.24,3,4)),m.a,0,0,1.2,{r:[Math.PI/2,0,0],s:[1,1,.35]});return a});
  return{g,m,upd(b,dt){const k=wk(b);c.position.y=2.7+Math.sin(G.t*1.3)*.1-(b.down?1:0);f.rotation.x=b.down?.9:-.3;const v=b.tick??1;H[0].rotation.z-=dt*2.4*v;H[1].rotation.z-=dt*.5*v;bl.forEach((a,i)=>{const s=i?1:-1;a.rotation.y=lerp(a.rotation.y,k>0?s*k*2.1:k<0?-s*1.2:s*.3,1-Math.exp(-(k<0?45:12)*dt));a.rotation.x=.25})}}},
 atk:[
  {n:'一拍おくれ',p:0,near:1,*f(b,S){yield*S.near(3,.55);b.tick=0;S.arc(g1,{r:4.8,half:1.4,t:.55+rnd(.55,1),arm:'B'});yield 1.9;b.tick=1}},
  {n:'正午',p:0,*f(b,S){const o=S.ang();for(let k=0;k<3;k++){for(let i=0;i<8;i++)S.line(r0,{x:b.x,z:b.z,a:o+(i+k*.5)/8*TAU,len:16,w:.75,t:.85});S.wind(.85,'B');yield .9}yield .6}},
  {n:'秒針',p:0,near:1,*f(b,S){yield*S.near(3,.5);const a=S.ang()-1.5;for(let i=0;i<6;i++){S.line(i===5?g1:r0,{x:b.x,z:b.z,a:a+i*.42,len:9,w:.75,t:.62});yield .17}yield 1.1}},
  {n:'巻き戻し',p:0,*f(b,S){const l=[];for(let k=0;k<5;k++){for(let i=0;i<12;i++)l.push(S.shot(r0,b.x,b.z,i/12*TAU+k*.14,6,.28,{life:6}));SE.shot();yield .24}yield .5;b.tick=-3;for(const q of l){q.vx=q.vz=0}AU.tone(300,900,.5,.12);yield .5;for(const q of l){const a=Math.atan2(b.x-q.x,b.z-q.z);q.vx=Math.sin(a)*8;q.vz=Math.cos(a)*8;q.life=1.6;q.t=0}yield 1.4;b.tick=1}},
  {n:'長針短針',p:1,*f(b,S){yield*S.go(0,0,.5);const a=S.ang()+Math.PI*.6;S.beam({x:0,z:0,a,len:14,w:.34,t:.95,dur:4.2,spin:1.35});S.beam({x:0,z:0,a:a+1,len:9,w:.5,t:.95,dur:4.2,spin:-.7});yield 2;S.wave({x:0,z:0,v:7});yield 1.5;S.wave({x:0,z:0,v:7});yield 2}},
  {n:'五分前',p:1,near:1,*f(b,S){yield*S.near(3,.45);for(const t of [.6,.95,.4,.4,1.15]){S.arc(g1,{r:4.8,half:1.4,t,arm:'B'});yield t+.03}yield .8}},
  {n:'刻限',p:1,*f(b,S){for(let i=0;i<12;i++){const a=i/12*TAU;S.circ(r0,{x:Math.sin(a)*10.2,z:Math.cos(a)*10.2,r:2.9,t:.75});if(i%4===3)S.circ(r0,{x:P.x,z:P.z,r:2.3,t:.85});yield .16}S.donut(r0,{x:b.x,z:b.z,r0:3.2,r:20,t:1.15});yield 1.6}}]},

{id:'utsushi',n:'ウツシ',k:'己',sub:'むこう側のじぶん',hp:[900,1200],track:'city',r:.6,par:115,
 say:['……。','（おなじ構え。おなじ呼吸。）'],end:'あれは、ずっと止まったままの自分だった。',
 model(){const f=makeFighter({coat:'#2a3136',coatS:'#0b0e10',dark:'#f4f6f7',darkS:'#9aa4aa',face:'#f4f6f7',faceS:'#b7c0c5',rim:'#ffffff',blade:'#ffffff',scarf:'#111417',mask:1,len:1.9});f.root.scale.setScalar(1.22);const s={};
  return{g:f.root,m:{all:f.mats},upd(b,dt){const k=wk(b);s.x=b.x;s.z=b.z;s.a=b.a;s.vx=b.vx||0;s.vz=b.vz||0;s.hold=k>0;s.atk=k<0?(b.combo||0)%3:-1;s.ak=1+k;s.par=b.stance;s.down=b.down;f.upd(s,dt)},gone(){f.gone()},show(v){f.show(v)}}},
 atk:[
  {n:'三段',p:0,near:1,*f(b,S){yield*S.near(2.3,.35);for(const t of [.62,.36,.42]){S.arc(g1,{r:3.9,half:1.3,t,arm:'B',step:1});yield t+.02}yield .75}},
  {n:'突き',p:0,*f(b,S){b.face();const a=S.ang();S.line(g1,{x:b.x,z:b.z,a,len:10,w:.7,t:.62,wind:1});yield .62;S.go2(b.x+Math.sin(a)*8,b.z+Math.cos(a)*8,.12);yield .75}},
  {n:'燕返し',p:0,near:1,*f(b,S){yield*S.near(2.3,.35);S.arc(g1,{r:3.9,half:1.3,t:.62,arm:'B'});yield .64;S.arc(r0,{r:4.6,half:2.1,t:.42,arm:'B'});yield 1.1}},
  {n:'待ちの構え',p:0,near:1,*f(b,S){yield*S.near(2.6,.4);b.stance=1;for(let i=0;i<14;i++){if(b.baited){b.baited=0;b.stance=0;S.arc(g1,{r:4.4,half:2,t:.34,arm:'B'});yield 1;return}yield .1}b.stance=0;S.arc(g1,{r:4,half:1.3,t:.5,arm:'B'});yield .9}},
  {n:'居合',p:1,*f(b,S){for(let i=0;i<3;i++){S.puff();const a=rnd(TAU);b.x=clamp(P.x+Math.sin(a)*6,-11,11);b.z=clamp(P.z+Math.cos(a)*6,-11,11);b.face();S.puff();const q=S.ang();S.line(i===2?g1:r0,{x:b.x,z:b.z,a:q,len:13,w:.75,t:.58,wind:1});yield .58;S.go2(b.x+Math.sin(q)*11,b.z+Math.cos(q)*11,.1);yield .3}yield .7}},
  {n:'写し身',p:1,*f(b,S){const o=rnd(TAU);for(let i=0;i<5;i++){const a=o+i*TAU/5,x=P.x+Math.sin(a)*8,z=P.z+Math.cos(a)*8;S.line(i%2?g1:r0,{x,z,a:a+Math.PI,len:16,w:.7,t:.85});S.ghost(x,z,a+Math.PI);yield .34}yield 1.2}},
  {n:'乱れ',p:1,near:1,*f(b,S){yield*S.near(2.3,.3);for(const t of [.55,.3,.3,.52,.3,.62]){S.arc(g1,{r:3.9,half:1.3,t,arm:'B',step:1});yield t+.02}yield .9}}]},

{id:'zero',n:'ゼロ',k:'零',sub:'なにもないところ',hp:[950,1050,1300],track:'battle',r:1.2,par:170,
 say:['近づくほど、なくなるよ。','それでも来るの。'],end:'ゼロになったのは、距離のほうだった。',
 model(){const m=bm(),g=grp(GFX.scene),c=grp(g,0,2.5,0);const R=[1.75,1.3,.9].map((r,i)=>part(c,tor(r,.13-.025*i,56),i%2?m.d:m.a,0,0,0,{s:[.72,1,1]}));const core=part(c,sph(.34,20),m.e,0,0,0,{ink:0});const sh=[];for(let i=0;i<8;i++)sh.push(part(c,flat(new THREE.ConeGeometry(.16,1.3,4)),m.a));
  return{g,m,upd(b,dt){const k=wk(b);c.position.y=2.5+Math.sin(G.t*1.2)*.16-(b.down?1:0);R[0].rotation.y=b.down?1.3:Math.sin(G.t*.5)*.3+(k>0?k:0);R[1].rotation.x+=dt*(.9+(k>0?k*7:0));R[2].rotation.y+=dt*(1.6+(k>0?k*9:0));core.scale.setScalar(1+Math.sin(G.t*4)*.08+(k>0?k*.6:0));sh.forEach((s,i)=>{const a=i/8*TAU+G.t*.5,r=2.2+(k>0?-k*.7:-k*1.9);s.position.set(Math.sin(a)*r,Math.cos(a)*r*.9,k<0?-k*1.5:0);s.rotation.z=-a+(k>0?Math.PI*k:0)})}}},
 atk:[
  {n:'零の輪',p:0,*f(b,S){yield*S.near(4,.5);for(let i=0;i<3;i++){S.donut(r0,{x:b.x,z:b.z,r0:3,r:20,t:i?.95:1.2,wind:1});yield i?.97:1.22;S.arc(g1,{r:5,half:3.15,t:.55,arm:'B'});yield .62}yield .7}},
  {n:'借りもの・閉',p:0,near:1,*f(b,S){yield*S.near(3,.4);for(const t of [.65,.42,.85]){S.arc(g1,{r:4.8,half:1.4,t,arm:'B'});yield t+.03}S.wave({x:b.x,z:b.z,v:9});yield 1}},
  {n:'借りもの・似',p:0,*f(b,S){const o=rnd(1);for(let i=0;i<4;i++){const a=o+i*Math.PI/4;S.line(i===3?g1:r0,{x:P.x-Math.sin(a)*13,z:P.z-Math.cos(a)*13,a,len:26,w:.85,t:.78});yield .33}yield 1.1}},
  {n:'花',p:0,*f(b,S){for(let k=0;k<16;k++){for(let i=0;i<5;i++)S.shot((k+i)%8===0?g1:r0,b.x,b.z,i/5*TAU+k*.23,6.2,.28);SE.shot();yield .15}yield 1}},
  {n:'借りもの・縁',p:1,*f(b,S){yield*S.go(0,0,.5);const s=Math.random()<.5?1:-1,a=S.ang()+.7;for(let i=0;i<4;i++)S.beam({x:0,z:0,a:a+i*TAU/4,len:14,w:.3,t:.95,dur:3.6,spin:.72*s});yield 1.5;for(let i=0;i<4;i++){S.circ(r0,{x:P.x+P.vx*.3,z:P.z+P.vz*.3,r:1.7,t:.75});yield .7}yield .8}},
  {n:'借りもの・時',p:1,near:1,*f(b,S){yield*S.near(3,.4);for(const t of [1.3,.4,.4,1.05]){S.arc(g1,{r:4.8,half:1.5,t,arm:'B'});yield t+.03}yield .8}},
  {n:'借りもの・己',p:1,near:1,*f(b,S){for(let i=0;i<3;i++){S.puff();const a=rnd(TAU);b.x=clamp(P.x+Math.sin(a)*2.8,-11,11);b.z=clamp(P.z+Math.cos(a)*2.8,-11,11);b.face();S.puff();S.arc(g1,{r:4.4,half:1.3,t:.56,arm:'B'});yield .58;S.arc(r0,{r:4.2,half:3.15,t:.45,arm:'B'});yield .6}yield .7}},
  {n:'無',p:2,*f(b,S){yield*S.go(0,0,.5);for(let i=0;i<2;i++){S.donut(r0,{x:0,z:0,r0:2.5,r:20,t:1.15,wind:1});yield 1.17;const o=rnd(1);for(let j=0;j<16;j++)S.shot(r0,0,0,o+j/16*TAU,6.5,.3);yield .5}S.circ(r0,{x:0,z:0,r:5,t:.8,wind:1});yield 1.3}},
  {n:'数え歌',p:2,near:1,*f(b,S){yield*S.near(3,.5);S.say('十、かぞえる');const T=[.9,.6,.6,.52,.52,.44,.44,.36,.36,1.1];for(const t of T){S.arc(g1,{r:5.5,half:3.15,t,arm:'B'});yield t+.02}yield 1.3}},
  {n:'消失点',p:2,*f(b,S){for(let i=0;i<4;i++){S.wave({x:P.x,z:P.z,v:-9,from:13});yield .62}const a=S.ang();S.line(g1,{x:b.x,z:b.z,a,len:22,w:1.2,t:.8,wind:1});yield 1.3}},
  {n:'借りもの・全',p:2,*f(b,S){const a=rnd(TAU);for(let i=0;i<5;i++){S.beam({x:P.x-Math.sin(a+i*2)*15,z:P.z-Math.cos(a+i*2)*15,a:a+i*2,len:30,w:.28,t:.75,dur:.25});if(i%2)S.shot(g1,b.x,b.z,S.ang(),11,.36);yield .36}S.wave({x:b.x,z:b.z,v:10});yield 1.2}}]}];
