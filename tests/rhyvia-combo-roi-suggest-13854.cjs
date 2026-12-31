const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const range=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error(a);return html.slice(i,j);};
const core=process.env.RHYVIA_TEST_CORE?html:[range('function clockTarget266','\nfunction clockPlan266'),range('function comboROISupport13854','\n// This only suggests a region.')].join('\n');
const {comboROISupport13854,comboROISeeds13854,comboROICandidates13854,comboROIChoose13854,comboROIFramePlan13854}=new Function(core+';return {comboROISupport13854,comboROISeeds13854,comboROICandidates13854,comboROIChoose13854,comboROIFramePlan13854};')();
const reads=[];for(let w=0;w<2;w++)for(let i=0;i<6;i++)reads.push({time:w*3+i*.08,window:w,value:40+w*20+Math.floor(i/2),confidence:.95});
assert(comboROISupport13854(reads));assert.equal(comboROISupport13854(reads.map(r=>({...r,value:r.value*1000}))),null);assert.equal(comboROISupport13854(reads.map(r=>({...r,value:42}))),null);assert.equal(comboROISupport13854(reads.filter(r=>r.window===0)),null);assert.equal(comboROISupport13854(reads.map(r=>({...r,confidence:.80}))),null);assert.equal(comboROISupport13854(reads.map(r=>({...r,time:1}))),null);
const W=576,H=400,pixels=new Uint8ClampedArray(W*H*4);function rect(x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){const p=(j*W+i)*4;pixels[p]=pixels[p+1]=pixels[p+2]=255;pixels[p+3]=255;}}
for(const x of [80,280,470])for(let i=0;i<3;i++)rect(x+i*17,132,12,24);for(let i=0;i<3;i++)rect(80+i*17,30,12,24);
const seeds=comboROISeeds13854(pixels,W,H);assert(seeds.length>=3);assert(seeds.every(a=>a.roi[1]>=.20));const c=comboROICandidates13854([{time:1,boxes:seeds},{time:2,boxes:seeds}]);assert(c.some(v=>v.support===2));for(const x of [80,280,470])assert(c.some(r=>r.roi[0]<=x/W&&(r.roi[0]+r.roi[2])>x/W));assert(c.length<=28);
const r1={roi:[.1,.32,.15,.09],readings:reads},r2={roi:[.75,.32,.15,.09],readings:reads},r3={roi:[.105,.315,.14,.10],readings:reads};
assert.equal(comboROIChoose13854([r1,r3]).total,1);assert.equal(comboROIChoose13854([r1,r2,r3]).total,2);assert(comboROIChoose13854([r1,r2,r3]).ambiguous);assert.equal(comboROIChoose13854([]).total,0);
const clock={times:Array.from({length:420},(_,i)=>i/60),duration:7,median:1/60},j=comboROIFramePlan13854(clock,0,7);assert(j.length<=80);assert.equal(new Set(j.map(x=>x.f.index)).size,j.length);assert.equal(comboROIFramePlan13854(clock,0,2).length,0);assert(j.every(x=>x.f.time===clock.times[x.f.index]));
console.log('automatic ROI advisory sequence/score top exclusion/position merge/multiplicity/exact PTS controls PASS');
