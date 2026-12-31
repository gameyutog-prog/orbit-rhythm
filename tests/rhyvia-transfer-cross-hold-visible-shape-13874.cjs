const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(n){const a=html.indexOf('function '+n+'('),b=html.indexOf('\nfunction ',a+1);assert(a>=0&&b>a);return html.slice(a,b);}
const {crossHoldCandidateReview13874,crossHoldShape13874,guideFingerprint316}=new Function(['guideShape316','guideFingerprint316','crossCapEdge13777','crossCapPair13777','crossHoldShape13874','crossHoldCandidateReview13874'].map(fn).join('\n')+';return {crossHoldCandidateReview13874,crossHoldShape13874,guideFingerprint316};')();
const cap={frames:9,cap:9,noCap:0},no={frames:5,cap:0,noCap:5},unknown={frames:8,cap:2,noCap:3};
const full={time:.99,d:5.014,x:0,w:2,dx:10,type:'unknown',selected:false,reviewed:false},pos=t=>10*(.5-.5*Math.cos(Math.PI*(t-1)/5));
const part=(time,d,ends)=>{const p={time,d,x:pos(time),w:2,dx:pos(time+d)-pos(time),type:'unknown',selected:false,reviewed:false,hue317:1,guideSweep316:true,ribbonPath:Array.from({length:21},(_,j)=>({u:j/20,x:pos(time+d*j/20),w:2}))};p.guideDepth13770={signature:guideFingerprint316(p),status:'depth-aligned'};p.guideEvidence316={signature:guideFingerprint316(p),clock13782:'supplied',result:{ends}};return p;};
const a=part(1,2.396,[cap,no]),b=part(3.629,2.367,[unknown,cap]),m={a,b,from:3.396,to:3.629,kind:'gold',support:3,selected:false},list=[full,a,b];
const r=crossHoldCandidateReview13874(m,[m],list);assert(r.match&&r.q===full&&r.noConnection&&r.shape.parts.every(x=>x.points===11));
assert.equal(crossHoldCandidateReview13874(m,[m],list.slice(1)),null);assert.equal(crossHoldCandidateReview13874(m,[m],[...list,{...full}]),null);assert.equal(crossHoldCandidateReview13874(m,[m],[{...full,time:.8},a,b]),null);assert.equal(crossHoldCandidateReview13874(m,[m],[{...full,selected:true},a,b]),null);
const wrong={...full,dx:6};assert(!crossHoldCandidateReview13874(m,[m],[wrong,a,b]).match);
assert.equal(crossHoldShape13874(full,a,{...b,time:3.20}),null);
const old=b.guideEvidence316;b.guideEvidence316={...old,result:{ends:[cap,cap]}};assert.equal(crossHoldCandidateReview13874(m,[m],list),null);b.guideEvidence316=old;
assert.equal(crossHoldCandidateReview13874({...m,support:2},[m],list),null);
console.log('Compare existing whole candidate only over visible fragment support; cap and path conflict rejected; no connection or creation PASS');
