const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function feedbackMatch13800('),b=html.indexOf('\nfunction feedbackLive13800',a);assert(a>=0&&b>a);
const {feedbackMatch13800}=new Function(html.slice(a,b)+';return {feedbackMatch13800};')();
const r={signal:'combo-overlap',key:'combo-overlap:1250:5583:1,2,4.78',from:1.25,to:5.583333};
const e=(key,kind,from,to)=>({key,issue:{kind,from,to}});
let good=e(r.key,r.signal,1.25,5.58333),near=e('near',r.signal,1.3,5.6),wrong=e(r.key,'ribbon',1.25,5.58333),far=e('far',r.signal,20,22);
assert.equal(feedbackMatch13800([good,near,wrong,far],r).exact,good);
assert.deepEqual(feedbackMatch13800([good,near,wrong,far],r).nearby,[good,near]);
assert.equal(feedbackMatch13800([good,{...good}],r).exact,null);
assert.equal(feedbackMatch13800([near,wrong],r).exact,null);
assert.equal(feedbackMatch13800([e(r.key,r.signal,1.252,5.58333)],r).exact,null);
assert.deepEqual(feedbackMatch13800([],r),{exact:null,nearby:[]});
assert.deepEqual(feedbackMatch13800([good],{...r,from:NaN}),{exact:null,nearby:[]});
assert(html.includes('o.issue.historicalOnly13800'));assert(html.includes('i.historicalOnly13800||'));assert(html.includes("comboRepairAdd13767').disabled=true"));assert(html.includes('override&&!active.includes(override)'));assert(html.includes('o.issue===i&&!i.historicalOnly13800'));assert(html.includes('entry.rowTime===entry.issue.q.time'));
console.log('7 feedback exact/nearby guards and historical UI gating PASS');

