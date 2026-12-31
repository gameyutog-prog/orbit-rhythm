const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(n){const a=html.indexOf('function '+n+'('),b=html.indexOf('\nfunction ',a+1);assert(a>=0&&b>a);return html.slice(a,b);}
const {blindColorCandidates13823,blockedCapRecords13869,nearGapKey13861,nearGapSourceSame13861}=new Function(['guideShape316','blindWideCandidates13817','distinctCapOnRibbon13831','blindColorCandidates13823','blockedCapRecords13869','nearGapKey13861','nearGapSourceSame13861'].map(fn).join('\n')+';return {blindColorCandidates13823,blockedCapRecords13869,nearGapKey13861,nearGapSourceSame13861};')();
const S=t=>t<2?t:2+(t-2)*1.5,I=s=>s<2?s:2+(s-2)/1.5,map={start:0,end:8,clock:S,inverse:I};
const tracks={out:[{actual:3.45,arrival:S(3.45),from:3.1,to:3.43,frames:22,p90Ms:2,x:5,w:2,palette:'white'},{actual:4.22,arrival:S(4.22),from:3.96,to:4.20,frames:15,p90Ms:3,x:3,w:2,palette:'pink'}],limited:false,limitedPalettes:[],limitedNarrow13835:[]};
const list=[{time:1,d:5,x:0,w:12,dx:0,type:'unknown',selected:false}],v=list.map(q=>({...q,time:S(q.time),d:S(q.time+q.d)-S(q.time)}));
const res=blindColorCandidates13823(tracks,v,map);assert.equal(res.rows.length,0);assert.equal(res.blockedCaps13869.length,2);assert(res.blockedCaps13869.every(r=>r.automaticCorrection===false));
const c={kind:'本人設定',map,meta:res},r=blockedCapRecords13869(c,list);assert.equal(r.length,2);assert.equal(blockedCapRecords13869({...c,kind:'自動推定'},list).length,0);assert.equal(blockedCapRecords13869(c,[]).length,0);assert.equal(blockedCapRecords13869(c,[...list,{time:3.45,d:0,x:5,w:2,selected:false}]).length,1);
for(const mod of [{actual:NaN},{arrival:4},{frames:7},{frames:NaN},{p90Ms:15},{p90Ms:-1},{x:11},{palette:'green'},{to:3.7}])assert.equal(blockedCapRecords13869({...c,meta:{blockedCaps13869:[{...r[0],...mod}]}},list).length,0);
assert.equal(blindColorCandidates13823({...tracks,limitedPalettes:['white']},v,map).blockedCaps13869.length,0);
const f={},i={kind:'blocked-cap-clock',knownBlocked13869:{file:f,revision:1,conversion:c,record:r[0],start:3.45,end:3.45}};
assert(nearGapKey13861(i));assert(nearGapSourceSame13861(i,{...i,knownBlocked13869:{...i.knownBlocked13869}}));assert(!nearGapSourceSame13861(i,{...i,knownBlocked13869:{...i.knownBlocked13869,conversion:{...c}}}));assert(!nearGapSourceSame13861(i,{...i,knownBlocked13869:{...i.knownBlocked13869,record:{...r[0]}}}));assert(!nearGapSourceSame13861(i,{...i,knownBlocked13869:{...i.knownBlocked13869,revision:2}}));
console.log('Known-clock independently fitted caps held read-only: record validation, no duplicate, unknown map, stale reference, no candidate mutation PASS');
