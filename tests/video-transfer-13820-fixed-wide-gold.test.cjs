const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8'),range=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const {createBlindWideGold13817,blindWideCandidates13817,blindExactPlan13817,blindExactFinish13817}=new Function(range('function wideCapFrame13816','\nfunction extraGuideTargets13812')+range('function guideShape316','\nfunction guideTargets316')+';return {createBlindWideGold13817,blindWideCandidates13817,blindExactPlan13817,blindExactFinish13817};')();
const W=576,H=400,L=W*H*4,F=60,S=t=>t,I=s=>s,map={start:0,end:8,baseK:3.519,vp:41/720,judge:.709,clock:S,inverse:I},bg=new Uint8Array(L);
for(let i=0;i<L;i+=4){bg[i]=12;bg[i+1]=18;bg[i+2]=30;bg[i+3]=255;}
const X=(y,l)=>W/2+(l-6)*W*(-7.68015491/1036+.14421598*720/1036*y),Y=(t,h)=>41/720+(.709-41/720)*Math.exp(3.519*(S(t)-S(h)));
function paint(frame,x1,x2,y,r,g,b){for(let x=Math.max(0,Math.ceil(x1));x<=Math.min(W-1,Math.floor(x2));x++){const i=(y*W+x)*4;frame[i]=r;frame[i+1]=g;frame[i+2]=b;}}
function run(real){const tr=createBlindWideGold13817(W,H,bg,3.519);for(let i=360;i<=396;i++){const t=i/F,frame=bg.slice(),y=Y(t,6.572);if(real&&y>=.15&&y<=.709)for(let j=Math.round(y*H)-3;j<=Math.round(y*H)+3;j++)paint(frame,X(y,1),X(y,12),j,255,245,70);
if(t>=6.4&&t<6.5)for(let j=Math.ceil(.215*H);j<=Math.floor(.52*H);j++)paint(frame,X(j/H,.5),X(j/H,11.5),j,243,213,65);
tr.push(t,S(t),frame);}return tr.finish();}
const n=run(false),p=run(true);assert.equal(n.out.length,0);assert(p.out.some(t=>t.x===1&&t.w===11&&Math.abs(I(t.arrival)-6.572)<.015));
const r=blindWideCandidates13817(p,[],map);assert.equal(r.total,1);assert.equal(r.rows[0].selected,false);assert.equal(blindWideCandidates13817(p,[{...r.rows[0],selected:true}],map).total,0);assert.equal(blindWideCandidates13817(p,[],{...map,observedRange:{start:6.5,end:8}}).total,0);
const row={...r.rows[0],time:Math.round(I(r.rows[0].time)*1000)/1000},plan=blindExactPlan13817([row],()=>map,8);assert.equal(plan.targets.length,1);assert.equal(plan.jobs.length,17);assert.equal(blindExactPlan13817([row],()=>null,8).total,0);console.log('orig synthetic wide moving gold vs broad flash, duplicate, map range, initial OFF PASS');

assert(html.includes('blind.push(t,t,frame)'));assert(html.includes('wideBlind13817=blindColorCandidates13823(blind.finish(),[...existing,...result.rows]'));assert(html.includes("widePulseAttach13816(blind,jobs,t=>clockTarget266(sourceClock266,t),'blind13817')"));console.log('fixed-speed detector and exact review wired');