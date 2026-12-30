const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function createRailOverlayPulse13795('),b=html.indexOf('\nfunction ',html.indexOf('function createRailFlash13771(',a)+10);assert(a>=0&&b>a);
const {overlay,flash}=new Function(html.slice(a,b)+';return {overlay:createRailOverlayPulse13795,flash:createRailFlash13771};')();
const base=[.17,.18,.16],wide=[.9,.91,.89],zero=[0,0,0];
const run=(rows,F=60,make=overlay)=>{const t=make();rows.forEach((r,i)=>t.push(i/F,[r,zero]));return t.finish();};
const repeat=(v,n)=>Array.from({length:n},()=>v);
let out=run([...repeat(base,6),...repeat(wide,6),...repeat(base,5)]);assert.equal(out.length,1);assert.equal(out[0].kind,'overlaid-pulse');assert.equal(out[0].frames,6);assert.equal(out[0].autoCorrection,false);
assert.equal(run([...repeat(base,6),wide,...repeat(base,6)]).length,0);
assert.equal(run([...repeat(base,6),...repeat(wide,30),...repeat(base,6)]).length,0);
assert.equal(run([...repeat(base,6),...repeat(wide,6),...repeat([.42,.43,.41],6)]).length,0);
assert.equal(run([...repeat(base,6),[.17,.18,.8],[.17,.8,.8],[.8,.8,.8],...repeat([.8,.8,.8],5),...repeat(base,6)]).length,0);
assert.equal(run([...repeat(base,6),...Array.from({length:10},(_,i)=>base.map(v=>v+i*.06)),...repeat(wide,6),...repeat(base,6)]).length,0);
assert.equal(run([...repeat(zero,6),...repeat(wide,6),...repeat(zero,6)]).length,0);
out=run([...repeat(zero,6),...repeat(wide,6),...repeat(zero,6)],60,flash);assert.equal(out.length,1);assert.equal(out[0].kind,undefined);
out=run([...repeat(base,6),...repeat(wide,6),...repeat(base,6)],60,flash);assert.equal(out.length,1);assert.equal(out[0].kind,'overlaid-pulse');
const p=overlay();for(let i=0;i<6;i++)p.push(i/60,[base,zero]);for(let i=0;i<4;i++)p.push(.3+i/60,[wide,zero]);for(let i=0;i<6;i++)p.push(.4+i/60,[base,zero]);assert.equal(p.finish().length,0);
const g=html.indexOf('function railFlashGuard13772('),z=html.indexOf('\nfunction ',g+10);assert(g>=0&&z>g);
const guard=new Function(html.slice(g,z)+';return railFlashGuard13772;')();
const row={time:1.93,d:.10,w:5,x:3,type:'goldHold',selected:true,visual224:{approximateHold:true,tailArrowEvidence253:[{confirmed:false,directionEvidence:{bestTime:.1}}]}};
const before=JSON.stringify(row);const r=guard([row],[],400,3.519,41/720,.709,[{from:.1,to:.18,color:'gold',peak:.9,frames:6,kind:'overlaid-pulse',autoCorrection:false}],{allowWithhold:true});assert.equal(r.checked,0);assert.equal(JSON.stringify(row),before);
console.log('15 overlaid-pulse, true moving band, gap and no auto-removal guards PASS');

{

const q0=html.indexOf('function createCrossColorFlash13811('),q1=html.indexOf('\nfunction createRailFlash13771(',q0);const {createCrossColorFlash13811,mergeRailCrossPulse13811}=new Function(html.slice(q0,q1)+';return {createCrossColorFlash13811,mergeRailCrossPulse13811};')();

const r=(p,n)=>Array.from({length:n},()=>p),B=[[.2,.19,.21],[.30,.29,.31]],F=[[.65,.66,.64],[.03,.02,.04]],Q=[[.2,.19,.21],[.30,.29,.31]],N=[[.2,.19,.21],[.03,.02,.04]];
function run(a){const f=createCrossColorFlash13811();a.forEach((p,i)=>f.push(i/60,p));return f.finish()}
let out=run([...r(B,6),...r(F,6),...r(Q,6)]);assert.equal(out.length,1);assert.equal(out[0].kind,'cross-color-pulse');assert.equal(out[0].autoCorrection,false);assert.equal(out[0].occludedColor,'green');
assert.equal(run([...r(B,6),F,...r(Q,6)]).length,0);assert.equal(run([...r(B,6),...r(F,24),...r(Q,6)]).length,0);assert.equal(run([...r(B,6),...r(F,6),...r(N,6)]).length,0);
assert.equal(run([...r(B,6),[[.65,.19,.21],[.03,.29,.31]],[[.65,.66,.21],[.03,.02,.31]],...r(F,6),...r(Q,6)]).length,0);
assert.equal(run([...r(B,6),...r([[.65,.65,.65],B[1]],6),...r(Q,6)]).length,0);
assert.equal(run([...r(B,6),...r([[.2,.2,.2],F[1]],6),...r(Q,6)]).length,0);
const t=createCrossColorFlash13811();r(B,6).forEach((p,i)=>t.push(i/60,p));r(F,6).forEach((p,i)=>t.push(.3+i/60,p));r(Q,6).forEach((p,i)=>t.push(.4+i/60,p));assert.equal(t.finish().length,0);
console.log('cross-color restoration, sequential-depth, incomplete return, long event, one-sided change and gap guards PASS');

const flags=mergeRailCrossPulse13811([{from:.1,to:.2,color:'gold',kind:'overlaid-pulse'},{from:2,to:2.1,color:'gold'}],[{from:.11,to:.21,color:'gold',kind:'cross-color-pulse',autoCorrection:false}]);assert.equal(flags.length,2);assert.equal(flags[0].autoCorrection,false);const beforeCross=JSON.stringify(row);assert.equal(guard([row],[],400,3.519,41/720,.709,flags.filter(e=>e.kind==='cross-color-pulse'),{allowWithhold:true}).checked,0);assert.equal(JSON.stringify(row),beforeCross);console.log('integrated same-event dedupe and never mutate cross-color guard PASS');
}
