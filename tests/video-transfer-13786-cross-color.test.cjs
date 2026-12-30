const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_SOURCE||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const start=html.indexOf('// Same-hue cross-section evidence.'),end=html.indexOf('// 13784: direct bright cap observation',start);assert(start>=0&&end>start);
const sig=q=>JSON.stringify([q.time,q.x,q.w,q.d,q.dx,q.type,q.ribbonPath||null]);
const {R,C,P,V}=new Function('const guideFingerprint316='+sig.toString()+';'+html.slice(start,end)+';return {R:crossColorRow13786,C:crossColorConsensus13786,P:crossColorPlan13786,V:crossColorReview13786};')();
const W=576,H=400,L=W*H*4,bg=new Uint8Array(L),fill=(f,x,y,rgb)=>f.set(rgb,(y*W+x)*4);
for(let i=0;i<L;i+=4)bg.set([12,18,30,255],i);
function frame(depth,mode){
 const f=bg.slice(),cell=W*(-7.68015491/1036+.14421598*720/1036*depth),y=Math.round(depth*H);
 for(let j=y-3;j<=y+3;j++)for(let x=Math.ceil(W/2-2.5*cell);x<=Math.floor(W/2+2.5*cell);x++){
  const lane=6+(x-W/2)/cell,d=lane<6?[35,182,123,255]:[35,142,100,255];
  const rgb=mode==='flat'?[35,182,123,255]:mode==='gradient'?[35,Math.round(142+8*(lane-3.5)),Math.round(100+4*(lane-3.5)),255]:mode==='gap'&&Math.abs(lane-6)<.5?[12,18,30,255]:d;
  fill(f,x,j,rgb);
 }return f;
}
const depths=[.31,.40,.49,.57],obs=mode=>depths.map((y,i)=>{const delay=Math.log((.709-41/720)/(y-41/720))/3.519;return {pts:1-delay,edges:R(frame(y,mode),bg,W,H,1,1-delay,3.519)||[]};});
const yes=C(obs('dual'));assert.equal(yes.length,1);assert(Math.abs(yes[0].lane-6)<=.25);assert.equal(yes[0].frames,4);
for(const mode of ['flat','gradient','gap'])assert.equal(C(obs(mode)).length,0,mode);
assert.equal(C(obs('dual').slice(0,2)).length,0);
assert.equal(C(obs('dual').map(x=>({...x,pts:.9}))).length,0);
assert.equal(C(obs('dual').map(x=>({...x,edges:x.edges.map(e=>({...e,depth:.45}))}))).length,0);
assert.equal(R(bg,bg,W,H,1,0,3.519),null);
assert.deepEqual(R(bg,bg,W,H,1,.8,3.519),[]);
const a={time:3,d:1,x:1,w:2,type:'hold'},b={time:4.15,d:1,x:5,w:2,type:'hold'},r={time:3,d:2,x:6,w:2,type:'unknown',hue317:3},m={a,b,rival:r,from:4,to:4.15,kind:'green',selected:true};
const map={start:0,end:8,baseK:3.519,clock:t=>t,inverse:t=>t};
let p=P([m],()=>map,8);assert(p.targets.length===1&&p.jobs.length>60&&p.jobs.length<=96);
assert.equal(P([{...m,rival:{...r,hue317:1}}],()=>map,8).targets.length,0);
assert.equal(P([m],q=>q===r?{...map}:map,8).targets.length,0);
assert.equal(P([m],()=>({...map,extrapolated:true}),8).targets.length,0);
assert.equal(P([m],()=>({...map,start:4}),8).targets.length,0);
let section={time:4.07,edges:yes.map(e=>({...e,pts:e.pts.map(t=>t+3.07)}))};
a.crossColor13786=[{signature:sig(a),other:sig(b),rival:sig(r),clock:'supplied',from:4,to:4.15,planned:12,measured:10,sections:[section]}];
assert.equal(V(a,[a,b,r],8)[0].sections.length,1);
assert.equal(V(a,[a,{...b,x:4},r],8).length,0);
assert.equal(V({...a,w:3},[a,b,r],8).length,0);
assert.equal(V(a,[a,b,r],4.02).length,0);
const bad=JSON.parse(JSON.stringify(a));bad.crossColor13786[0].sections[0].edges[0].pts=[3.8,3.8,3.9,4];
assert.equal(V(bad,[bad,b,r],8)[0].sections.length,0);
console.log('19 cross-color spatial, temporal, source and negative guards PASS');
