const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(n){const a=html.indexOf('function '+n+'('),b=html.indexOf('\nfunction ',a+1);assert(a>=0&&b>a);return html.slice(a,b);}
const {blockedProofEntries13871,nearGapKey13861}=new Function(['nearGapKey13861','blockedProofEntries13871'].map(fn).join('\n')+';return {blockedProofEntries13871,nearGapKey13861};')();
const file={},clock={},reference={},conversion={},r1={palette:'white',x:5,w:2},r2={palette:'pink',x:3,w:2},ctx={file,clock,reference,conversion,revision:1};
const mk=(r,t,extra={})=>({kind:'blocked-cap-clock',from:t,to:t,knownBlocked13869:{file,revision:1,conversion,record:r,start:t,end:t},...extra});
const a=mk(r1,3.45),b=mk(r2,4.22),num={kind:'combo-gap',numericGap13860:{start:2,end:2.01}},fb=mk(r1,3.5,{feedbackLink13806:true}),result={frames:40,out:[],occluded:[]},payload=i=>({issue:i,result}),s={...ctx,records:new Map([a,b,num,fb].map(i=>[nearGapKey13861(i),payload(i)]))};
assert.equal(blockedProofEntries13871(s,ctx,[r1,r2]).length,2);assert.deepEqual(blockedProofEntries13871(s,ctx,[r2]).map(x=>x[1].issue),[b]);assert.equal(blockedProofEntries13871(s,ctx,[]).length,0);
for(const k of ['file','clock','reference','conversion','revision'])assert.equal(blockedProofEntries13871(s,{...ctx,[k]:{}},[r1,r2]).length,0);
const bad={...s,records:new Map([[nearGapKey13861(a),{issue:a,result:null}],['fake',payload(b)]])};assert.equal(blockedProofEntries13871(bad,ctx,[r1,r2]).length,0);
assert.strictEqual(blockedProofEntries13871(s,ctx,[r1])[0][1].result,result);
console.log('Known-source raw proof only carried across unchanged exact file/frame/clock/record, no numeric/score or stale evidence PASS');
