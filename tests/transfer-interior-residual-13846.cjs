const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8'),range=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const core=process.env.RHYVIA_TEST_CORE?html:[range('function createComboTimeline13765','\nfunction '),range('function comboStableReads13789','\nfunction '),range('function comboEventEvidence13790','\nfunction '),range('function guideShape316','\nfunction guideTargets316'),range('function interiorKnownShortProof13847','\nfunction '),range('function interiorKnownShort13846','\nfunction interiorPulseCurrent13841')].join('\n');
const {createComboTimeline13765,interiorPulseAudit13841,guideFingerprint316}=new Function(core+';return {createComboTimeline13765,interiorPulseAudit13841,guideFingerprint316};')();
const hold={time:1,d:5,x:2,w:4,dx:1,type:'goldHold',selected:true,reviewed:false};hold.guideEvidence316={signature:guideFingerprint316(hold),result:{status:'caps-visible'}};
const notes=[...Array.from({length:21},(_,i)=>1+i*.25),2.63,2.63,4.5,4.5];
function data(times=notes){const tr=createComboTimeline13765({gap:.10,confidence:.81});for(let i=0;i<420;i++){const t=i/60;tr.push(t,{value:100+times.filter(x=>x<=t+1e-7).length,confidence:.94});}return tr.finish();}
function known(time,x,w=2){const n={time,d:0,x,w,dx:0,type:'tap',selected:true,reviewed:false,wideColorReview13823:{palette:'white'}};n.wideBlindExact13817={signature:guideFingerprint316(n),result:{status:'moving-cap-observed',frames:10,support:8,arrival:time+.001}};return n;}
const a=known(2.631,0),b=known(4.501,9),aa=known(2.631,9),bb=known(4.501,0);
const run=list=>interiorPulseAudit13841(data(),list,[{start:0,end:7}],120,{ticks:2,timingTolerance:.025}).out;
let q=run([hold]);assert.deepEqual(q.map(v=>[v.kind,v.delta,v.residual,v.knownShorts.length]),[['between-ticks',2,2,0],['multi-at-tick',3,3,0]]);
let snapshot=JSON.stringify([hold,a,b]);q=run([hold,a,b]);assert.equal(JSON.stringify([hold,a,b]),snapshot);assert.deepEqual(q.map(v=>[v.kind,v.delta,v.residual,v.knownShorts.length]),[['between-ticks',2,1,1],['multi-at-tick',3,2,1]]);
assert(q.every(v=>v.notGroundTruth&&!v.autoCorrection&&v.knownShorts[0].conditional));assert.equal(run([hold,a,b,aa,bb]).length,0);
assert.equal(run([hold,{...a,selected:false},b]).length,1);assert.equal(run([hold,{...a,wideBlindExact13817:undefined},b]).length,1);assert.equal(run([hold,{...a,type:'trace'},b]).length,1);assert.equal(run([hold,{...a,time:2.655},b]).length,1);
assert.equal(run([hold,known(2.631,3),b]).length,1);assert.equal(run([hold,a,known(2.631,1),b]).length,1);assert.equal(run([hold,known(2.5,0),b]).length,1);
const stale=structuredClone(a);stale.wideBlindExact13817.result.arrival+=.06;assert.equal(run([hold,stale,b]).length,1);
assert.equal(interiorPulseAudit13841(data(notes.slice(0,21)),[hold],[{start:0,end:7}],120,{ticks:2}).out.length,0);
console.log('numeric conditional residual: +2 off-period and +3 regular; existing independent 1-count white cap leaves +1/+2; no alert when explained; uncertain, overlap and stale guards PASS');

