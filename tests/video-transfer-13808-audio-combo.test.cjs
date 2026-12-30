const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function audioComboCadenceAgreement13808('),b=html.indexOf('\nfunction audioCadenceWarningCurrent13808',a);assert(a>=0&&b>a);
const compare=new Function(html.slice(a,b)+';return audioComboCadenceAgreement13808;')();
const q={time:.8,d:2.71,x:4,w:2,type:'hold'},m={q,from:1.042,to:3.292,period:.25,intervals:9},cand=(period)=>({period,score:.9,pairs:12,eligible:13}),window=(from,to,candidates,extra={})=>({from,to,candidates,...extra});
const audio={windows:[window(0,8,[cand(.5),cand(1)])]};let x=compare([m],audio,2);assert.equal(x[0].state,'compatible');assert.equal(x[0].windows[0].matching.length,1);assert.equal(x[0].windows[0].matching[0].expected,.25);
assert.equal(compare([m],audio,1)[0].state,'no-match');assert.equal(compare([m],{windows:[window(0,8,[cand(.375)])]},2)[0].state,'no-match');
assert.equal(compare([m],{windows:[window(0,8,[cand(.5)],{pulseSpacingChange:{first:.5,last:.333}})]},2)[0].state,'withheld');
assert.equal(compare([m],{windows:[window(0,8,[cand(.5)]),window(0,8,[cand(.375)])]},2)[0].state,'mixed');
assert.equal(compare([m],{windows:[window(0,8,[cand(.5)]),window(0,8,[])]},2)[0].state,'partial');
assert.equal(compare([m],{windows:[window(2.9,8,[cand(.5)])]},2).length,0);
assert.equal(compare([m],{windows:[window(0,8,[{...cand(.5),score:.3}])]},2).length,0);
assert.equal(compare([{...m,intervals:2}],audio,2).length,0);assert.equal(compare([m],null,2).length,0);assert.equal(compare([m],audio,3).length,0);
assert.equal(compare([{...m,period:.1667}],{windows:[window(0,8,[cand(1/3),cand(2/3)])]},2)[0].state,'compatible');
const snap=JSON.stringify([m,audio]);compare([m],audio,2);assert.equal(JSON.stringify([m,audio]),snap);assert(x[0].notGroundTruth&&x[0].reviewOnly);
assert(html.includes("'combo-cadence','audio-cadence','combo-ocr-check','combo-overlap'"));assert(html.includes('BPMと譜面は変更なし'));assert(html.includes('AUTOのコンボ数は音声だけから換算しません'));assert(html.includes('v.audio===a'));
console.log('audio and combo cadence compare: matching, half/double, mismatch, changed, partial, coverage, low evidence and immutable input PASS');

