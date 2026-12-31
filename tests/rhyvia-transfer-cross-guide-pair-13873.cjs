const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(n){const a=html.indexOf('function '+n+'('),b=html.indexOf('\nfunction ',a+1);assert(a>=0&&b>a);return html.slice(a,b);}
const {crossGuidePairPlan13873,guideFingerprint316,crossGuideUndoable13873}=new Function(['guideFingerprint316','crossCapEdge13777','crossCapPair13777','crossGuidePairPlan13873','crossGuideUndoable13873'].map(fn).join('\n')+';return {crossGuidePairPlan13873,guideFingerprint316,crossGuideUndoable13873};')();
const no={frames:9,cap:0,noCap:9},cap={frames:9,cap:9,noCap:0},maybe={frames:8,cap:1,noCap:4};
const q=(time,x,d,ends,hue=2)=>{const a={time,x,w:2,d,dx:0,type:'unknown',selected:false,reviewed:false,guideSweep316:true,hue317:hue};a.guideDepth13770={signature:guideFingerprint316(a),status:'depth-aligned'};a.guideEvidence316={signature:guideFingerprint316(a),clock13782:'supplied',result:{ends}};return a;};
const a=q(1,8,2.4,[no,no]),b=q(3.46,4,2.54,[maybe,no]),m={a,b,from:3.4,to:3.46,support:3,kind:'green',selected:false};
assert(crossGuidePairPlan13873(m,[m]).noConnection);
assert.equal(crossGuidePairPlan13873({...m,support:2},[m]),null);assert.equal(crossGuidePairPlan13873({...m,selected:true},[m]),null);assert.equal(crossGuidePairPlan13873(m,[m,{...m,b:q(3.5,1,2,[no,no])}]),null);
for(const [mod,why] of [[{guideOnly316:true},'already guide'],[{selected:true},'selected'],[{reviewed:true},'reviewed'],[{hue317:1},'color'],[{guideDepth13770:null},'depth absent'],[{visual224:{ambiguous:true}},'ambiguous'],[{guideEvidence316:{...a.guideEvidence316,result:{ends:[cap,no]}}},'outer cap'],[{guideEvidence316:{...a.guideEvidence316,result:{ends:[no,cap]}}},'inner cap']])assert.equal(crossGuidePairPlan13873({...m,a:{...a,...mod}},[{...m,a:{...a,...mod}}]),null,why);
// Same object in both m and pairs: confirm each proof guard by modifying evidence in place.
for(const [key,val] of [['selected',true],['reviewed',true],['hue317',1],['guideDepth13770',null],['guideEvidence316',{...a.guideEvidence316,result:{ends:[cap,no]}}],['guideEvidence316',{...a.guideEvidence316,result:{ends:[no,cap]}}]]){const old=a[key];a[key]=val;assert.equal(crossGuidePairPlan13873(m,[m]),null);a[key]=old;}
a.guideOnly316=true;b.guideOnly316=true;const list=[a,b],u={rows:list,targets:list,after:list.map(JSON.stringify)};assert(crossGuideUndoable13873(u,list));b.selected=true;assert(!crossGuideUndoable13873(u,list));
console.log('Unique guide pair role requires both independent non-cap external edges, depth alignment, no inner cap; no hidden connection and guarded undo PASS');
