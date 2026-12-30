const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8'),range=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error('source range '+a);return html.slice(i,j)};
const core=process.env.RHYVIA_TEST_CORE?html:[range('function wideCapFrame13816','\nfunction disjointBandLanes13825'),range('function guideShape316','\nfunction guideTargets316'),range('function toVirtualRow320','\nif(typeof module'),range('function clockTarget266','\nfunction clockPlan266'),range('function interiorSearchPlan13844','\nasync function interiorSearchUI13844'),range('function unknownGoldProposal13840','\nfunction unknownGoldName13840'),range('function unknownPinkProposal13828','\nfunction applyUnknownPink13828')].join('\n');
const {createBlindColorTracks13823,blindExactPlan13817,blindExactFinish13817,widePulseAttach13816,widePulseCollect13816,guideFingerprint316,interiorSearchPlan13844,interiorSearchUnchanged13844,interiorSearchFrames13844,interiorSearchCandidates13844,interiorSearchVerified13844,interiorSearchBatchUndoable13844,unknownGoldProposal13840,unknownPinkProposal13828}=new Function(core+'\nreturn {createBlindColorTracks13823,blindExactPlan13817,blindExactFinish13817,widePulseAttach13816,widePulseCollect13816,guideFingerprint316,interiorSearchPlan13844,interiorSearchUnchanged13844,interiorSearchFrames13844,interiorSearchCandidates13844,interiorSearchVerified13844,interiorSearchBatchUndoable13844,unknownGoldProposal13840,unknownPinkProposal13828};')();
const W=576,H=400,L=W*H*4,F=60,duration=7,k=3.519,vp=41/720,bg=new Uint8Array(L);
for(let i=0;i<L;i+=4){bg[i]=12;bg[i+1]=18;bg[i+2]=30;bg[i+3]=255;}
const X=(y,l)=>W/2+(l-6)*W*(-7.68015491/1036+.14421598*720/1036*y);
const S=t=>Math.min(t,1.4)+Math.max(0,Math.min(t,2.7)-1.4)*1.35+Math.max(0,Math.min(t,3.32)-2.7)*.70+Math.max(0,t-3.32)*1.20,I=s=>s<=1.4?s:s<=S(2.7)?1.4+(s-1.4)/1.35:s<=S(3.32)?2.7+(s-S(2.7))/.70:3.32+(s-S(3.32))/1.20;
const map={start:0,end:duration,baseK:k,vp,judge:.709,clock:S,inverse:I},clock={duration,median:1/F,times:Array.from({length:duration*F},(_,i)=>i/F)},hold={time:1,d:5,x:1,w:4,dx:2,type:'goldHold',selected:true},mapFor=()=>map;
const holdSignature=JSON.stringify(hold),issue=(from,to,q=hold)=>({q,interiorPulse13841:{record:{q,signature:guideFingerprint316(q),from,to,kind:'synthetic-numeric'}}});
function paint(f,l,r,y,c){if(y<0||y>=H)return;for(let x=Math.max(0,Math.ceil(l));x<=Math.min(W-1,Math.floor(r));x++){const i=(y*W+x)*4;f[i]=c[0];f[i+1]=c[1];f[i+2]=c[2];}}
function px(f,x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||x>=W||y<0||y>=H)return;const i=(y*W+x)*4;f[i]=c[0];f[i+1]=c[1];f[i+2]=c[2];}
function line(f,x,y,X,Y,w,c){const n=Math.ceil(Math.hypot(X-x,Y-y)*2);for(let i=0;i<=n;i++){const a=x+(X-x)*i/n,b=y+(Y-y)*i/n;for(let j=-w/2;j<=w/2;j+=.7)for(let k=-w/2;k<=w/2;k+=.7)if(j*j+k*k<=w*w/4)px(f,a+j,b+k,c);}}
function picture(t,notes,occluded=false){const f=bg.slice();for(const n of notes){const y=vp+(.709-vp)*Math.exp(k*(S(t)-S(n.t)));if(y<.15||y>.709)continue;
 const c=({pink:[247,105,201],green:[72,244,165],gold:[255,245,70]})[n.palette]||[245,248,255],cell=X(y,7)-X(y,6),h=n.ratio?Math.max(2,Math.round(cell*n.ratio)):6,cy=y*H,cw=cell*n.w,cx=(X(y,n.x)+X(y,n.x+n.w))/2;
 for(let row=Math.floor(cy-h/2);row<=Math.floor(cy+h/2);row++)paint(f,X(y,n.x),X(y,n.x+n.w),row,c);
 if(n.arrow&&y>=.23&&y<=.65){const w=Math.max(2,Math.round(cw*.028));line(f,cx-cw*.25,cy-cw*.25,cx,cy-cw*.42,w,c);line(f,cx,cy-cw*.42,cx+cw*.25,cy-cw*.25,w,c);}
 }
 if(occluded)for(let row=Math.round(.24*H);row<=Math.round(.60*H);row++)paint(f,X(row/H,0),X(row/H,12),row,[245,248,255]);return f;}
function search(from,to,list,notes,occluded=false){
 const i=issue(from,to,list[0]),p=interiorSearchPlan13844(i,list,mapFor,duration);assert(p);const targets=interiorSearchFrames13844(p,clock);assert(targets.length>=7&&targets.length<=120);
 const scan=createBlindColorTracks13823(W,H,bg,k);for(const f of targets)scan.push(f.time,S(f.time),picture(f.time,notes,occluded));
 const found=interiorSearchCandidates13844(p,scan.finish());
 const check=blindExactPlan13817(found,()=>map,duration),jobs=new Map();widePulseAttach13816(check,jobs,t=>({time:Math.round(t*F)/F}),'blind13817');
 for(const j of jobs.values())widePulseCollect13816(check,j,j.f.time,picture(j.f.time,notes,occluded),bg,W,H,'blind13817');blindExactFinish13817(check,'supplied');
 assert(interiorSearchUnchanged13844(p,list));return found.filter(interiorSearchVerified13844);
}
const notes=[{t:2.63,x:9,w:2},{t:4.5,x:9,w:2}],rows=[hold];
const a=search(2.6166667,2.6333333,rows,notes),b=search(4.4833333,4.5,rows,notes);
for(const [found,t] of [[a,2.63],[b,4.5]]){assert.equal(found.length,1);const q=found[0];assert.equal(q.type,'tap');assert.equal(q.x,9);assert.equal(q.w,2);assert.equal(q.selected,false);assert(Math.abs(q.time-t)<=.02);assert(q.wideBlindExact13817.result.support>=5);}
assert.equal(search(4.2333333,4.25,rows,notes).length,0);
assert.equal(search(2.6166667,2.6333333,rows,[]).length,0);
assert.equal(search(2.6166667,2.6333333,rows,notes,true).length,0);
assert.equal(search(2.6166667,2.6333333,rows,[{t:2.63,x:4,w:3}]).length,0);
assert.equal(search(2.6166667,2.6333333,[hold,{time:2.63,d:0,x:9,w:2,dx:0,type:'tap',selected:true}],notes).length,0);
const p=interiorSearchPlan13844(issue(2.6166667,2.6333333),rows,mapFor,duration);assert(p);assert(interiorSearchUnchanged13844(p,rows));hold.x++;assert(!interiorSearchUnchanged13844(p,rows));hold.x--;
assert(!interiorSearchUnchanged13844(p,[hold,{time:2.63,d:0,x:9,w:2}]));
assert.equal(interiorSearchPlan13844(issue(2.6166667,2.6333333),rows,()=>({...map,extrapolated:true}),duration),null);
assert.equal(interiorSearchPlan13844(issue(2.6166667,2.8333333),rows,mapFor,duration),null);
assert.equal(interiorSearchPlan13844(issue(2.6166667,2.6333333),[hold,{time:2.62,d:0,x:10,w:1}],q=>q===hold?map:{...map},duration),null);
assert.equal(interiorSearchFrames13844(p,{...clock,times:[2.61,2.62]}).length,0);
assert.equal(interiorSearchFrames13844(p,{...clock,times:Array.from({length:7*300},(_,i)=>i/300),median:1/300}).length,0);
const q=a[0],next=[hold,q],undo={list:next,added:[{q,signature:JSON.stringify(q)}]};assert(interiorSearchBatchUndoable13844(undo,next));q.selected=true;assert(!interiorSearchBatchUndoable13844(undo,next));q.selected=false;assert(interiorSearchBatchUndoable13844(undo,next));q.time+=.04;assert(!interiorSearchVerified13844(q));assert(!interiorSearchBatchUndoable13844(undo,next));assert.equal(JSON.stringify(hold),holdSignature);
console.log('targeted variable local scan: two independent moving short caps; no candidates on normal/empty/occluded/overlapping/already detected cases; clock, limits, stale and undo guards PASS');

const colors=[{t:2.63,x:9,w:2,ratio:.68,arrow:true,palette:'pink'},{t:3.60,x:9,w:2,ratio:.25,arrow:false,palette:'green'},{t:4.5,x:9,w:2,ratio:.25,arrow:true,palette:'gold'}];
const p2=search(2.6166667,2.6333333,rows,colors),p3=search(3.5833333,3.60,rows,colors),p4=search(4.4833333,4.5,rows,colors);
console.log('color results',p2.map(q=>[q.type,q.time,unknownPinkProposal13828(q)?.type]),p3.map(q=>[q.type,q.time]),p4.map(q=>[q.type,q.time,unknownGoldProposal13840(q)?.proposal?.type]));
assert.equal(p2.length,1);assert.equal(p3.length,1);assert.equal(p4.length,1);assert.equal(unknownPinkProposal13828(p2[0])?.type,'flick');assert.equal(p3[0].type,'trace');assert.equal(unknownGoldProposal13840(p4[0])?.proposal?.type,'goldTraceFlick');
assert([...p2,...p3,...p4].every(q=>q.selected===false&&interiorSearchVerified13844(q)));const noArrow=search(2.6166667,2.6333333,rows,[{...colors[0],arrow:false}]);assert.equal(noArrow.length,0);
p2[0].wideArrowReview13821.result.support=0;assert(!interiorSearchVerified13844(p2[0]));p4[0].wideArrowReview13821.result.support=0;assert(!interiorSearchVerified13844(p4[0]));p3[0].wideBlindExact13817.result.thickness13827.status='shape-uncertain';assert(!interiorSearchVerified13844(p3[0]));
console.log('colored target: pink flick, green TRACE, gold TRACE flick; positive independent shape proof only, no automatic adoption or arrowless pink PASS');
