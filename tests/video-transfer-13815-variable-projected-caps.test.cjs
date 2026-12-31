const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');const range=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));const {guideFingerprint316,crossVariablePlan13782}=new Function(range('function passiveSignature1944','\nfunction passiveSelected1944')+range('function passiveTargets13830','\nfunction passiveFinish13830')+range('function disjointBandLanes13825','\nfunction ')+range('function pairedGuideExtra13825','\nfunction pairNumericGuideAdvice13825')+range('function guideShape316','\nfunction guideTargets316')+range('function guideOccluders317','\n// A green cap')+range('function toVirtualRow320',"\nif(typeof module==='object')Object.assign(module.exports,{createVariableConverter320,toVirtualRow320});")+range('function variablePulseExtra13814','\n// The geometry may be available')+';return {guideFingerprint316,crossVariablePlan13782};')();

const map=(a=0,b=12)=>({start:a,end:b,baseK:3.519,clock(t){if(t<a||t>b)return null;return t<5.8?t:5.8+1.35*(t-5.8)},inverse(s){const t=s<5.8?s:5.8+(s-5.8)/1.35;return t<a||t>b?null:t;}});
const A=map(),B=map();const q=(time,d,x,w,dx,type='hold')=>({time,d,x,w,dx,type,selected:true});
const left=q(5.05,.69,1,2,3),right=q(5.86,.95,7,1,1),rival=q(5.66,.28,4,4,-1,'unknown'),pair={a:left,b:right,rival};
const rows=[left,right,rival],r=crossVariablePlan13782([pair],rows,()=>A,12);
assert.equal(r.targets.length,2);assert.ok(r.jobs.length>0);assert.equal(r.withheld,0);
for(const target of r.targets)for(const t of target.request){const s=A.clock(t.time),e=target.v.time+t.edge*target.v.d;assert.ok([.43,.39,.35,.31,.27,.23,.19,.15,.105].some(delay=>Math.abs(e-s-delay)<1e-6));}
assert.equal(crossVariablePlan13782([pair],rows,x=>x===right?B:A,12).targets.filter(t=>!t.passiveAudit13830).length,0);
assert.equal(crossVariablePlan13782([pair],rows,x=>x===rival?null:A,12).targets.filter(t=>!t.passiveAudit13830).length,0);
const bad={...A,extrapolated:true,observedRange:{start:6,end:12}};
assert.equal(crossVariablePlan13782([pair],rows,()=>bad,12).withheld,1);
const qOther={...A,extrapolated:true};assert.equal(crossVariablePlan13782([pair],rows,()=>qOther,12).targets.filter(t=>!t.passiveAudit13830).length,0);
assert.equal(crossVariablePlan13782([pair],rows,()=>map(5.5,12),12).targets.filter(t=>!t.passiveAudit13830).length,0);
assert.equal(crossVariablePlan13782([],rows,()=>A,12).targets.filter(t=>!t.passiveAudit13830).length,0);
const r2=crossVariablePlan13782([pair,pair],rows,()=>A,12);assert.equal(r2.targets.length,2);assert.equal(r2.jobs.length,r.jobs.length);
console.log('9 variable crossing map/island gates PASS');


const p=[{from:5.9,to:6.0,kind:'cross-color-pulse',autoCorrection:false}];
const mark=q=>{q.bandEvidence13737={signature:guideFingerprint316(q),status:'uncertain',edges:[{frames:9,actual:0,matches:0},{frames:9,actual:0,matches:0}]};return q;};
const one=mark(q(5.2,2.2,1,3,0)),two=mark(q(5.6,1.9,8,2,0)),wide=mark(q(8.0,.9,2,5,0));
const pRows=[one,two,wide],snapshot=JSON.stringify(pRows),pp=crossVariablePlan13782([],pRows,()=>A,12,p);
assert.equal(pp.extraGuide13814.total,3);assert.equal(pp.extraGuide13814.checked,3);assert(pp.targets.every(x=>x.pulseExtra13814));assert(pp.jobs.length<=54);
for(const tar of pp.targets)for(const t of tar.request){assert(t.time>=A.start&&t.time<=A.end);assert([.43,.39,.35,.31,.27,.23,.19,.15,.105].some(d=>Math.abs(tar.v.time+tar.v.d*t.edge-A.clock(t.time)-d)<1e-6));}
assert.equal(crossVariablePlan13782([],pRows,()=>A,12,[]).targets.filter(t=>!t.passiveAudit13830).length,0);
const island=map(6.2,12);let diff=crossVariablePlan13782([],pRows,r=>r===wide?island:A,12,p);assert(!diff.targets.some(x=>x.q===wide&&x.pulseExtra13814));assert.equal(crossVariablePlan13782([],pRows,()=>({...A,extrapolated:true}),12,p).targets.length,0);
assert.equal(crossVariablePlan13782([],pRows,()=>({...A,observedRange:{start:6.2,end:12}}),12,p).targets.filter(t=>!t.passiveAudit13830).length,0);
const qShort=mark(q(5.2,1.5,1,2,0));qShort.bandEvidence13737.edges[0].frames=5;assert.equal(crossVariablePlan13782([], [qShort],()=>A,12,p).targets.filter(t=>!t.passiveAudit13830).length,0);assert.equal(JSON.stringify(pRows),snapshot);console.log('variable pulse exact map/time, same-island, no-extrapolation and no-mutation guards PASS');

