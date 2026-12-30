const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8'),range=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const {createBlindColorTracks13823,blindColorCandidates13823,blindExactPlan13817,blindExactFinish13817,widePulseCollect13816,widePulseAttach13816}=new Function(range('function wideCapFrame13816','\nfunction disjointBandLanes13825')+'\n'+range('function guideShape316','\nfunction guideTargets316')+'\n'+range('function crossColorRow13786','\nfunction crossColorConsensus13786')+'\n'+range('function toVirtualRow320','\nif(typeof module')+';return {createBlindColorTracks13823,blindColorCandidates13823,blindExactPlan13817,blindExactFinish13817,widePulseCollect13816,widePulseAttach13816};')();
const W=576,H=400,L=W*H*4,F=60,k=3.519,duration=8,bg=new Uint8Array(L),map={start:0,end:duration,baseK:k,vp:41/720,judge:.709,clock:t=>t,inverse:t=>t};
for(let i=0;i<L;i+=4){bg[i]=12;bg[i+1]=18;bg[i+2]=30;bg[i+3]=255;}const X=(y,l)=>W/2+(l-6)*W*(-7.68015491/1036+.14421598*720/1036*y),Y=(t,h)=>41/720+(.709-41/720)*Math.exp(k*(t-h));
const notes=[[1.1,0,1,'white'],[2.1,11,1,'green'],[3.1,4,2,'white'],[4.1,7,3,'green'],[5.25,3,1,'white'],[5.25,5,1,'green']],colors={white:[245,248,255],green:[95,255,165]};
function paint(f,l,r,y,c){if(y<0||y>=H)return;for(let x=Math.max(0,Math.ceil(l));x<=Math.min(W-1,Math.floor(r));x++){const i=(y*W+x)*4;f[i]=c[0];f[i+1]=c[1];f[i+2]=c[2];}}
function picture(t){const f=bg.slice();
 for(const [at,x,w,c] of notes){const y=Y(t,at);if(y>=.15&&y<=.709)for(let a=Math.round(y*H)-2;a<=Math.round(y*H)+2;a++)paint(f,X(y,x),X(y,x+w),a,colors[c]);}
 // One constant-depth bright sprite and a moving sub-half-lane strip are NOT note evidence.
 if(t>=5.8&&t<=6.7)for(let y=Math.round(.41*H)-2;y<=Math.round(.41*H)+2;y++)paint(f,X(.41,8),X(.41,9),y,colors.white);
 const y=Y(t,7.2);if(y>=.15&&y<=.709)for(let a=Math.round(y*H)-2;a<=Math.round(y*H)+2;a++)paint(f,X(y,1.25),X(y,1.60),a,colors.green);
 return f;}
const tr=createBlindColorTracks13823(W,H,bg,k);for(let i=0;i<duration*F;i++)tr.push(i/F,i/F,picture(i/F));const tracks=tr.finish();
assert.equal(tracks.out.length,notes.length);for(const [time,x,w,palette] of notes){const n=tracks.out.find(q=>q.x===x&&q.w===w&&q.palette===palette&&Math.abs(q.arrival-time)<.012);assert(n,JSON.stringify([time,x,w,palette]));}
const result=blindColorCandidates13823(tracks,[],map);assert.equal(result.rows.length,notes.length);assert(result.rows.every(q=>q.selected===false));
const p=blindExactPlan13817(result.rows,()=>map,duration),jobs=new Map();widePulseAttach13816(p,jobs,t=>({time:Math.round(t*F)/F}),'blind13817');for(const j of jobs.values())widePulseCollect13816(p,j,j.f.time,picture(j.f.time),bg,W,H,'blind13817');const stats=blindExactFinish13817(p,'fixed');assert.equal(stats.moving,notes.length);for(const q of result.rows){assert.equal(q.wideBlindExact13817.result.status,'moving-cap-observed');if(q.w===1){assert(q.wideBlindExact13817.result.support>=5);assert(q.wideBlindExact13817.result.frames>=7);}}
console.log('narrow white and green separate queues, four recovered 1-lane candidates and two legacy wide controls; no static/sublane false positive PASS');
