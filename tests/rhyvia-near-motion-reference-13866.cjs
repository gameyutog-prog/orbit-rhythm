const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function nearMotionFit13866'),b=html.indexOf('// Separate visible segments separated by a measured bright obstruction.',a);assert(a>=0&&b>a);
const {nearMotionFit13866,nearMotionEvidence13866}=new Function(html.slice(a,b)+';return {nearMotionFit13866,nearMotionEvidence13866};')();
const vp=41/720,start=.4,make=(k,n=8,dt=1/60)=>Array.from({length:n},(_,i)=>({time:i*dt,y:vp+(start-vp)*Math.exp(k*i*dt)}));
for(const m of [.7,1.2,1.35]){const x=nearMotionEvidence13866(make(3.519*m,m===.7?15:8));assert.equal(x.status,'local-fit');assert(Math.abs(x.segments[0].referenceMultiplier-m)<1e-8);assert(x.notClock&&x.segments[0].notClock&&x.segments[0].referencePerspective);}
const split=Array.from({length:10},(_,i)=>({time:i*.025,y:vp+(start-vp)*Math.exp(i<=4?2*i*.025:2*4*.025+3.3*(i-4)*.025)}));const r=nearMotionEvidence13866(split);assert.equal(r.status,'separate-rates');assert.equal(r.segments.length,2);assert(Math.abs(r.segments[0].k-2)<.01);assert(Math.abs(r.segments[1].k-3.3)<.01);assert(r.segments[0].to<r.segments[1].from);
assert.equal(nearMotionEvidence13866(split.map(x=>({...x,y:.5}))).segments.length,0);assert.equal(nearMotionEvidence13866(split.slice(0,4)).segments.length,0);assert.equal(nearMotionEvidence13866(split.map((p,i)=>i===4?{...p,time:p.time+.2}:p)).segments.length,0);
assert(!Object.hasOwn(r,'clock'));assert(!Object.hasOwn(r,'arrival'));console.log('Reference optical rate, distinct observed intervals, no speed clock, insufficient/static/missing time guard PASS');
