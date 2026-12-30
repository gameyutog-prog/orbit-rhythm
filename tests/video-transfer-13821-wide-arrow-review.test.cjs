const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8'),range=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const {createBlindWideGold13817,blindWideCandidates13817,blindExactPlan13817,blindExactFinish13817,wideCapFrame13816,wideArrowFrame13821}=new Function(range('function wideCapFrame13816','\nfunction extraGuideTargets13812')+range('function guideShape316','\nfunction guideTargets316')+';return {createBlindWideGold13817,blindWideCandidates13817,blindExactPlan13817,blindExactFinish13817,wideCapFrame13816,wideArrowFrame13821};')();
const W=576,H=400,L=W*H*4,F=60,map={start:0,end:8,baseK:3.519,vp:41/720,judge:.709,clock:t=>t,inverse:t=>t},bg=new Uint8Array(L);
for(let i=0;i<L;i+=4){bg[i]=12;bg[i+1]=18;bg[i+2]=30;bg[i+3]=255;}
const X=(y,l)=>W/2+(l-6)*W*(-7.68015491/1036+.14421598*720/1036*y),Y=t=>41/720+(.709-41/720)*Math.exp(3.519*(t-6.572));
function paint(frame,x1,x2,y,r=255,g=245,b=70){if(y<0||y>=H)return;for(let x=Math.max(0,Math.ceil(x1));x<=Math.min(W-1,Math.floor(x2));x++){const i=(y*W+x)*4;frame[i]=r;frame[i+1]=g;frame[i+2]=b;}}
function picture(t,mode){const f=bg.slice(),y=Y(t),cw=X(y,12)-X(y,1),cx=(X(y,1)+X(y,12))/2,cy=y*H;
 if(mode!=='flash'&&y>=.15&&y<=.709){for(let j=Math.round(cy)-3;j<=Math.round(cy)+3;j++)paint(f,X(y,1),X(y,12),j);
 if(y>=.23&&y<=.65&&['flick','stripe'].includes(mode))for(let x=Math.ceil(cx-cw*.25);x<=Math.floor(cx+cw*.25);x++){const dy=mode==='flick'?cy-cw*(.36-.16*Math.abs((x-cx)/(cw*.25))):cy-cw*.28;for(let a=Math.round(dy-cw*.014);a<=Math.round(dy+cw*.014);a++)paint(f,x,x,a);}}
 if(t>=6.4&&t<6.5)for(let j=Math.ceil(.215*H);j<=Math.floor(.52*H);j++)paint(f,X(j/H,.5),X(j/H,11.5),j,243,213,65);return f;}
const q=()=>({time:6.575,x:1,w:11,d:0,dx:0,type:'goldFlick',dir:0,selected:true,reviewed:false,visual224:{headArrowEvidence256:[{confirmed:true,templateEvidence:{bestTime:6.483333},directionEvidence:{bestTime:6.483333}}]}});
function run(mode,existing){const tr=createBlindWideGold13817(W,H,bg,3.519);for(let i=360;i<=396;i++)tr.push(i/F,i/F,picture(i/F,mode));const tracks=tr.finish(),r=blindWideCandidates13817(tracks,existing,map),list=[...existing,...r.rows],plan=blindExactPlan13817(list,()=>map,8);for(const j of plan.jobs){const t=Math.round(j.time*F)/F,x=plan.targets[j.i];if(x.samples.some(s=>s.time===t))continue;const f=picture(t,mode),c=wideCapFrame13816(f,bg,W,H,x.virtual,t,3.519);if(c)x.samples.push({...c,time:t,scroll:t,arrow13821:wideArrowFrame13821(f,bg,W,H,x.virtual,t,map,c)});}return {r,list,tracks,stats:blindExactFinish13817(plan,'fixed')};}
const tap=run('tap',[q()]),flick=run('flick',[q()]),stripe=run('stripe',[q()]),neg=run('flash',[]);
assert.equal(tap.r.total,0);assert.equal(tap.r.matched,1);assert.equal(tap.stats.moving,1);assert.equal(tap.list[0].wideArrowReview13821.result.status,'prior-arrow-in-broad-light');assert.equal(tap.list[0].type,'goldFlick');assert.equal(tap.list[0].selected,true);
assert.equal(flick.r.total,0);assert.equal(flick.r.matched,1);assert.equal(flick.list[0].wideArrowReview13821.result.status,'independent-chevron');assert.notEqual(stripe.list[0].wideArrowReview13821?.result.status,'independent-chevron');assert.equal(neg.r.total,0);
const a=q(),b=q();assert.equal(blindWideCandidates13817(tap.tracks,[a,b],map).matched,0);assert.equal(a.wideBlindSupport13821,undefined);
const near=q();near.x=0;near.w=12;assert.equal(blindWideCandidates13817(tap.tracks,[near],map).matched,0);
const reviewed=q();reviewed.reviewed=true;assert.equal(blindWideCandidates13817(tap.tracks,[reviewed],map).matched,0);
const duplicate=q();const twice={...tap.tracks,out:[...tap.tracks.out,...tap.tracks.out]};assert.equal(blindWideCandidates13817(twice,[duplicate],map).matched,0);
const recover=run('tap',[]);assert.equal(recover.r.total,1);assert.equal(recover.list[0].selected,false);
assert(html.includes("x.arrowAudit13821?{arrow13821:wideArrowFrame13821"));console.log('cap vs flash: original tap, flick, stripe, no cap; unique support, ambiguous match, OFF review PASS');
