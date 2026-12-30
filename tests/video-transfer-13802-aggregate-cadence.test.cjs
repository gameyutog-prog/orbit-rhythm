const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function cadenceConflict13780('),b=html.indexOf('\n// 13781:',a);assert(a>=0&&b>a);
const {cadenceConflict13780:local,cadenceAggregateConflict13802:aggregate}=new Function(html.slice(a,b)+';return {cadenceConflict13780,cadenceAggregateConflict13802};')();
const q={time:1,d:7.81,type:'hold'},same={q,from:1.242,to:4.242,period:.250,sectioned13801:true,disagrees:false},different={q,from:4.408,to:8.242,period:1/6,sectioned13801:true,disagrees:true},cad=[same,different];
assert.equal(local(cad,1,8.81),null);assert.equal(aggregate(cad,1,8.81),different);assert.equal(aggregate(cad,0.99,8.82),different);
assert.equal(aggregate(cad,1.3,5.0),null);assert.equal(aggregate(cad,1.242,4.242),null);assert.equal(aggregate(cad,4.242,4.408),null);assert.equal(aggregate(cad,8.3,9),null);
assert.equal(aggregate(cad,4.733,5.917),different);assert.equal(local(cad,4.733,5.917),different);
assert.equal(aggregate([same],1,8.81),null);assert.equal(aggregate([{...different,disagrees:false}],1,8.81),null);
assert.equal(aggregate([{...different,sectioned13801:false}],1,8.81)?.period,1/6); // historical steady guard
assert.equal(aggregate(cad,NaN,8.8),null);assert.equal(aggregate(cad,8.81,1),null);assert.equal(aggregate(null,1,8.81),null);
assert(html.includes('heldRange=groupedRange.out.filter(g=>cadenceAggregateConflict13802'));
assert(html.includes('独立した局所周期差があるため全区間の不足・過多断定は保留'));
assert(html.includes('groupedRange.out.filter(g=>!cadenceAggregateConflict13802'));
assert(html.includes('局所周期差で説明を保留'));
console.log('15 aggregate/local conflict safeguards PASS');
