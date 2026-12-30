const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8'),range=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const core=process.env.RHYVIA_TEST_CORE?html:[range('function createComboTimeline13765','\nfunction '),range('function comboStableReads13789','\nfunction '),range('function comboEventEvidence13790','\nfunction '),range('function guideShape316','\nfunction guideTargets316'),range('function interiorKnownShortProof13847','\nfunction interiorPulseCurrent13841'),range('function unknownGoldProposal13840','\nfunction unknownGoldName13840'),range('function unknownPinkProposal13828','\nfunction applyUnknownPink13828'),range('function selectedGoldKindProposal13841','\nfunction applySelectedGoldKind13841')].join('\n');
const {createComboTimeline13765,interiorPulseAudit13841,guideFingerprint316,interiorKnownShortProof13847,unknownGoldProposal13840,unknownPinkProposal13828,selectedGoldKindProposal13841}=new Function(core+';return {createComboTimeline13765,interiorPulseAudit13841,guideFingerprint316,interiorKnownShortProof13847,unknownGoldProposal13840,unknownPinkProposal13828,selectedGoldKindProposal13841};')();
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

function colorRaw(t,palette,ratio,arrow){const n={time:t,d:0,x:9,w:2,dx:0,dir:0,tailDir:0,type:palette==='green'?'trace':'unknown',selected:palette==='green',reviewed:false,wideColorReview13823:{palette},wideColorSupport13823:{palette}};
 if(palette==='gold'){delete n.wideColorReview13823;delete n.wideColorSupport13823;n.wideBlindReview13817={frames:15};n.slimGold13840=true;}
 const sig=guideFingerprint316(n);n.wideBlindExact13817={signature:sig,result:{status:'moving-cap-observed',frames:10,support:8,arrival:t,thickness13827:{status:ratio,frames:8}}};
 n.wideArrowReview13821={signature:sig,result:{status:arrow?'independent-chevron':'type-uncertain',support:arrow?8:0,clear:8,broad:0}};return n;}
const pink=unknownPinkProposal13828(colorRaw(2.631,'pink','thick-shape',true)),green=colorRaw(3.601,'green','thin-shape',false),gold=unknownGoldProposal13840(colorRaw(4.501,'gold','thin-shape',true)).proposal;
assert.equal(pink.type,'flick');assert.equal(gold.type,'goldTraceFlick');assert.deepEqual([pink,green,gold].map(q=>interiorKnownShortProof13847(q).method),['confirmed-pink','exact-thin','confirmed-gold']);
const dataMixed=data([...Array.from({length:21},(_,i)=>1+i*.25),2.63,2.63,3.60,3.60,4.5,4.5]),mix=[hold,pink,green,gold],snap=JSON.stringify(mix),mixAudit=interiorPulseAudit13841(dataMixed,mix,[{start:0,end:7}],120,{ticks:2,timingTolerance:.025}).out;
assert.deepEqual(mixAudit.map(v=>[v.residual,v.knownShorts[0].type]),[[1,'flick'],[1,'trace'],[2,'goldTraceFlick']]);assert.equal(JSON.stringify(mix),snap);
for(const q of [pink,green,gold]){const changed=structuredClone(q);changed.x--;assert.equal(interiorKnownShortProof13847(changed),null);}
const p2=structuredClone(pink);p2.widePinkCorrection13828.manual=false;assert.equal(interiorKnownShortProof13847(p2),null);const g2=structuredClone(gold);g2.slimGoldCorrection13840.signature='stale';assert.equal(interiorKnownShortProof13847(g2),null);
const g3=structuredClone(green);g3.wideBlindExact13817.result.thickness13827.status='shape-uncertain';assert.equal(interiorKnownShortProof13847(g3),null);
const orig=colorRaw(4.501,'gold','thin-shape',true);orig.type='gold';orig.selected=true;orig.wideBlindSupport13821={frames:15};orig.wideBlindExact13817.signature=orig.wideArrowReview13821.signature=guideFingerprint316(orig);
const checked=selectedGoldKindProposal13841(orig).proposal;assert.equal(checked.type,'goldTraceFlick');assert.equal(interiorKnownShortProof13847(checked).method,'confirmed-gold-kind');
console.log('known green TRACE and explicitly confirmed pink/gold types, historic fingerprint and stale/uncertain type guards PASS');


// Dense but fully attributable surroundings: two known simultaneous short
// caps on regular anchors, and one independent short-only event between them.
const denseTimes=[...Array.from({length:21},(_,i)=>1+i*.25),2.25,2.40,2.50,2.63,4.0,4.17,4.25,4.50];
const denseRows=[hold,known(2.25,0),known(2.40,9),known(2.50,0),known(4.0,0),known(4.17,9),known(4.25,0)],denseSnapshot=JSON.stringify(denseRows);
const denseData=data(denseTimes),denseRun=(d=denseData,list=denseRows)=>interiorPulseAudit13841(d,list,[{start:0,end:7}],120,{ticks:2,timingTolerance:.025}).out;
const dense=denseRun();console.log('dense results',dense.map(v=>[v.event.to,v.kind,v.residual,v.anchorKnown.length,v.skippedKnown.length]));assert.deepEqual(dense.map(v=>[v.kind,v.residual,v.anchorKnown.length,v.skippedKnown.length]),[['between-ticks',1,2,1],['multi-at-tick',2,2,1]]);
assert.equal(JSON.stringify(denseRows),denseSnapshot);
assert(dense.every(v=>v.anchorKnown.every(q=>q.delta===2&&q.residual===1)&&v.skippedKnown.every(q=>q.delta===1&&q.residual===0)));
const badRows=denseRows.map(q=>q.time===2.40?{...q,selected:false}:q);assert.equal(denseRun(denseData,badRows).length,1);
const denseStale=denseRows.map(q=>q.time===2.25?{...q,x:1}:q);assert.equal(denseRun(denseData,denseStale).length,1);
const unsupported=structuredClone(denseData);for(const q of unsupported.readings)if(q.time>=2.37&&q.time<=2.43)q.confidence=.65;assert.equal(denseRun(unsupported,denseRows).length,1);
const extra=data([...denseTimes,2.43]);assert.equal(denseRun(extra,denseRows).length,1);
const otherHold={...hold,time:2.20,d:.50,x:8,w:2};assert.equal(denseRun(denseData,[...denseRows,otherHold]).length,1);
console.log('conditional dense anchors and skipped fully accounted actual changes, incomplete/weak/competing cases withheld PASS');
