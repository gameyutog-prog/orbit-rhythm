const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function createComboTimeline13765'),b=html.indexOf('function comboMismatch13765',a);
const {createComboTimeline13765,comboEventEvidence13790}=new Function(html.slice(a,b)+';return {createComboTimeline13765,comboEventEvidence13790};')();
function sample(c){const t=createComboTimeline13765({confidence:.81,gap:.10});for(let i=0;i<4;i++)t.push(i/60,{value:100,confidence:c});for(let i=4;i<8;i++)t.push(i/60,{value:103,confidence:.97});const r=t.finish();assert.equal(r.events.length,1);assert.equal(r.events[0].delta,3);return [r.events[0].confidence,comboEventEvidence13790(r)(r.events[0])];}
assert.deepEqual(sample(.82),[.82,'weak']);assert.deepEqual(sample(.86),[.86,'corroborated']);assert.deepEqual(sample(.95),[.95,'strict']);
const c=html.indexOf('function numericGapSignature13860'),d=html.indexOf('function renderNearGap13860',c);assert(c>=0&&d>c);
const env=new Function(html.slice(c,d)+`
let file={},revision=1,rows=[],o={data:{events:[{from:1,to:1.016,delta:2}]}},mode='auto',confirmed=true,scopes=[{start:0,end:3}],tempo={requested:false,signature:''},bpm=120,opt={ticks:2},quality='strict',conflict=false,missing={from:1,time:1.016,delta:2,possible:0};
function comboOwner13765(){return o;}function comboConfirmed13766(){return confirmed;}function comboMode13766(){return mode;}function comboScope13765(){return scopes;}function comboTempoSelection13803(){return tempo;}function $(n){return {value:bpm};}function comboAuditOptions13766(){return opt;}function comboEventEvidence13790(){return ()=>quality;}function comboMismatch13765(){return {missing:[missing]};}function comboCadence13780(){return [];}function cadenceConflict13780(){return conflict;}function scoreGapCurrent13852(){return false;}
const i={from:1,to:1.016,numericGap13860:{file,revision,data:o.data,start:1,end:1.016,delta:2,possible:0,signature:numericGapSignature13860(scopes,bpm,opt,tempo)}};
return {current:()=>numericGapNearCurrent13860(i),setQuality:v=>quality=v,setBpm:v=>bpm=v,setConflict:v=>conflict=v,setMissing:v=>missing=v,setMode:v=>mode=v,setRevision:v=>revision=v};
`)();
assert(env.current());env.setQuality('weak');assert(!env.current());env.setQuality('strict');env.setBpm(150);assert(!env.current());env.setBpm(120);env.setConflict(true);assert(!env.current());env.setConflict(false);env.setMissing({from:1,time:1.016,delta:2,possible:1});assert(!env.current());env.setMissing({from:1,time:1.016,delta:2,possible:0});assert(env.current());env.setMode('score');assert(!env.current());env.setMode('auto');env.setRevision(2);assert(!env.current());
console.log('Both endpoint confidence, numeric visual search stale/settings/weak/changed-candidate guards PASS');
