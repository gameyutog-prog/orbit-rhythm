const assert=require('node:assert/strict');
function guideFingerprint316(q){return JSON.stringify([q.time,q.x,q.w,q.d,q.dx,q.type,q.ribbonPath||null]);}

// Validate stored observation entries before presenting exact-source jump
// controls, never a playable note or presumed link to the selected ribbon.
function nearCapObservations13785(q,edge,duration){
 if(!q||![0,1].includes(edge)||!Number.isFinite(duration)||duration<=0)return [];
 const at=q.time+q.d*edge,kind=q.type==='goldHold'?'gold':'green';if(!Number.isFinite(at))return [];
 const v=(Array.isArray(q.nearCapReview13784)?q.nearCapReview13784:[]).find(x=>x.signature===guideFingerprint316(q)&&x.edge===edge);
 if(!v||!Array.isArray(v.observations)||!Number.isInteger(v.requested)||!Number.isInteger(v.measured)||v.measured<0||v.measured>v.requested)return [];
 return v.observations.slice(0,8).filter(e=>e&&e.kind===kind&&[e.from,e.last,e.after,e.depthStart,e.depthEnd].every(Number.isFinite)&&e.from>=0&&e.from<=e.last&&e.last<e.after&&e.after<=duration+.001&&e.after-e.last<=.055001&&e.depthStart>=.4&&e.depthStart<=e.depthEnd&&e.depthEnd>=.65&&e.depthEnd<=.70&&Number.isInteger(e.frames)&&e.frames>=4&&e.frames<=90&&Number.isInteger(e.lane)&&Number.isInteger(e.w)&&e.lane>=0&&e.w>=1&&e.lane+e.w<=12&&(edge?e.from>=at+.06&&e.after<=at+1.201:e.from>=at-1.201&&e.after<=at-.06)&&e.notGroundTruth===true&&e.arrivalUnknown===true);
}

const q={time:5.048,d:.888,x:1,w:2,dx:3,type:'hold'};
const e={from:6.7167,last:6.8333,after:6.85,depthStart:.4025,depthEnd:.6575,frames:8,lane:8,w:2,kind:'green',notGroundTruth:true,arrivalUnknown:true};
const record={signature:guideFingerprint316(q),edge:1,requested:68,measured:68,observations:[e]};
q.nearCapReview13784=[record];
assert.equal(nearCapObservations13785(q,1,12)[0],e);
assert.equal(nearCapObservations13785(q,0,12).length,0);
assert.equal(nearCapObservations13785({...q,x:2},1,12).length,0);
assert.equal(nearCapObservations13785(q,1,6.82).length,0);
const invalid=(changes)=>{const m={...q,nearCapReview13784:[{...record,observations:[{...e,...changes}]}]};assert.equal(nearCapObservations13785(m,1,12).length,0);};
invalid({after:7.05});invalid({after:6.82});invalid({frames:3});invalid({lane:11,w:2});invalid({kind:'gold'});invalid({arrivalUnknown:false});invalid({notGroundTruth:false});invalid({depthEnd:.61});invalid({from:5.8});invalid({after:8,last:7.99});
assert.equal(nearCapObservations13785({...q,nearCapReview13784:[{...record,measured:70}]},1,12).length,0);
console.log('15 direct source-frame review guards PASS');