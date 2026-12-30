const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const defaultPath=path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||defaultPath,'utf8');
const a=html.indexOf('function comboPhaseVectors13798('),b=html.indexOf('\n// Visual evidence is shown',a);
assert(a>=0&&b>a);const {comboPhaseVectors13798,comboOverlapPhase13798}=new Function(html.slice(a,b)+'\nreturn {comboPhaseVectors13798,comboOverlapPhase13798};')();
const mk=(windows,patterns=[[true,false],[false,true],[true,true]])=>({windows:windows.map(([from,to,observed,inside=[true,true]])=>({from,to,observed,inside})),possible:[{},{}],patterns});
const contradiction=mk([[1,1.81,4],[3.0625,3.8725,4]],[[true,false]]);
assert.equal(comboOverlapPhase13798(contradiction,.25,0).patterns.length,0);
assert.equal(comboOverlapPhase13798(contradiction,.25,.04).patterns.length,1);
const capped=comboOverlapPhase13798(contradiction,.25,0,0);assert.equal(capped.patterns.length,1);assert.equal(capped.withheld,1);
for(const [step,tolerance,limit] of [[0,.025,10],[.25,-1,10],[.25,.1,10],[.25,.025,-1],[.25,.025,NaN]])assert.equal(comboOverlapPhase13798(contradiction,step,tolerance,limit),null);
for(const bad of [{...contradiction,patterns:[[1,false]]},{...contradiction,windows:[{from:1,to:.9,observed:1,inside:[true,true]},contradiction.windows[1]]},{...contradiction,windows:[{from:1,to:2,observed:1.1,inside:[true,true]},contradiction.windows[1]]}])assert.equal(comboOverlapPhase13798(bad,.25),null);
const fixed=mk([[1,1.9,3,[true,false]],[1.9,3,8,[true,true]],[3,4.1,4,[false,true]]]);const snapshot=JSON.stringify(fixed);const rr=comboOverlapPhase13798(fixed,.25,.025);assert.deepEqual(rr.patterns,[[true,true]]);assert(rr.reviewOnly&&rr.notGroundTruth);assert.equal(JSON.stringify(fixed),snapshot);
let seed=987219;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;}
let total=0;for(let k=0;k<2000;k++){const n=2+Math.floor(rng()*3),step=.075+rng()*.85,tol=Math.min(.04,step*.25),ph=Array.from({length:n},()=>rng()*step),pattern=ph.map(()=>rng()>.35),W=2+Math.floor(rng()*7),windows=[];let t=1+rng()*3;for(let j=0;j<W;j++){const from=t,to=t+.1+rng()*1.9,inside=ph.map(()=>rng()>.25);let observed=0;for(let i=0;i<n;i++)if(inside[i]&&pattern[i]){for(let m=Math.floor((from-ph[i])/step)-2;m<=Math.ceil((to-ph[i])/step)+2;m++){const e=m*step+ph[i]+(rng()-.5)*tol;observed+=+(e>from&&e<=to);}}windows.push({from,to,inside,observed});t=to+.2+rng();}const model={possible:ph.map(()=>({})),windows,patterns:[pattern]};const actual=comboOverlapPhase13798(model,step,tol);assert.equal(actual.patterns.length,1,'false rejection '+JSON.stringify(model));total++;}
assert(html.includes('phaseBudget=60000'));assert(html.includes('同じ周期位相を仮定した追加照合'));
console.log('actual phase solver: '+total+' deterministic jitter cases, exact contradiction, tolerance, cap, bad input, no mutation, UI gate PASS');
