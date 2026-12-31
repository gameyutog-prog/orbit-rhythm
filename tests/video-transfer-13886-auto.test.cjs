const fs=require('node:fs'),assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const source=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
const choose=new Function(cut('function autoROIChoice13885(','async function autoComboPrepare13885(')+';return autoROIChoice13885')();
const proof=new Function('function comboStableReads13789(d){return {raw:d.readings}};function comboTimeKey13793(t){return Math.round(t*1e6)};function guideFingerprint316(q){return q.sig};'+cut('function autoComboProof13885(','function comboAutoApply13883(')+';return autoComboProof13885')();
function roi(){return {total:1,ambiguous:false,suggestions:[{roi:[.07,.31,.24,.11],mean:.94,windows:2,increases:4,stable:6,readings:[0,1,2,3,4,5,6,7].map((n)=>({time:n*.1,window:n<4?0:1,value:Math.floor(n/2)+90,confidence:.95}))}]}}
test('automatic selection requires unique, central-band, corroborated small increasing digit sequence',()=>{
 assert.deepEqual(choose(roi()),[.07,.31,.24,.11]);for(const change of [r=>r.ambiguous=true,r=>r.total=2,r=>r.suggestions[0].roi[1]=.02,r=>r.suggestions[0].mean=.87,r=>r.suggestions[0].mean=NaN,r=>r.suggestions[0].readings.forEach(p=>p.value*=100),r=>r.suggestions[0].readings.forEach(p=>delete p.confidence)]){const r=roi();change(r);assert.equal(choose(r),null)}
});
function measured(ticks){const readings=Array.from({length:721},(_,i)=>({time:i/60,value:90+ticks.filter(t=>t<=i/60+1e-8).length,segment:1,confidence:.96}));return {data:{readings,events:[]},exact:new Set(readings.map(r=>Math.round(r.time*1e6)))}}
const hold=(t,d=2.5)=>({time:t,d,type:'goldHold',selected:true,sig:String(t),guideEvidence316:{signature:String(t),result:{status:'caps-visible',ends:[0,1].map(()=>({frames:8,cap:8,noCap:0}))}}});
test('independent caps plus periodic exact one-count increments verify combo; two bands infer observed rate',()=>{
 const a=hold(1),b=hold(5),ticks=[...Array.from({length:11},(_,i)=>1+i*.25),...Array.from({length:11},(_,i)=>5+i*.25)],m=measured(ticks),scope=[{start:0,end:12}];
 const result=proof(m.data,[a,b],scope,m.exact);assert.equal(result.verified,true);assert.equal(result.holds,2);assert(Math.abs(result.period-.25)<.001);
 assert.equal(proof(m.data,[a],scope,m.exact).period,0);assert.equal(proof(m.data,[a,b],scope,new Set()).verified,false);
 for(const q of [a,b])q.guideEvidence316.result.ends[0].cap=0;assert.equal(proof(m.data,[a,b],scope,m.exact).verified,false);
});
test('isolated tap agreement also confirms role but never guesses BPM',()=>{
 const ts=[1,4,7],r=ts.map(time=>({time,d:0,type:'tap',selected:true})),m=measured(ts),scope=[{start:0,end:12}];
 assert.deepEqual(proof(m.data,r,scope,m.exact),{verified:true,period:0,taps:3,holds:0});
 assert.equal(proof(m.data,[...r,{time:1,d:0,type:'tap'}],scope,m.exact).verified,false);
 assert.equal(proof(measured([2,5,8]).data,r,scope,m.exact).verified,false);
});
test('auto path is not gated by manual confirmation, and settings are scoped to detail mode',()=>{
 assert.match(source,/function autoScanEnabled565\(\)\{return workflowAutoMode513\(\)&&\$\('quickAuto407'\).checked;\}/);
 assert.match(source,/workflowAutoMode513\(\)&&!await autoComboPrepare13885\(\)/);
 assert.match(source,/\$\('comboManualSettings13885'\).hidden=auto/);
 assert.match(source,/o.autoSetup13885=\{revision:r,status:'observe'\}/);
 assert.match(source,/!proof.verified\)\{o.autoSetup13885.status='score'/);
});
