const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test'),{Worker}=require('node:worker_threads');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8').replace(/\r\n/g,'\n');
const start=html.indexOf('function gopPlan13878('),end=html.indexOf('function createContinuousFrameReader13738(',start);
assert(start>=0&&end>start);
const {gopPlan13878,gopBudget13878,createGopReadSession13878}=new Function(html.slice(start,end)+';return {gopPlan13878,gopBudget13878,createGopReadSession13878};')();
const W=16,H=8,bytes=W*H*4;
const fixture=(count=144,k=24)=>{const samples=Array.from({length:count},(_,i)=>({index:i,timestamp:i*16667,key:i%k===0,keyIndex:i-i%k}));return {samples,targets:samples};};
const p=()=>({slots:4,buffer:5,estimatedBytes:123,cores:8});
const paint=ts=>Uint8ClampedArray.from({length:bytes},(_,j)=>(Math.floor(ts/16667)*19+j*13)%251);
const factory=(state,opts={})=>slot=>{
 let hostClosed=false,sessionClosed=false,openSet=null;
 const worker=new Worker(`const {parentPort}=require('node:worker_threads');parentPort.on('message',({ts,bytes,ms,wrong})=>{const p=new Uint8ClampedArray(wrong?1:bytes);for(let i=0;i<p.length;i++)p[i]=(Math.floor(ts/16667)*19+i*13)%251;setTimeout(()=>parentPort.postMessage({ts,p},[p.buffer]),ms);});`,{eval:true});
 state.created++;let pending=null;worker.on('message',m=>{if(!pending)return;const q=pending;pending=null;state.active--;if(q.ts!==m.ts)q.reject(Error('wrong ts'));else q.resolve(m.p);});worker.on('error',e=>{if(pending){const q=pending;pending=null;state.active--;q.reject(e);}});
 return {open(wanted,start,variant){assert(!hostClosed&&!pending);state.opens.push({slot,start,targets:[...wanted]});openSet=wanted;sessionClosed=false;return {pull(ts){assert(!sessionClosed&&!pending&&openSet.has(ts));state.active++;state.peak=Math.max(state.peak,state.active);return new Promise((resolve,reject)=>{pending={ts,resolve,reject};worker.postMessage({ts,bytes,ms:opts.delay??2+(slot%3),wrong:ts===opts.bad});});},close(){sessionClosed=true;} }},close(){if(hostClosed)return;hostClosed=true;state.closed++;if(pending){const q=pending;pending=null;state.active--;q.reject(Error('closed'));}worker.terminate();}};
};
const state=()=>({created:0,closed:0,opens:[],active:0,peak:0});
test('group uses real preceding sync sample and preserves every PTS, sparse and B frame presentation, tiny GOP coalesced',()=>{
 const f=fixture(),g=gopPlan13878(f,f.targets);assert.equal(g.length,6);assert.deepEqual(g.flatMap(x=>x.targets),f.targets.map(x=>x.timestamp));assert.deepEqual(g.map(x=>x.start),[0,24,48,72,96,120]);
 const sparse=f.targets.filter((x,i)=>i%3===1),gs=gopPlan13878(f,sparse);assert.deepEqual(gs.flatMap(x=>x.targets),sparse.map(x=>x.timestamp));assert.equal(gs[0].start,0);
 const intra=fixture(96,1),ig=gopPlan13878(intra,intra.targets);assert.equal(ig.length,4);
 const b=fixture(72);[b.samples[1].timestamp,b.samples[2].timestamp]=[b.samples[2].timestamp,b.samples[1].timestamp];const sorted=b.targets.slice().sort((a,b)=>a.timestamp-b.timestamp);assert.deepEqual(gopPlan13878(b,sorted).flatMap(x=>x.targets),sorted.map(x=>x.timestamp));
});
test('reject nonmonotonic PTS groups, fake key, wrong timestamp, invalid start',()=>{
 const f=fixture();assert.deepEqual(gopPlan13878(f,[f.targets[2],f.targets[1]]),[]);assert.deepEqual(gopPlan13878(f,[{...f.targets[0],timestamp:3}]),[]);assert.deepEqual(gopPlan13878(f,f.targets,-1),[]);f.samples[24].key=false;assert.deepEqual(gopPlan13878(f,f.targets),[]);
});
test('CPU and memory budget: typical 16 cores up to 12, low memory or insufficient groups refuse',()=>{
 let a=gopBudget13878(432,300,480,360,16,8,40);assert(a.slots>=4&&a.slots<=12&&a.estimatedBytes<=a.limit);assert.equal(gopBudget13878(432,300,480,360,2,8,40).slots,0);assert.equal(gopBudget13878(432,300,480,360,16,8,1).slots,0);assert.equal(gopBudget13878(1920,1080,3840,2160,16,2,40).slots,0);
});
test('real worker_threads transport: four simultaneous exact arrays; every byte, original order, bounded buffers, reuse',async()=>{
 const f=fixture(),g=gopPlan13878(f,f.targets),s=state(),perf={},session=createGopReadSession13878(g,p(),factory(s),{},W,H,perf,()=>true);
 try{for(const [i,t] of f.targets.entries()){assert.equal(session.isBoundary(t.timestamp),i%24===0);assert.deepEqual(await session.pull(t.timestamp),paint(t.timestamp));}
 assert.equal(s.peak,4);assert.equal(perf.gopPeak13878,4);assert.equal(perf.gopFetched13878,144);assert.equal(perf.gopConsumed13878,144);assert(perf.gopReadyPeak13878<=20);assert.equal(s.created,4);assert.equal(s.opens.length,6);assert.equal(s.active,0);
 }finally{session.close();}assert.equal(s.closed,4);
});
test('skip forward remains ordered including skipped indices, backward denied',async()=>{
 const f=fixture(),s=state(),perf={},q=createGopReadSession13878(gopPlan13878(f,f.targets),p(),factory(s),{},W,H,perf,()=>true);
 try{for(const i of [5,25,56,143])assert.deepEqual(await q.pull(f.targets[i].timestamp),paint(f.targets[i].timestamp));await assert.rejects(q.pull(f.targets[143].timestamp),/順序/);}finally{q.close();}assert.equal(s.closed,4);
});
test('unexpected RGBA response stops every worker instead of returning mixed results',async()=>{
 const f=fixture(),s=state(),perf={},q=createGopReadSession13878(gopPlan13878(f,f.targets),p(),factory(s,{bad:f.targets[24].timestamp}),{},W,H,perf,()=>true);
 try{await assert.rejects(async()=>{for(const t of f.targets)await q.pull(t.timestamp);},/RGBA|中止/);}finally{q.close();}assert.equal(s.closed,4);
});
test('cancel while decoding, no stale transfer, all workers terminated',async()=>{
 const f=fixture(),s=state(),perf={},q=createGopReadSession13878(gopPlan13878(f,f.targets),p(),factory(s,{delay:100}),{},W,H,perf,()=>true);
 const pending=q.pull(f.targets[0].timestamp);await new Promise(r=>setTimeout(r,10));q.close();await assert.rejects(pending,/中止|closed/);assert.equal(s.closed,4);assert.equal(s.active,0);
});
test('failed Worker creation closes all previous resources',()=>{
 let closed=0;const f=fixture();assert.throws(()=>createGopReadSession13878(gopPlan13878(f,f.targets),p(),i=>{if(i===2)throw Error('init');return {close(){closed++}}},{},W,H,{},()=>true),/init/);assert.equal(closed,2);
});
test('route guards and late mismatch restart contract',()=>{
 assert(html.includes("gop13878?'gop':useWorker13747?"));
 assert(html.includes("error?.streamRoute13747==='gop'?gopRejected13878"));
 assert(html.includes("gop13878&&session.isBoundary(q.timestamp)"));
 assert(html.includes("mode!=='max'||selectedDecodeMode13741()==='native'"));
 const main=html.match(/<script>\n'use strict';([\s\S]*?)<\/script>/);assert(main);new Function(main[1]);
});

test('continuous reader integration: exact native gates, boundary mismatch triggers whole scan retry and releases workers',async()=>{
 const a=html.indexOf('function createContinuousFrameReader13738('),b=html.indexOf('// Native sequential playback',a);
 assert(a>=0&&b>a);
 const body=html.slice(a,b);
 const build=new Function('track','pixels','bad','timing',html.slice(start,end)+'\n'+body+`
 const navigator={hardwareConcurrency:8,deviceMemory:8},activeReaders13735=new Set(),gopRejected13878=new WeakSet(),streamWorkerRejected13747=new WeakSet(),streamGpuCanvasRejected13750=new WeakSet(),streamRgbaAheadRejected13754=new WeakSet(),streamAheadRejected13752=new WeakSet(),streamRgbaRejected13753=new WeakSet(),streamSoftwareRejected13755=new WeakSet(),streamRejected13738=new WeakSet(),rememberedStreamColor13741=new WeakMap();
 let opened=0,closed=0,submitted=0,refs=0;const source={size:123};
 const avcTrack13738=async()=>track,streamVariants13740=()=>[{name:'CPU優先Canvas',config:{},render:'canvas'}],prioritizeStreamVariants13741=v=>v,softwareVariants13755=v=>v;
 const createAvcWorker13747=()=>{let hostClosed=false;opened++;return {support:async()=>true,open(wanted,at,v){let shut=false;return {pull:async ts=>{if(shut||hostClosed||!wanted.has(ts))throw Error('session');return pixels(ts);},close(){shut=true;}}},close(){if(!hostClosed){hostClosed=true;closed++;}}};};
 const compareStreamFrame13739=(p,ts,px)=>p?.measured?.pts!==ts||p.pixels.some((v,i)=>v!==px[i])?{message:'strict difference'}:null;
 const nativeStreamReference13740=async(verify,plan,i,pts)=>{refs++;return verify(plan[i]);};
 const verifyStreamFrame13739=async(verify,plan,i,pts,px)=>{const p=await nativeStreamReference13740(verify,plan,i,pts);const issue=compareStreamFrame13739(p,pts,px);if(issue)throw Error(issue.message);return p;};
 const plan=track.visible.map((q,i)=>({index:i,time:q.time,seek:q.time,ts:q.timestamp}));
 const perf={readMs:0},fallback=()=>({get:async()=>({fallback:true}),close(){}}),pool={submit:()=>{submitted++;return Promise.resolve([]);}};
 const reader=createContinuousFrameReader13738(plan,source,16,8,perf,pool,{duration:3,videoWidth:16,videoHeight:8},null,'max',fallback,true,false,false,false,false,null,source,true);
 const verify=async j=>{const p=pixels(j.ts);if(j.index===bad)p[0]^=1;return {measured:{pts:j.time+(j.index===timing?.index?timing.offset:0)},pixels:p};};
 return {reader,plan,perf,source,verify,stats:()=>({opened,closed,submitted,refs,rejected:gopRejected13878.has(source),active:activeReaders13735.size})};
 `);
 const x=fixture(),track={samples:x.samples,visible:x.targets.map(t=>({...t,time:t.timestamp/1e6})),config:{codedWidth:16,codedHeight:8}};
 const ok=build(track,paint,-1,null);
 try{for(let i=0;i<ok.plan.length;i++)assert.deepEqual((await ok.reader.get(i,ok.verify)).pixels,paint(ok.plan[i].ts));assert.equal(ok.perf.gopBoundaryChecks13878,6);assert.equal(ok.perf.streamFrames13738,144);assert.equal(ok.stats().submitted,144);assert.ok(ok.perf.gopPeak13878>1);}finally{await ok.reader.close();}
 assert.equal(ok.stats().opened,ok.stats().closed);assert.equal(ok.stats().active,0);
 const fail=build(track,paint,24,null);
 try{for(let i=0;i<24;i++)await fail.reader.get(i,fail.verify);await assert.rejects(fail.reader.get(24,fail.verify),e=>e.streamRetry13738===true&&e.streamRoute13747==='gop');assert.equal(fail.stats().submitted,24);assert.equal(fail.stats().rejected,true);}finally{await fail.reader.close();}
 assert.equal(fail.stats().opened,fail.stats().closed);
 const early=build(track,paint,0,null);try{assert.equal((await early.reader.get(0,early.verify)).fallback,true);assert.equal(early.stats().submitted,0);assert.equal(early.stats().rejected,true);}finally{await early.reader.close();}
 assert.equal(early.stats().opened,early.stats().closed);
});
