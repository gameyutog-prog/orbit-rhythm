const assert=require('node:assert/strict');
// 13781: distinguish OCR change events from the sum of observed combo
// increments. Resets split segments; never use maximum combo as total hits.
function comboTotals13781(data){
 const events=Array.isArray(data?.events)?data.events:[],r=Array.isArray(data?.readings)?data.readings:[];
 const by=new Map();let increments=0,changes=0,gaps=0,invalid=0;
 for(const e of events){
  if(!e||!Number.isInteger(e.segment)||!Number.isSafeInteger(e.delta)||e.delta<1||e.delta>100||!Number.isFinite(e.from)||!Number.isFinite(e.to)||e.to<e.from){invalid++;continue;}
  increments+=e.delta;changes++;gaps+=+(e.delta>1);by.set(e.segment,(by.get(e.segment)||0)+e.delta);
 }
 const frames=Number.isSafeInteger(data?.frames)&&data.frames>=r.length?data.frames:null,u=Number.isSafeInteger(data?.unknown)&&data.unknown>=0?data.unknown:null;
 const pending=frames!==null&&u!==null&&frames>=r.length+u?frames-r.length-u:null;
 return {increments,changes,multi:gaps,segments:by.size,invalid,pending,notGroundTruth:true};
}

const e=(delta,segment=0,from=1,to=1.01)=>({delta,segment,from,to});
let a=comboTotals13781({events:[e(1),e(2),e(1,1)],readings:[{},{}],frames:5,unknown:2});
assert.deepEqual(a,{increments:4,changes:3,multi:1,segments:2,invalid:0,pending:1,notGroundTruth:true});
assert.equal(comboTotals13781({events:[e(101),e(0),e(1.5),e(1,null),e(1,0,4,3)]}).invalid,5);
assert.equal(comboTotals13781({events:[e(2),e(3)]}).increments,5);
assert.equal(comboTotals13781({frames:1,readings:[{},{}],unknown:0}).pending,null);
assert.equal(comboTotals13781({frames:5,readings:[{},{}],unknown:4}).pending,null);
assert.equal(comboTotals13781(null).changes,0);
const d={events:[e(3)],readings:[{}],frames:2,unknown:1};const snapshot=JSON.stringify(d);
for(let i=0;i<1000;i++)comboTotals13781(d);assert.equal(JSON.stringify(d),snapshot);function crossingPriority13781(m,evidence,excess){
 return !!m?.selected&&Array.isArray(evidence?.outer)&&evidence.outer.length===2&&evidence.outer.every(x=>x?.status==='cap')&&Array.isArray(excess)&&excess.some(g=>g.kind==='excess'&&Number.isFinite(g.from)&&Number.isFinite(g.to)&&g.from<=m.from&&g.to>=m.to);
}

const pair={selected:true,from:4.74,to:4.86},evidence={outer:[{status:'cap'},{status:'cap'}]},excess=[{kind:'excess',from:4.05,to:5.46}];
assert.equal(crossingPriority13781(pair,evidence,excess),true);
assert.equal(crossingPriority13781({...pair,selected:false},evidence,excess),false);
assert.equal(crossingPriority13781(pair,{outer:[{status:'cap'},null]},excess),false);
assert.equal(crossingPriority13781(pair,evidence,[{...excess[0],kind:'omission'}]),false);
assert.equal(crossingPriority13781(pair,evidence,[{...excess[0],to:4.85}]),false);
assert.equal(crossingPriority13781(pair,evidence,[]),false);
console.log('13 total/crossing-priority guards PASS');
