const fs=require('fs'),assert=require('assert/strict'),{performance}=require('perf_hooks');
const path=require('node:path'),now=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(s,n){const a=s.indexOf('function '+n+'('),b=s.indexOf('\nfunction ',a+1);if(a<0)throw Error(n);return s.slice(a,b<0?s.length:b).split('\nif(typeof module===')[0].split('\nlet comboAutoPending13883')[0]}
function funcs(s,names,prep=''){return new Function(prep+'\n'+names.map(n=>fn(s,n)).join('\n')+'\nreturn {'+names.join(',')+'}')()}
const {comboAutoPlan13883}=funcs(now,['comboAutoPlan13883'],'function comboStableReads13789(data){return {raw:data.readings}};function comboTimeKey13793(t){return Math.round(t*1e6)};function passiveMarked1944(q){return Object.hasOwn(q,"passiveConfirmed1944")};function validGuideColor317(c){return /^#[0-9a-f]{6}$/i.test(c)};function guideFingerprint316(q){return JSON.stringify([q.time,q.x,q.w,q.d,q.dx,q.type,q.ribbonPath||null])};');
const scope=[{start:0,end:12}];
function row(type='hold',selected=false){return {time:2,d:2.6,x:2,w:2,dx:0,dir:0,tailDir:0,type,selected,reviewed:false};}
function setEvidence(q,kind){q.guideEvidence316={signature:JSON.stringify([q.time,q.x,q.w,q.d,q.dx,q.type,q.ribbonPath||null]),result:{status:kind==='guide'?'guide-review':'caps-visible',ends:[0,1].map(()=>({frames:8,cap:kind==='guide'?0:8,noCap:kind==='guide'?8:0}))}};return q}
function timeline(flat=false){const readings=Array.from({length:601},(_,i)=>({time:i/60,value:flat?20:20+Math.floor(i/15),confidence:.96,segment:1}));return {data:{readings,events:[]},exact:new Set(readings.map(r=>Math.round(r.time*1e6)))}}
function run(q,others=[],fresh=[q],flat=false,modify=null){const {data,exact}=timeline(flat);if(modify)modify(data,exact);return comboAutoPlan13883(data,[q,...others],fresh,scope,120,{ticks:2},exact);}
let q=setEvidence(row(),'hold');assert.equal(run(q)[0].kind,'hold');
q=setEvidence(row('unknown',false),'guide');q.guideSweep316=true;q.hue317=2;assert.equal(run(q,[],[q],true)[0].kind,'guide');
assert.equal(run(q,[],[q],false).length,0);assert.equal(run(q,[{time:3,d:0}], [q],true).length,0);assert.equal(run(q,[],[],true).length,0);assert.equal(run(q,[],[q],true,(_,x)=>x.clear()).length,0);assert.equal(run(q,[],[q],true,(d)=>d.readings[170].confidence=.84).length,0);
q=setEvidence(row(),'hold');assert.equal(run(q,[],[q],true).length,0);assert.equal(run(q,[],[q],false,d=>d.readings[170].segment=2).length,0);q.reviewed=true;assert.equal(run(q).length,0);q.reviewed=false;q.passiveConfirmed1944=true;assert.equal(run(q).length,0);
q={...row('tap',false),time:4,d:0,recovery13734:{near:6,nearMadMs:7,laneError:.1,widthError:.2,fill:.8,arrowFrames:0}};
let data={readings:Array.from({length:601},(_,i)=>({time:i/60,value:i<240?10:11,confidence:.96,segment:1})),events:[{from:239/60,to:4,delta:1,confidence:.96,segment:1}]},exact=new Set(data.readings.map(r=>Math.round(r.time*1e6)));
assert.equal(comboAutoPlan13883(data,[q],[q],scope,120,{ticks:2},exact)[0].kind,'tap');assert.equal(comboAutoPlan13883(data,[q,{...q,x:5}],[q],scope,120,{ticks:2},exact).length,0);data.events[0].delta=2;assert.equal(comboAutoPlan13883(data,[q],[q],scope,120,{ticks:2},exact).length,0);
console.log('combo positive hold/guide/tap and abstain ambiguity, missing exact frame, old row, weak/reset, passive, chord, multi-increase PASS');
if(now.includes('function selectedFlatGuide13884')){
 let g={...row('hold',true),ribbonPath:[{u:0,x:2,w:2},{u:1,x:2,w:2}],visual224:{approximateHold:true,colors:[0,0,.98,0],tailEvidence:0}};
 g=setEvidence(g,'guide');g.guideEvidence316.result.colorStatus='approximate-visible-color';g.guideEvidence316.result.observedColor='#2bb285';
 g.bandEvidence13737={signature:g.guideEvidence316.signature,edges:[0,1].map(()=>({frames:25,actual:25,matches:0}))};g.passiveExact13830={result:{ends:[{thin:0,thick:0},{thin:0,thick:0}]}};
 const a=timeline(true);assert.equal(comboAutoPlan13883(a.data,[g],[g],scope,120,{ticks:2},a.exact)[0].kind,'guide');
 a.data.readings[119].value=21;assert.equal(comboAutoPlan13883(a.data,[g],[g],scope,120,{ticks:2},a.exact).length,0);a.data.readings[119].value=20;
 g.guideEvidence316.result.ends[0].cap=1;assert.equal(comboAutoPlan13883(a.data,[g],[g],scope,120,{ticks:2},a.exact).length,0);g.guideEvidence316.result.ends[0].cap=0;
 g.bandEvidence13737.edges[0].matches=1;assert.equal(comboAutoPlan13883(a.data,[g],[g],scope,120,{ticks:2},a.exact).length,0);g.bandEvidence13737.edges[0].matches=0;
 g.passiveExact13830={result:{ends:[{thin:1,thick:0},{thin:0,thick:0}]}};assert.equal(comboAutoPlan13883(a.data,[g],[g],scope,120,{ticks:2},a.exact).length,0);
 console.log('selected approximate hold with whole-band flat, two exact endpoint checks and pure color corrected; reset/cap/passive negatives withheld');
}
// Region-specific BPM permits the same isolated hold and rejects a split area.
q=setEvidence(row(),'hold');{const v=timeline(false);assert.equal(comboAutoPlan13883(v.data,[q],[q],scope,0,{ticks:2,tempoRegions13883:[{start:0,end:8,bpm:120}]},v.exact).length,1);assert.equal(comboAutoPlan13883(v.data,[q],[q],scope,0,{ticks:2,tempoRegions13883:[{start:0,end:3,bpm:120},{start:3,end:8,bpm:120}]},v.exact).length,0)}
