const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const range=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error(a);return html.slice(i,j);};
const core=process.env.RHYVIA_TEST_CORE?html:[range('function clockTarget266','\nfunction clockPlan266'),range('function comboROIRetryTarget13855','\n// This only suggests a region.')].join('\n');
const {comboROIRetryTarget13855,clockTarget266}=new Function(core+';return {comboROIRetryTarget13855,clockTarget266};')();
const clock={times:Array.from({length:420},(_,i)=>i/60),duration:7,median:1/60};
for(const i of [0,1,2,20,419]){const f=clockTarget266(clock,clock.times[i]),r=comboROIRetryTarget13855(clock,f);assert(r);assert.notEqual(r.index,f.index);assert.equal(r.time,clock.times[r.index]);assert(Math.abs(r.seek-f.seek)>.005);}
assert.equal(comboROIRetryTarget13855(null,null),null);assert.equal(comboROIRetryTarget13855({times:[0],duration:1,median:1},{index:0,seek:.5}),null);
console.log('ROI retry uses a different real PTS and never substitutes it for the target PASS');
