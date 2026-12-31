const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function associateJudgeWitness13868'),b=html.indexOf('function scoreGapNearPlan13859',a);assert(a>=0&&b>a);
const {associateJudgeWitness13868}=new Function(html.slice(a,b)+';return {associateJudgeWitness13868};')();
const cap={kind:'white',lane:5,w:2,y:.7075},frames=[{time:1.983333,judge:[],cover:[]},{time:2,judge:[cap],cover:[]},{time:2.016667,judge:[],cover:[]}];
const mk=()=>({kind:'white',lane:5,w:2,last:1.983333,depthEnd:.661,after:2,arrivalUnknown:true}),cl=x=>JSON.parse(JSON.stringify(x));
let e=mk();associateJudgeWitness13868(frames,[e],[]);assert.equal(e.lineWitness13868.time,2);assert(e.lineWitness13868.notHitTime&&e.lineWitness13868.actualSourceFrame);
let o={kind:'white',lane:5,w:2,second:{last:1.983333,depthEnd:.661},after:2,noConnection:true};associateJudgeWitness13868(frames,[],[o]);assert.equal(o.lineWitness13868.time,2);assert(o.noConnection);
function reject(fn,mod=()=>{}){const f=cl(frames),e=mk();fn(f);mod(e);associateJudgeWitness13868(f,[e],[]);assert(!e.lineWitness13868);}
reject(f=>f[1].judge=[]);reject(f=>f[1].judge.push({...cap}));reject(f=>f[1].judge.push({kind:'pink',lane:5,w:2,y:.706}));reject(f=>f[2].judge.push({...cap}));reject(f=>f[1].cover.push({kind:'gold',lane:4,w:4,lo:.68,hi:.72}));reject(f=>f[1].time+=.006);reject(f=>f[0].time-=.006);reject(f=>f[1].judge[0].y=.696);reject(f=>f[1].judge[0].lane=6);reject(f=>f[1].judge[0].w=3);reject(f=>{},e=>e.depthEnd=.707);reject(f=>{},e=>e.depthEnd=.4);
console.log('Exact actual source frame at line with prior shape, duplicate/static/flash/wrong-time/near-only rejected; no hit claim PASS');
