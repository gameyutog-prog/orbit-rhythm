const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test');
const {performance}=require('node:perf_hooks'),{Worker}=require('node:worker_threads');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function gopPlan13878('),b=html.indexOf('function createContinuousFrameReader13738(',a);
const c=html.indexOf('function variableFrameCache13742('),d=html.indexOf('function releaseVariableCache13742(',c);
const {packGopFrame13879:pack,unpackGopFrame13879:unpack,gopPackBytes13879:used,gopBudget13878:budget,createGopReadSession13878:make,variableFrameCache13742:cache}=new Function(html.slice(a,b)+'\n'+html.slice(c,d)+'\nreturn {packGopFrame13879,unpackGopFrame13879,gopPackBytes13879,gopBudget13878,createGopReadSession13878,variableFrameCache13742};')();
const W=32,H=24,N=W*H*4,base=Uint8ClampedArray.from({length:N},(_,i)=>i%251);
function paint(i){const p=base.slice();p[(i*13)%N]^=127;p[(i*29+3)%N]^=31;return p;}
const groups=(count,len)=>Array.from({length:count},(_,i)=>({start:i*len,targets:Array.from({length:len},(_,j)=>i*len+j)}));
const limits=(slots,frames,cap)=>({slots,buffer:Math.floor(frames/slots)||1,sharedBytes13879:frames*N,maxFrames13879:cap,cores:16,estimatedBytes:frames*N});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function mock(compress,stats,ms=1){return ()=>({open(targets){let closed=false;stats.opens++;return {async pull(i){assert(!closed&&targets.has(i));stats.active++;stats.peak=Math.max(stats.peak,stats.active);try{await wait(ms);if(closed)throw Error('closed');const p=paint(i);return compress?pack(p,base):p;}finally{stats.active--;}},close(){closed=true;}}},close(){stats.closed++;}});}
const stat=()=>({opens:0,active:0,peak:0,closed:0});
test('lossless blank/sparse/dense and misaligned buffer fallback',()=>{
 for(const p of [base.slice(),paint(12),Uint8ClampedArray.from(base,v=>255-v),new Uint8ClampedArray(new ArrayBuffer(N+1),1,N).fill(77)]){
  const packet=pack(p,base);assert.deepEqual(unpack(packet,base,N),p);assert(used(packet,N)<=N);
 }
 assert.equal(used(pack(base.slice(),base),N),0);assert(used(pack(paint(12),base),N)<N/20);
 assert.equal(used(pack(Uint8ClampedArray.from(base,v=>255-v),base),N),N);
});
test('malformed payload cannot be used',()=>{
 for(const r of [[0,0],[N/4,1],[0,2,1,1],[0,1]]){const ranges=Uint32Array.from(r),values=new Uint32Array(2);assert.throws(()=>unpack({ranges,values,used:ranges.byteLength+values.byteLength},base,N));}
 assert.throws(()=>unpack(pack(paint(1),base),null,N));assert.throws(()=>used({raw:new Uint8ClampedArray(N),used:1},N));
});
test('variable cache reuses exact worker representation only for identical background object',()=>{
 const p=unpack(pack(paint(11),base),base,N),job={index:1,time:1,seek:1};
 for(const ref of [base,base.slice()]){const q=cache(W,H,ref);assert(q.add(job,1,p));assert.deepEqual(q.getSync(job).pixels,paint(11));assert.equal(q.stats().reusedPack13879,ref===base?1:0);q.close();}
});
test('shared queue with tiny raw capacity never deadlocks or exceeds byte cap', {timeout:10000},async()=>{
 const s=stat(),perf={},q=make(groups(6,12),limits(4,2,2),mock(false,s),{},W,H,perf,()=>true,base);
 try{for(let i=0;i<72;i++)assert.deepEqual(await q.pull(i),paint(i));assert(perf.gopSharedPeak13879<=2*N);assert(perf.gopReadyPeak13878<=2);}finally{q.close();}
 assert.equal(s.closed,4);
});
test('completed workers recycle before final consumption; dense fallback and frame cap preserve order', {timeout:10000},async()=>{
 const s=stat(),perf={},q=make(groups(6,8),limits(2,6,48),mock(true,s),{},W,H,perf,()=>true,base);
 try{assert.deepEqual(await q.pull(0),paint(0));for(let i=0;i<100&&s.opens<3;i++)await wait(5);assert(s.opens>=3);for(let i=1;i<48;i++)assert.deepEqual(await q.pull(i),paint(i));assert.equal(perf.gopPackedFrames13879,48);assert(perf.gopSharedPeak13879<=6*N);assert.equal(perf.gopRecycle13879,6);}finally{q.close();}
});
test('real worker thread transfers compressed packets, all pixels and timestamps match', {timeout:10000},async()=>{
 let closed=0;
 const factory=()=>{const w=new Worker('const {parentPort,workerData}=require("node:worker_threads");const base=new Uint8ClampedArray(workerData);'+pack.toString()+';'+paint.toString().replace('const p=base.slice()','const N=base.length;const p=base.slice()')+';parentPort.on("message",i=>{const p=packGopFrame13879(paint(i),base);parentPort.postMessage(p,p.raw?[p.raw.buffer]:[p.ranges.buffer,p.values.buffer]);});',{eval:true,workerData:base});return {open(){return {pull(i){return new Promise((resolve,reject)=>{w.once('message',resolve);w.once('error',reject);w.postMessage(i);});},close(){}}},close(){closed++;w.terminate();}};};
 const perf={},q=make(groups(4,8),limits(4,8,32),factory,{},W,H,perf,()=>true,base);
 try{for(let i=0;i<32;i++)assert.deepEqual(await q.pull(i),paint(i));assert.equal(perf.gopPackedFrames13879,32);}finally{q.close();}assert.equal(closed,4);
});
test('higher budget remains bounded and low-memory/4K refuses',()=>{
 const a=budget(432,300,1920,1080,16,8,20);assert(a.slots>=2&&a.estimatedBytes<=a.limit);assert(a.sharedBytes13879>=2*432*300*4);assert.equal(budget(1920,1080,3840,2160,16,2,20).slots,0);
 console.log('1080p source / 432x300 / 16 cores / 8 GiB hint:',JSON.stringify(a));
});
test('simulated 720-frame workload, timing informational; same 720 exact frames', {timeout:15000},async()=>{
 // Model of the previous bounded per-group queue; no hardware video decode.
 const old=new Function("function gopBudget13878(W,H,sourceW,sourceH,cores,memory,groupCount){\n const c=Math.max(1,Math.min(64,Math.floor(Number(cores)||2))),m=Math.max(1,Math.min(32,Number(memory)||4));\n const rgba=W*H*4,source=sourceW*sourceH*4;\n if(!Number.isSafeInteger(rgba)||rgba<=0||!Number.isSafeInteger(source)||source<=0||!Number.isInteger(groupCount)||groupCount<2)return {slots:0,buffer:0,estimatedBytes:0};\n // Separate source decoder surfaces, native RGBA queue, transferred RGBA,\n // compressed cache and fixed overhead. An estimate, not a browser RAM promise.\n const limit=Math.min(768,m*64)*1048576,buffer=Math.min(32,Math.max(4,Math.floor(24*1048576/rgba)));\n const perSlot=16*source+(16+buffer)*rgba+24*1048576;\n const slots=Math.max(0,Math.min(12,c-1,groupCount,Math.floor(limit/perSlot)));\n return {slots:slots>=2?slots:0,buffer,estimatedBytes:slots>=2?perSlot*slots:0,cores:c,limit};\n}\nfunction createGopReadSession13878(groups,budget,makeWorker,variant,W,H,perf,alive){\n if(!Array.isArray(groups)||budget.slots<2||!Number.isInteger(budget.buffer)||budget.buffer<1)throw Error('独立キーフレーム・端末予算不足');\n const slots=[],all=groups.map(g=>({start:g.start,targets:g.targets,buffer:new Map(),slot:null,next:0,inFlight:null,session:null})),order=all.flatMap(g=>g.targets.map(ts=>({g,ts}))),positions=new Map(order.map((v,i)=>[v.ts,i])),boundary=new Set(all.map(g=>g.targets[0]));\n let cursor=0,next=0,closed=false,failure=null,active=0,stored=0;\n perf.gopSlots13878=budget.slots;perf.gopGroups13878=all.length;perf.gopBuffer13878=budget.buffer;perf.gopBudgetBytes13878=budget.estimatedBytes;perf.gopCores13878=budget.cores;perf.gopPeak13878=0;perf.gopReadyPeak13878=0;perf.gopFetched13878=0;perf.gopConsumed13878=0;\n function close(){if(closed)return;closed=true;for(const slot of slots){try{slot.g?.session?.close();}catch{}try{slot.worker.close();}catch{}}for(const g of all)g.buffer.clear();stored=0;}\n function fail(e){if(!failure)failure=e instanceof Error?e:Error(String(e));close();}\n function check(){if(failure)throw failure;if(closed||!alive())throw Error('並列動画読み取り中止');}\n function fill(g){\n  if(closed||!alive()||g.inFlight||g.next>=g.targets.length||g.buffer.size>=budget.buffer)return;\n  const ts=g.targets[g.next++];active++;perf.gopPeak13878=Math.max(perf.gopPeak13878,active);\n  g.inFlight=Promise.resolve().then(()=>{check();return g.session.pull(ts);}).then(pixels=>{\n    check();if(!(pixels instanceof Uint8ClampedArray)||pixels.length!==W*H*4)throw Error('区間WorkerのRGBA不一致');\n    g.buffer.set(ts,pixels);stored++;perf.gopFetched13878++;perf.gopReadyPeak13878=Math.max(perf.gopReadyPeak13878,stored);\n   }).catch(e=>{if(!closed)fail(e);}).finally(()=>{active--;g.inFlight=null;if(!closed)fill(g);});\n }\n function assign(slot){if(closed||!alive()||next>=all.length)return;try{const g=all[next++];slot.g=g;g.slot=slot;g.session=slot.worker.open(new Set(g.targets),g.start,variant);fill(g);}catch(e){fail(e);}}\n try{for(let i=0;i<budget.slots;i++){const slot={worker:makeWorker(i),g:null};slots.push(slot);}for(const slot of slots)assign(slot);check();}catch(e){close();throw e;}\n async function pop(){\n  check();const entry=order[cursor],{g,ts}=entry;\n  while(!g.buffer.has(ts)){check();if(!g.inFlight)throw Error('区間フレーム待ち不整合');await g.inFlight;}\n  check();const pixels=g.buffer.get(ts);g.buffer.delete(ts);stored--;cursor++;perf.gopConsumed13878++;\n  if(g.targets.at(-1)===ts){const slot=g.slot;g.session.close();g.session=null;slot.g=null;assign(slot);}else fill(g);\n  return pixels;\n }\n return {isBoundary:ts=>boundary.has(ts),async pull(ts){check();const i=positions.get(ts);if(!Number.isInteger(i)||i<cursor)throw Error('区間の読取順序不一致');while(cursor<i)await pop();return pop();},close};\n}\n\n"+';return createGopReadSession13878;')();
 const data=groups(6,120),times=[];
 for(const [name,fn,compress] of [['old',old,false],['shared',make,true]]){
  const s=stat(),perf={},t=performance.now(),q=fn(data,{slots:4,buffer:7,cores:16,estimatedBytes:28*N,sharedBytes13879:28*N,maxFrames13879:720},mock(compress,s,2),{},W,H,perf,()=>true,base);
  try{for(let i=0;i<720;i++)assert.deepEqual(await q.pull(i),paint(i));}finally{q.close();}
  times.push({name,ms:Math.round(performance.now()-t),peak:s.peak,mean:perf.gopMeanActive13879,queued:perf.gopReadyPeak13878,packedBytes:perf.gopPackedBytes13879});
 }console.log('simulated timer-based comparison',JSON.stringify(times));
});
