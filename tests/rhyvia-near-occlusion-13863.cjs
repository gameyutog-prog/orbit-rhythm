const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function trackVisibleCaps13784'),b=html.indexOf('function numericGapSignature13860',a);assert(a>=0&&b>a);
const {trackVisibleCaps13784,trackOccludedNear13863,scoreGapNearAudit13859}=new Function(html.slice(a,b)+';return {trackVisibleCaps13784,trackOccludedNear13863,scoreGapNearAudit13859};')();
const ys=[.40125,.41625,.43125,.45625,.48125,null,null,null,.62125,.66125,null,null],base=3.2833333333333;
const cap=y=>({kind:'white',lane:5,w:2,y}),region={kind:'gold',lane:4,w:4,lo:.43,hi:.6475},frames=ys.map((y,i)=>({time:base+i/60,caps:y===null?[]:[cap(y)],cover:i>=5&&i<=7?[{...region}]:[]}));
const plan={start:3.45,end:3.45,jobs:frames.map(f=>({time:f.time}))},cl=f=>JSON.parse(JSON.stringify(f)),find=f=>trackOccludedNear13863(f,plan,trackVisibleCaps13784(f));
let r=scoreGapNearAudit13859(plan,frames);assert.equal(r.out.length,0);assert.equal(r.occluded.length,1);assert.equal(r.occluded[0].first.frames,5);assert.equal(r.occluded[0].second.frames,2);assert.equal(r.occluded[0].coverFrames,3);assert(r.occluded[0].noConnection&&r.occluded[0].arrivalUnknown);assert(!r.autoCorrection);
function reject(fn){const f=cl(frames);fn(f);assert.equal(find(f).length,0);}
reject(f=>f[6].cover=[]);reject(f=>f[6].cover[0].lane=6);reject(f=>f[6].cover[0].lo=.53);reject(f=>f[6].cover[0].kind='white');reject(f=>f[6].cover[0].hi=.60);reject(f=>f[6].cover.push({...region}));reject(f=>f[6].caps.push({kind:'white',lane:4,w:3,y:.55}));reject(f=>f[6].caps.push(cap(.55)));reject(f=>f[8].caps.push(cap(.62)));reject(f=>f[4].cover.push({...region}));reject(f=>f[8].cover.push({...region}));reject(f=>f[9].caps=[]);reject(f=>f[9].caps[0].y=.62);reject(f=>{f[10].caps.push(cap(.67),cap(.68));});reject(f=>{f[1].caps=[];f[2].caps=[]});reject(f=>{f[8].caps[0].lane=6;f[9].caps[0].lane=6});reject(f=>{for(const v of f){v.caps=[];v.cover=[region]}});
const clear=cl(frames);for(let i=5;i<=7;i++){clear[i].cover=[];clear[i].caps=[cap([.51625,.54625,.58125][i-5])];}r=scoreGapNearAudit13859(plan,clear);assert.equal(r.out.length,1);assert.equal(r.occluded.length,0);
const wrong=cl(frames);wrong[6].time+=.005;assert.equal(scoreGapNearAudit13859(plan,wrong),null);
console.log('Distinct visible segments only; actual cover required, competitors/false flash/long missing/stale observations fail closed PASS');
