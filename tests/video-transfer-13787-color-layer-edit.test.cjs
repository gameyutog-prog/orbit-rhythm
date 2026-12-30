const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_SOURCE||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(name){const p=html.indexOf('function '+name+'('),q=html.indexOf('\nfunction ',p+10);assert(p>=0&&q>p);return html.slice(p,q).split('\nif(typeof module')[0].split('\n//')[0];}
const start=html.indexOf('// Same-hue cross-section evidence.'),end=html.indexOf('// 13784: direct bright cap observation',start);assert(start>=0&&end>start);
const {M,V,L,A,apply,undo,S}=new Function(['guideFingerprint316','guideShape316','validRibbonPath225'].map(fn).join('\n')+'\n'+html.slice(start,end)+';return {M:crossColorModes13787,V:crossColorVisible13787,L:crossColorLayers13787,A:crossColorAlternative13787,apply:crossColorApply13787,undo:crossColorUndo13787,S:guideFingerprint316};')();
const dark=[35,142,100],bright=[35,182,123];
const boundary=(t,flip=false)=>({time:t,edges:[{left:{rgb:flip?bright:dark},right:{rgb:flip?dark:bright},contrast:flip?-27:27,frames:3}]});
const seq=Array.from({length:6},(_,i)=>boundary(4+i*.03,i>2)),m=M(seq);assert(m&&m.support===6);assert.deepEqual(m.rgb,[dark,bright]);
assert.equal(M(seq.slice(0,3)),null);assert.equal(M(seq.map(x=>({...x,time:4}))),null);assert.equal(M(seq.map(x=>({...x,edges:[]}))),null);
const drift=seq.map((q,i)=>i>=3?{...q,edges:[{...q.edges[0],left:{rgb:[80,220,160]},right:{rgb:[30,185,110]}}]}:q);assert.equal(M(drift),null);
function obs(mode='split') {return [.30,.40,.48,.56].map((depth,i)=>({depth,pts:3.60+i*.05,cells:Array.from({length:48},(_,j)=>({rgb:j>=16&&j<28?dark:j>=28&&j<36&&mode==='split'?bright:[12,18,30]}))}));}
let a=V(obs(),m);assert.deepEqual(a.sides,[[{x:4,w:3}],[{x:7,w:2}]]);
let b=V(obs('one'),m);assert.deepEqual(b.sides,[[{x:4,w:3}],[]]);assert(b.noConnection);
assert.equal(V(obs().slice(0,2),m),null);assert.equal(V(obs().map(o=>({...o,pts:3.6})),m),null);assert.equal(V(obs().map(o=>({...o,depth:.40})),m),null);
const unstable=obs();unstable[1].cells[23].rgb=bright;unstable[2].cells[23].rgb=bright;
a=V(unstable,m);assert.deepEqual(a.sides[0],[{x:4,w:1.75},{x:6,w:1}]);assert(a.sides[0].every(r=>r.x+r.w<=5.75||r.x>=6));
const q={from:4,to:4.15,measured:8,planned:10,modes:m,layers:[{time:4.05,...b}]};assert.equal(L(q,6).length,1);
const bad=(d)=>({...q,layers:[{...q.layers[0],...d}]});assert.equal(L(bad({pts:[3.6,3.7,3.7,3.8]}),6).length,0);
assert.equal(L(bad({sides:[[{x:4,w:3}],[{x:6,w:1}]]}),6).length,0);
assert.equal(L(bad({sides:[[{x:4.1,w:3}],[]]}),6).length,0);
assert.equal(L(bad({time:3.7}),6).length,0);assert.equal(L(bad({noConnection:false}),6).length,0);
assert.equal(L({...q,modes:{...m,support:9}},6).length,0);
console.log('19 layer separation, visibility, and persistence guards PASS');

const rival={time:4,d:.22,x:2,w:5,dx:0,type:'unknown',selected:false,guideSweep316:true,ribbonPath:[{u:0,x:2,w:5},{u:1,x:2,w:5}]},signature=S(rival);
const layers=Array.from({length:12},(_,i)=>{const time=4+i*.02;return {time,frames:4,pts:[time-.30,time-.24,time-.18,time-.12],sides:[[{x:4-Math.floor(i/3)*.25,w:2}],[]],notGroundTruth:true,noConnection:true};});
const review={from:4.07,to:4.15,rival:signature,planned:12,measured:12,modes:m,layers};
let proposal=A(rival,review,8);assert(proposal&&proposal.mode===0&&proposal.samples===12);
assert(!A({...rival,selected:true},review,8));assert(!A({...rival,type:'hold'},review,8));
assert(!A(rival,{...review,layers:layers.filter((v,i)=>i<4||i>6)},8));
assert(!A(rival,{...review,layers:layers.slice(1)},8));
assert(!A(rival,{...review,layers:layers.map(v=>({...v,sides:[v.sides[0],[{x:6,w:1}]]}))},8));
const t=rival.time,d=rival.d;assert(apply(rival,review,8));assert.equal(rival.time,t);assert.equal(rival.d,d);assert.equal(rival.type,'unknown');assert.equal(rival.selected,false);assert.equal(rival.x,4);assert.equal(rival.w,2);assert(!apply(rival,review,8));assert(undo(rival));assert.equal(S(rival),signature);assert(!undo(rival));
assert(apply(rival,review,8));rival.x++;assert(!undo(rival));rival.x--;assert(undo(rival));assert.equal(S(rival),signature);
console.log('20 reversible geometry alternative safeguards PASS');
