/* node tools/test_feel.cjs — 手触りを数字で見る(1歩=1/60秒) */
const{SIM}=require('../js/sim.js'),B=SIM.BTN,N={x:0,z:0,b:0};
const mk=(d=1.3,o={})=>{const S=SIM.create(1,{train:true,...o});S.fs[0].x=-d/2;S.fs[1].x=d/2;return S},st=(S,b=0,x=0,z=0,e=N)=>SIM.step(S,[{x,z,b},e]);
const first=(S,f,c,max=200)=>{for(let i=1;i<=max;i++){f(i);if(c(S))return i}return'-'};
let S=mk();console.log('攻撃を押してから当たるまで',first(S,i=>st(S,i===1?B.ATK:0),S=>S.ev.some(e=>e.k==='hit')));
S=mk();let n=0;console.log('攻撃を3回つなぎ終わるまで(連打)',first(S,i=>st(S,i%4===1?B.ATK:0),S=>S.ev.some(e=>e.k==='hit'&&e.mv==='m3')));
S=mk();console.log('攻撃を押しっぱなしで3回つながるまで',first(S,i=>st(S,B.ATK),S=>S.ev.some(e=>e.k==='hit'&&e.mv==='m3')));
S=mk(12);let v=0;console.log('走り出しが最高速の9割になるまで',first(S,i=>st(S,0,0,1),S=>{const q=S.fs[0].vz;const r=q>=(v||5.8)*.9;return r}));
S=mk(12);for(let i=0;i<40;i++)st(S,0,0,1);const z=S.fs[0].z;for(let i=0;i<40;i++)st(S);console.log('止まるまでに滑る距離(m)',(S.fs[0].z-z).toFixed(2));
for(const[k,b,w]of[['避ける',B.DASH,'dash'],['守る',B.GUARD,'guard']]){const r=[];for(const t of[2,10,20]){S=mk(6);st(S,B.ATK);for(let i=1;i<t;i++)st(S);r.push(first(S,i=>st(S,i<60?b:0),S=>S.fs[0].st===w))}console.log('空振りの途中から'+k+'へ移れるまで(2/10/20歩目に押す)',r.join(' / '))}
let far=0;for(let d=1;d<6;d+=.1){S=mk(d);let h=0;for(let i=0;i<26;i++){st(S,i?0:B.ATK);h|=S.ev.some(e=>e.k==='hit')}if(h)far=d}console.log('攻撃1発目が届く間合い(m)',far.toFixed(1));
S=mk(3);S.fs[0].awk=0;let lost=0,tot=0;for(let g=0;g<16;g++){S=mk(3);st(S,B.S2);first(S,()=>st(S),S=>S.ev.some(e=>e.k==='hit'));for(let i=0;i<g;i++)st(S);st(S,B.S3);let ok=0;for(let i=0;i<75;i++){st(S);ok|=S.fs[0].mv==='s3'}tot++;if(!ok)lost++}console.log('技が当たった直後の入力が消える割合',lost+'/'+tot);
