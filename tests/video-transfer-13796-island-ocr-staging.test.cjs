const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_SOURCE||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function createComboTimeline13765('),b=html.indexOf('\n// Conservative maximum count',a),p=html.indexOf('// 13793: OCR coverage'),q=html.indexOf('\nfunction comboScope13765',p);assert(a>=0&&b>a&&p>=0&&q>p);
const mock=`
let file={},revision=1,cancelled=false,sourceClock266={},sourceClockFile266=file,canvas={width:576,height:400},owner={file,roi:[.7,.31,.24,.11],templates:[],smallTemplates:[],data:null},reads=0;
const inputs={'rights':{checked:true},'comboThreshold13765':{value:'150'},'comboDark13765':{checked:false},'comboConfidence13766':{value:'.81'},'comboGap13766':{value:'.10'}};
const $=id=>inputs[id],num=id=>id==='scanStart'?0:2,comboOwner13765=()=>owner,comboMode13766=()=>'auto',comboConfirmed13766=()=>true,comboSettings13765=()=>({gap:.1,confidence:.81}),comboShow13765=()=>{},comboReadFrame13765=(o,p)=>{reads++;return p;};
`;
const api=new Function(mock+html.slice(a,b)+'\n'+html.slice(p,q)+';return {plan:comboIslandPlan13796,begin:beginComboIslands13796,policy:comboCoveragePolicy13793,owner,clock:sourceClock266,getReads:()=>reads,stop:()=>cancelled=true,reset:()=>cancelled=false};')();
const plan=(t,n=6)=>Array.from({length:n},(_,i)=>({time:t+i/60,index:i})),p0=plan(1),p1=plan(1.12),plans=[p0,p1],range=[1,1.22],{owner}=api;
assert.equal(api.plan([p1,p0])[0].index,1);assert.equal(api.plan([p0,plan(1.02)]),null);assert.equal(api.plan([p0,null]),null);assert.equal(api.plan([p0,p0]),null);
let run=api.begin(plans,range);assert.equal(run.mode,'read');
const stage=(r,index,values)=>values.map((v,i)=>r.stage(index,i,{value:v,confidence:.99},true));
let discarded=stage(run,0,[50,50,51,51,52,52]); // failed attempt not accepted
let actual=stage(run,0,[10,10,11,11,11,11]);assert(run.accept(0,actual));assert.equal(owner.data,null);
assert(run.accept(1,stage(run,1,[16,16,17,17,17,17])));let r=run.finish();assert.equal(r.frames,12);assert.equal(r.exact,12);assert(r.committed&&r.partial);assert.equal(owner.data.events.length,2);assert.deepEqual(owner.data.events.map(e=>e.delta),[1,1]);assert.notEqual(owner.data.events[0].segment,owner.data.events[1].segment);assert.equal(owner.coverage13793.kind,'islands');
let previous=owner.data,readCount=api.getReads();run=api.begin(plans,range);assert.equal(run.mode,'reuse-exact');assert.equal(run.finish().committed,false);assert.equal(owner.data,previous);assert.equal(api.getReads(),readCount);
assert.equal(api.policy(owner,api.clock,[{time:1.10}],[1.09,1.11]),'read'); // partial coverage must not mask later full conversion
owner.data=null;run=api.begin(plans,range);run.accept(0,stage(run,0,[1,1,2,2,2,2]));assert.equal(run.finish().committed,false);assert.equal(owner.data,null);
run=api.begin(plans,range);run.accept(0,stage(run,0,[10,10,10,10,10,10]));run.accept(1,stage(run,1,[11,11,11,11,11,11]));api.stop();assert.equal(run.finish().committed,false);assert.equal(owner.data,null);api.reset();
owner.data=previous;owner.coverage13793=null;run=api.begin(plans,range);assert.equal(run.mode,'preserve-existing');assert.equal(run.finish().committed,false);assert.equal(owner.data,previous);
assert(html.includes('comboIslands13796.stage(index,i,f?.pixels??null'));assert(html.includes('found=C.finish();if(comboIslands13796?.mode===\'read\')comboIslands13796.accept(index,comboValues13796)'));
console.log('25 staged island OCR, retry discard, gap, preservation and cancel guards PASS');