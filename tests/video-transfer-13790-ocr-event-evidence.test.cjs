const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_SOURCE||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function comboEventEvidence13790('),b=html.indexOf('\nlet comboState13765',a);assert(a>=0&&b>a);
const {proof,mismatch}=new Function(html.slice(a,b)+';return {proof:comboEventEvidence13790,mismatch:comboMismatch13765};')();

const readings=Array.from({length:180},(_,i)=>({time:i/60,value:10+(i>=60),confidence:.86,segment:0})),ev={from:59/60,to:1,delta:1,confidence:.86,segment:0},d={readings,events:[ev]},scopes=[{start:0,end:3}];
assert.equal(proof(d)(ev),'corroborated');assert.equal(proof(d)({...ev,confidence:.92}),'strict');assert.equal(proof(d)({...ev,confidence:.84}),'weak');assert.equal(proof(d)({...ev,delta:2}),'weak');
assert.equal(proof(d)({...ev,from:.8}),'weak');assert.equal(proof({...d,readings:readings.filter(r=>r.time<.9||r.time>1.1)})(ev),'weak');
assert.equal(proof({...d,readings:readings.map(r=>r.time>=1?{...r,segment:1}:r)})(ev),'weak');
assert.equal(proof({...d,readings:[...readings.filter(r=>r.time<.96),...Array.from({length:4},()=>readings[59]),...readings.slice(60)]})(ev),'weak');
const q={time:1,d:0,x:3,w:2,type:'tap',selected:true};assert.equal(mismatch(d,[q],scopes,120).missing.length,0);
let m=mismatch(d,[],scopes,120).missing;assert.equal(m.length,1);assert.equal(m[0].quality,'corroborated');assert.equal(m[0].minimum,1);
m=mismatch({...d,readings:[]},[],scopes,120).missing;assert.equal(m.length,1);assert.equal(m[0].quality,'weak');
m=mismatch({...d,events:[{...ev,confidence:.93}]},[],scopes,120).missing;assert.equal(m[0].quality,undefined);
const events=[{...ev,to:1,from:.98,confidence:.92},{...ev,to:1.1,from:1.08,confidence:.82}];const g=mismatch({...d,events},[{...q,time:1.04}],scopes,120).missing;assert(g.some(x=>x.grouped&&x.quality==='weak'));
// Every direct-repair guard must cover the review-only kinds, wherever they sit in the list.
const guards=[...html.matchAll(/\[('rail-effect','dense-combo',[^\]]*)\]\.includes\((o\.issue|i)\.kind\)/g)];assert.equal(guards.filter(m=>m[2]==='o.issue').length,1);assert.equal(guards.filter(m=>m[2]==='i').length,5);
const signals=html.match(/signals=new Set\(\[([^\]]*)\]\),out=\[\]/);assert(signals);
for(const kind of ['combo-cadence','combo-ocr-check'])for(const list of [...guards.map(m=>m[1]),signals[1]])assert(list.split(',').includes("'"+kind+"'"),kind+' guard missing');
console.log('16 event proof and weak warning safeguards PASS');
