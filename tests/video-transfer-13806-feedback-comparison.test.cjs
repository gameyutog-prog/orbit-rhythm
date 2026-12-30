const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function feedbackMatch13800('),b=html.indexOf('\nfunction feedbackSnapshot13806',a);assert(a>=0&&b>a);
const {feedbackComparison13806:compare,feedbackStatusText13806:status}=new Function(html.slice(a,b)+';return {feedbackComparison13806,feedbackStatusText13806};')();
const record={key:'combo-gap:1000:1100',signal:'combo-gap',from:1,to:1.1,description:'過去の不足警告',note:'元映像を確認'};
const same={key:record.key,issue:{kind:record.signal,from:record.from,to:record.to,label:record.description}},changed={...same,issue:{...same.issue,label:'最新の周期差警告'}},near={key:'combo-gap:1010:1100',issue:{kind:record.signal,from:1.01,to:1.1,label:'別の警告'}};
let r=compare([same],record);assert.equal(r.state,'same');assert.equal(r.exact,same);assert.equal(r.previous,r.current);
r=compare([changed],record);assert.equal(r.state,'changed');assert.equal(r.previous,'過去の不足警告');assert.equal(r.current,'最新の周期差警告');assert.equal(record.description,'過去の不足警告');
assert.equal(compare([near],record).state,'nearby');assert.equal(compare([same,changed],record).state,'nearby');assert.equal(compare([],record).state,'not-found');
assert.equal(compare([changed],record,false).state,'pending');assert.equal(compare([],record,false).state,'pending');
assert(status('not-found').includes('解決は未確定'));assert(status('changed').includes('診断表示が変化'));
const long='X'.repeat(501);assert.equal(compare([{...same,issue:{...same.issue,label:long}}],{...record,description:long.slice(0,500)}).state,'same');
assert(html.includes('!feedbackLinkCurrent13806(o.issue)'));assert(html.includes('feedbackLinkCurrent13806(i)&&!busy'));assert(html.includes('保存した当時の診断'));assert(html.includes('開いた時の最新診断'));assert(html.includes('この報告を最新検査で開き直す'));assert(html.includes('snapshot.ready13806=!failed13806'));
console.log('feedback comparison: unchanged, changed, missing, ambiguous, pending, truncation and stale action guard PASS');

