const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), {test}=require('node:test'), {Worker:Thread}=require('node:worker_threads'), {performance}=require('node:perf_hooks');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8').replace(/\r\n/g,'\n');
const fn=name=>{const a=html.indexOf('function '+name+'('), b=html.indexOf('\n}',a);assert(a>=0&&b>a,name);return html.slice(a,b+2);};
const constLine=name=>{const a=html.indexOf('\nconst '+name+'=')+1;return html.slice(a,html.indexOf('\n',a));};
const profile=html.slice(html.indexOf('const WHITE_PROFILE212='),html.indexOf('\n});',html.indexOf('const WHITE_PROFILE212='))+4);
const funcs=['componentGeometry219','multiComponents219','multiObjects219','scoreCropIndices13746','scoreCropPattern13746','makeFieldSampler333','packGopFrame13879','gopPackBytes13879','unpackGopFrame13879','componentWorkerSource512','componentWorker512','parallelBudget13735','verifiedGpuPool13738','gopBudget13878','createGopReadSession13878'];
const prefix=[html.slice(html.indexOf('const componentObjectsCache13764='),html.indexOf('function componentWorkerSource512(')),profile,constLine('med212'),constLine('Z333'),...funcs.map(fn)].join('\n');
const source=prefix+'\nreturn {'+funcs.join(',')+'};';
const W=432,H=300,N=W*H*4,base=new Uint8ClampedArray(N);
for(let i=3;i<N;i+=4)base[i]=255;
const paint=i=>{const q=base.slice();for(let y=80+i%30;y<90+i%30;y++)for(let x=180;x<200;x++){const p=(y*W+x)*4;q[p]=221;q[p+1]=228;q[p+2]=254;}return q;};
const open=()=>{let created=0,terminated=0;const blobs=new Map(),stats={sent:[],threads:[]};
 class B{constructor(parts){this.code=parts.join('');}}
 const URL={createObjectURL(b){const id='b'+(++created);blobs.set(id,b.code);return id;},revokeObjectURL(id){blobs.delete(id);}};
 class Worker{constructor(id){this.worker=new Thread('const {parentPort}=require("node:worker_threads");const self={postMessage:(d,t)=>parentPort.postMessage(d,t)};'+blobs.get(id)+';parentPort.on("message",d=>self.onmessage({data:d}));',{eval:true});stats.threads.push(this);this.worker.on('message',d=>this.onmessage?.({data:d}));this.worker.on('error',e=>this.onerror?.(e));}postMessage(m,t){stats.sent.push({kind:m.kind,compact:!!m.packed13880,used:m.packed13880?.used,raw:m.pixels?.byteLength});this.worker.postMessage(m,t);}terminate(){terminated++;this.worker.terminate();}}
 const api=new Function('Worker','Blob','URL','navigator',source)(Worker,B,URL,{hardwareConcurrency:16,deviceMemory:8});
 return {api,stats,terminated:()=>terminated};
};
const perf=()=>({workerFallbackMs:0,workerFallbackFrames:0,workerFrames:0,workerCpuMs:0,workerCopyMs:0});
test('actual generated component Worker script: sparse packet, raw, field and OCR exactly equal; original bytes retained', {timeout:10000},async()=>{
 const {api,stats,terminated}=open(),p=perf(),worker=api.componentWorker512(W,H,base,p,{field13880:true,score13746:true,compact13880:true});
 try{
  const sample=api.makeFieldSampler333(W,H),geometry=api.componentGeometry219(W,H);
  for(let i=0;i<12;i++){const original=i===11?Uint8ClampedArray.from(base,v=>255-v):paint(i);const packed=api.packGopFrame13879(original,base),pixels=api.unpackGopFrame13879(packed,base,N);
   const rows=await worker.submit(pixels);assert.deepEqual([...rows],api.multiComponents219(original,W,H,base,geometry));assert.deepEqual(rows.field13880,sample(original,base));assert.deepEqual(rows.score13746,api.scoreCropPattern13746(original,api.scoreCropIndices13746(W,H)));assert.deepEqual(pixels,original);if(packed.values)assert(packed.values.buffer.byteLength>0);
  }
  assert.equal(p.workerFrames,12);assert.equal(p.fieldWorkerFrames13880,12);assert.equal(p.classCompactFrames13880,11);assert.equal(stats.sent.filter(s=>s.compact).length,11);assert.equal(stats.sent.filter(s=>s.raw===N).length,1);assert(p.classRawAvoided13880>5*N);
  console.log('verified worker packet reduction bytes',p.classRawAvoided13880,'of',11*N);
 }finally{worker.close()}assert.equal(terminated(),1);
});
test('other reference object does not reuse packet; CPU fallback field exactly matches',async()=>{
 const {api,stats}=open(),p=perf(),other=base.slice(),worker=api.componentWorker512(W,H,other,p,{field13880:true,compact13880:true});
 try{const pixels=api.unpackGopFrame13879(api.packGopFrame13879(paint(1),base),base,N);const rows=await worker.submit(pixels);assert.deepEqual(rows.field13880,api.makeFieldSampler333(W,H)(pixels,other));assert.equal(stats.sent.filter(s=>s.compact).length,0);}finally{worker.close();}
 const q=api.componentWorker512(W,H,base,p,{enabled:false,field13880:true});try{assert.deepEqual((await q.submit(paint(4))).field13880,api.makeFieldSampler333(W,H)(paint(4),base));}finally{q.close();}
});
test('queued GPU failure releases CPU submissions concurrently, no serial fallback convoy',async()=>{
 const {api}=open();let active=0,peak=0,submitted=0;
 const cpu={async submit(frame){active++;peak=Math.max(peak,active);submitted++;await new Promise(r=>setTimeout(r,15));active--;return [frame[0]];},close(){}};
 const pool=api.verifiedGpuPool13738(cpu,2,2,new Uint8ClampedArray(16),{},'gpu',async()=>{await new Promise(r=>setTimeout(r,5));throw Error('mock no GPU');});
 const result=await Promise.all(Array.from({length:8},(_,i)=>pool.submit(Uint8ClampedArray.from({length:16},()=>i))));assert.deepEqual(result,Array.from({length:8},(_,i)=>[i]));assert.equal(submitted,8);assert.equal(peak,8);pool.close();
});
test('shared budget includes support reserve, classifier alloc limits and single consumer rejection',async()=>{
 const {api}=open(),b=api.gopBudget13878(W,H,1920,1080,16,8,20);assert(b.slots>=2&&b.supportBytes13880>=64*1048576&&b.estimatedBytes<=b.limit);assert(api.parallelBudget13735(1920,1080,16,'max',4).workers<12);
 let closed=0;const q=api.createGopReadSession13878([{start:0,targets:[0,1]},{start:2,targets:[2,3]}],{slots:2,buffer:3},()=>({open(){return {async pull(i){await new Promise(r=>setTimeout(r,5));return Uint8ClampedArray.of(i,0,0,255);},close(){}}},close(){closed++;}}),{},1,1,{},()=>true);
 try{const a=q.pull(0);await assert.rejects(q.pull(1),/同時消費/);assert.equal((await a)[0],0);assert.equal((await q.pull(3))[0],3);}finally{q.close()}assert.equal(closed,2);console.log('budget with support reserve',b);
});
test('missing base for compact packet closes all workers, no mixed data returned',async()=>{
 const {api}=open();let closed=0;const q=api.createGopReadSession13878([{start:0,targets:[0]},{start:1,targets:[1]}],{slots:2,buffer:2},()=>({open(){return {async pull(){return {ranges:new Uint32Array(0),values:new Uint32Array(0),used:0};},close(){}}},close(){closed++;}}),{},1,1,{},()=>true);
 await assert.rejects(q.pull(0),/背景不一致/);assert.equal(closed,2);await assert.rejects(q.pull(1),/背景不一致/);
});
test('numeric worker timing comparison, 96 frames; exact classification and field in both paths', {timeout:20000},async()=>{
 const {api}=open(),sample=api.makeFieldSampler333(W,H),frames=Array.from({length:96},(_,i)=>paint(i)),results=[],times=[];
 for(const [compact,field] of [[false,false],[false,true],[true,false],[true,true]]){
  const p=perf(),worker=api.componentWorker512(W,H,base,p,{field13880:field,compact13880:compact});let output;
  try{await worker.submit(base.slice());const packets=compact?frames.map(f=>api.unpackGopFrame13879(api.packGopFrame13879(f,base),base,N)):frames;const start=performance.now();output=await Promise.all([async()=>{const out=[];for(const pixels of packets){const r=await worker.submit(pixels);out.push({rows:[...r],field:field?r.field13880:sample(pixels,base)});}return out;}].map(f=>f()));times.push({mode:(compact?'compressed':'raw')+'-transfer+'+(field?'worker':'main')+'-field',ms:Math.round(performance.now()-start),copyMs:Math.round(p.workerCopyMs),savedBytes:p.classRawAvoided13880||0});}
  finally{worker.close()}results.push(output);
 }
 for(const r of results.slice(1))assert.deepEqual(results[0],r);console.log('numeric classification A/B (packets pre-existing; no video decoder)',JSON.stringify(times));
});

test('four real workers, exact parallel field evidence; timing informational', {timeout:20000},async()=>{
 const {api}=open(),sample=api.makeFieldSampler333(W,H),frames=Array.from({length:120},(_,i)=>paint(i)),all=[],timing=[];
 for(const field of [false,true]){
  const workers=Array.from({length:4},()=>api.componentWorker512(W,H,base,perf(),{field13880:field}));const rows=Array(frames.length);
  try{await Promise.all(workers.map(w=>w.submit(base.slice())));const begin=performance.now();await Promise.all(workers.map(async(w,k)=>{for(let i=k;i<frames.length;i+=4){const r=await w.submit(frames[i]);rows[i]={rows:[...r],field:field?r.field13880:sample(frames[i],base)};}}));timing.push({field,ms:Math.round(performance.now()-begin)});}finally{workers.forEach(w=>w.close());}all.push(rows);
 }
 assert.deepEqual(all[0],all[1]);console.log('4-worker numeric field A/B',JSON.stringify(timing));
});
