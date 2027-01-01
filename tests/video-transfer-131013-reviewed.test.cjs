const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const {refs,reviewFrames1013,resolveReviewed1013}=new Function(
 'const ms=t=>Math.round(t*1000)/1000;'+cut('function validRibbonPath225(','function ribbonGeometry225(')+
 cut('const reviewedExamples1013=','function retainFixedOutsideZones(')+
 'return {refs:reviewedExamples1013,reviewFrames1013,resolveReviewed1013}')();
const W=480,H=360,abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function fixture(ref,time,blank=false){
 const frames=reviewFrames1013(W,H);
 for(const [dt,code] of [...ref.samples].sort((a,b)=>a[0]-b[0])){
  const bytes=new Uint8ClampedArray(W*H*4);let i=0;
  for(const z of [.2,.24,.29,.35,.42,.50,.57,.62])for(let x=0;x<12;x++){
   const j=4*(Math.floor(H*(41/720+z))*W+Math.floor(W/2+H*z*.139*(x-5.5))),v=blank?0:abc.indexOf(code[i++]);
   for(let c=0;c<3;c++)bytes[j+c]=((v>>(4-2*c))&3)*64;
  }
  frames.add(time+dt,bytes);
 }
 const q={type:ref.kind,time,x:ref.x,w:ref.w,d:ref.d,selected:false,variableSource320:{token322:'valid'}};
 const conversion={token322:'valid',duration322:70,zero322:0,meta:{}};
 return {q,frames,conversion};
}
test('shape alone never activates a candidate on blank footage',()=>{
 for(const ref of refs){const {q,frames}=fixture(ref,15,true);assert.equal(frames.match(q),null);}
});
test('recognition moves with video evidence and ignores stale, reviewed or manually disabled rows without a source',()=>{
 const ref=refs.find(r=>r.kind==='hold'&&r.events[0]==='keep');
 for(const t of [8,32]){
  const {q,frames,conversion:c}=fixture(ref,t);
  const result=resolveReviewed1013([q],frames,c);
  assert.equal(result[0].selected,true);assert.equal(result[0].time,t);
  assert.equal(q.selected,false);
  for(const n of [{...q,time:t+1},{...q,reviewed:true},{...q,variableSource320:null},{...q,variableSource320:{token322:'stale'}}]){
   assert.equal(resolveReviewed1013([n],frames,c)[0],n);
  }
 }
});
test('separate arrows produce independent heads and a single audit entry',()=>{
 const ref=refs.find(r=>r.kind==='flick'&&r.events.length===2);
 const {q,frames,conversion:c}=fixture(ref,22),out=resolveReviewed1013([q],frames,c);
 assert.deepEqual(out.map(n=>[n.type,n.x,n.w]),[['flick',1,5],['flick',6,5]]);
 assert.equal(c.meta.review1013.length,1);
});
test('an existing head blocks duplicate insertion and keeps the original editable',()=>{
 const ref=refs.find(r=>r.kind==='tap'&&r.events[0]==='keep');
 const {q,frames,conversion:c}=fixture(ref,12),list=[q,{...q,selected:true}];
 assert.equal(resolveReviewed1013(list,frames,c),list);
});
