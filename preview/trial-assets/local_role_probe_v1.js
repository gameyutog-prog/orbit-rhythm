// Local acoustic component probe, not instrument/singer recognition.
// Compares independent time-frequency windows around an already-measured
// attack: background-adjusted spectral lines, short broadband transients,
// and persistent low-frequency tonal energy. No pitch sequences are emitted.
'use strict';
function makeLocalRoleProbe(pcm,sr=22050){
 if(!(pcm instanceof Float32Array)||sr!==22050||pcm.length<11025||pcm.length>6615000||!pcm.every(Number.isFinite))throw Error('invalid mono audio');
 const N=4096,BINS=N/2+1,rev=new Uint16Array(N),cos=new Float64Array(N/2),sin=new Float64Array(N/2),re=new Float64Array(N),im=new Float64Array(N);
 for(let i=0;i<N;i++){let k=i,b=0;for(let j=0;j<12;j++){b=(b<<1)|(k&1);k>>=1;}rev[i]=b}
 for(let i=0;i<N/2;i++){cos[i]=Math.cos(-2*Math.PI*i/N);sin[i]=Math.sin(-2*Math.PI*i/N);}
 const hann=new Map(),EPS=1e-12;
 function spectrum(from,to){
  const n=Math.round((to-from)*sr),start=Math.round(from*sr);
  if(n<100||n>N||start<0||start+n>pcm.length)return null;
  let w=hann.get(n);if(!w){const arr=new Float64Array(n);let sum=0;for(let i=0;i<n;i++){arr[i]=.5-.5*Math.cos(2*Math.PI*i/(n-1));sum+=arr[i];}w={arr,sum};hann.set(n,w);}
  re.fill(0);im.fill(0);for(let i=0;i<n;i++)re[rev[i]]=pcm[start+i]*w.arr[i];
  for(let len=2;len<=N;len*=2){let half=len/2,step=N/len;for(let a=0;a<N;a+=len)for(let j=0;j<half;j++){const b=a+j,d=b+half,k=j*step,tr=cos[k]*re[d]-sin[k]*im[d],ti=cos[k]*im[d]+sin[k]*re[d];re[d]=re[b]-tr;im[d]=im[b]-ti;re[b]+=tr;im[b]+=ti;}}
  const out=new Float64Array(BINS),norm=4/(w.sum*w.sum);for(let i=0;i<BINS;i++)out[i]=(re[i]*re[i]+im[i]*im[i])*norm;
  return out;
 }
 const hz=k=>k*sr/N,bin=f=>Math.round(f*N/sr),lo=bin(40),hi=bin(10000);
 const q=(a,p)=>{const x=[...a].sort((a,b)=>a-b);return x[Math.floor((x.length-1)*p)]||0;};
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 function residual(pre,post,threshold=1.14){
  const out=new Float64Array(BINS);
  for(let k=lo;k<=hi;k++){const base=pre[k]*threshold;out[k]=Math.max(0,post[k]-base);}
  return out;
 }
 function bandSum(a,from,to){let s=0;for(let k=Math.max(lo,bin(from));k<=Math.min(hi,bin(to));k++)s+=a[k];return s;}
 const sum=a=>bandSum(a,40,10000);
 function lineEvidence(early,late,pre,post,from,to){
  // A new spectral line should stay in the same nearby frequency region
  // over the post-attack windows. Only a fraction is retained, never F0.
  let best=null,all=sum(early);
  for(let k=Math.max(lo+1,bin(from));k<=Math.min(hi-1,bin(to));k++){
   const v=early[k];if(v<early[k-1]||v<=early[k+1]||v<1e-6||post[k]<Math.max(1e-7,pre[k]*1.32))continue;
   // Half-width depends on the actual ~55ms Hann window, not FFT bin size.
   const left=Math.max(lo,k-6),right=Math.min(hi,k+6);
   let p=0,l=0,original=0,after=0;
   for(let j=left;j<=right;j++){p+=early[j];l+=late[j];original+=pre[j];after+=post[j];}
   if(p<1e-7)continue;
   const persistence=l/(p+EPS),lift=(after-original)/(original+EPS),share=p/(all+EPS);
   const localOuter=bandSum(early,hz(k-15),hz(k-8))+bandSum(early,hz(k+8),hz(k+15));
   const contrast=p/(localOuter+EPS),score=p*Math.min(2,persistence+.2)*Math.min(2,contrast/2);
   if(!best||score>best.score)best={share,persistence,lift:Math.min(1e4,lift),contrast:Math.min(1e4,contrast),peak:v,score,band:from<=70?'low':'mid'};
  }
  return best;
 }
 function probe(t){
  if(!Number.isFinite(t)||t<.11||t+.12>pcm.length/sr)return null;
  // Equal-length pre/post windows; avoid energy bias from differing Hann widths.
  const pre=spectrum(t-.089,t-.034),post=spectrum(t+.008,t+.063),late=spectrum(t+.047,t+.102);
  const preShort=spectrum(t-.060,t-.028),earlyA=spectrum(t-.016,t+.016),earlyB=spectrum(t-.004,t+.028),lateShort=spectrum(t+.050,t+.082);
  if(!pre||!post||!late||!preShort||!earlyA||!earlyB||!lateShort)return null;
  const r=residual(pre,post),rLate=residual(pre,late),aShort=residual(preShort,earlyA),bShort=residual(preShort,earlyB),rShort=bandSum(aShort,1500,10000)>bandSum(bShort,1500,10000)?aShort:bShort,rShortLate=residual(preShort,lateShort);
  const total=sum(r),totalShort=sum(rShort);
  if(totalShort<1e-6&&total<1e-6)return null;
  const lowLine=lineEvidence(r,rLate,pre,post,45,175),midLine=lineEvidence(r,rLate,pre,post,175,3500);
  const cuts=[45,175,420,1100,2500,5200,10000],areas=[];
  for(let j=0;j<cuts.length-1;j++)areas.push(bandSum(rShort,cuts[j],cuts[j+1]));
  let broad=0,entropy=0;for(const x of areas){const p=x/(totalShort+EPS);if(p>.035)broad++;if(p>0)entropy-=p*Math.log(p);}
  entropy/=Math.log(areas.length);
  const highEnergy=bandSum(rShort,1500,10000),high=highEnergy/(totalShort+EPS),decay=sum(rShortLate)/(totalShort+EPS),liftShort=totalShort/(sum(preShort)+EPS),highDecay=bandSum(rShortLate,1500,10000)/(highEnergy+EPS),highLift=highEnergy/(bandSum(preShort,1500,10000)+EPS);
  let squares=0,nBins=0;for(let k=bin(1500);k<=hi;k++){squares+=rShort[k]**2;nBins++;}const highEffective=highEnergy**2/(nBins*squares+EPS);
  const coarsePeak=areas.length?Math.max(...areas)/(totalShort+EPS):0;
  const strength=Math.max(totalShort,total);let shortLineShare=0,shortLineContrast=0;
  for(let k=Math.max(lo+1,bin(45));k<=bin(2000);k++){const v=rShort[k];if(v<rShort[k-1]||v<=rShort[k+1])continue;let inner=0,outer=0;for(let j=Math.max(lo,k-9);j<=Math.min(hi,k+9);j++)inner+=rShort[j];for(let j=Math.max(lo,k-20);j<=Math.min(hi,k+20);j++)if(Math.abs(j-k)>10)outer+=rShort[j];const share=inner/(totalShort+EPS),contrast=inner/(outer+EPS);if(share>shortLineShare){shortLineShare=share;shortLineContrast=Math.min(1e4,contrast);}}
  // A line stays across post windows; a broadband attack dissipates quickly.
  // These descriptors are not probabilities, and can disagree in mixed audio.
  return {lowLine,midLine,features:{total,totalShort,high,decay:Math.min(1000,decay),broad,entropy,coarsePeak,liftShort:Math.min(1e4,liftShort),strength,highDecay:Math.min(1000,highDecay),highLift:Math.min(1e4,highLift),highEffective,shortLineShare,shortLineContrast}};
 }
 return probe;
}
function classifyLocalRole(p){
 if(!p)return null;const a=p.lowLine,b=p.midLine,x=p.features;
 // Classification thresholds are provisional and verified against controlled
 // signals. Strong competing evidence yields mixed/unknown.
 const low=!!a&&a.share>=.35&&a.persistence>=.08&&a.lift>=.65&&a.contrast>=1.8&&(!b||a.share>=b.share*1.15);
 const harmonic=!!b&&b.share>=.30&&b.persistence>=.22&&b.lift>=.65&&b.contrast>=1.8&&(!a||b.share>=a.share*1.15);
 const transient=x.broad>=3&&x.high>=.25&&x.highDecay<=.35&&x.liftShort>=.035&&x.coarsePeak<=.88&&x.highEffective>=.12;
 const mixedTransient=x.high>=.09&&x.highDecay<=.30&&x.highLift>=.18&&x.highEffective>=.12;
 if((low||harmonic)&&mixedTransient)return {kind:'mixed',reason:'tonal-and-broadband',confidence:0,uncalibrated:true};
 if(transient&&x.shortLineShare>=.18&&x.shortLineContrast>=1.75)return {kind:'mixed',reason:'short-tonal-and-broadband',confidence:0,uncalibrated:true};
 const kinds=[low?'low':null,harmonic?'harmonic':null,transient?'percussive':null].filter(Boolean);
 if(!kinds.length)return {kind:'unknown',reason:'weak',confidence:0,uncalibrated:true};
 if(kinds.length>1)return {kind:'mixed',reason:'competing',confidence:0,uncalibrated:true};
 const kind=kinds[0],l=kind==='low'?a:b;
 const confidence=kind==='percussive'?Math.min(.99,.65+.08*Math.min(1,x.broad/5)+.13*Math.min(1,x.high/.6)+.10*(1-Math.min(1,x.decay))):Math.min(.99,.58+.19*Math.min(1,l.share/.6)+.10*Math.min(1,l.persistence/.6)+.1*Math.min(1,l.contrast/4));
 return {kind,reason:'local-evidence',confidence,uncalibrated:true};
}
if(typeof module!=='undefined')module.exports={makeLocalRoleProbe,classifyLocalRole};
function analyzeLocalRoles(pcm,heads,onProgress=()=>{}){
 if(!Array.isArray(heads)||heads.length>6000||heads.some((t,i)=>!Number.isFinite(t)||t<0||t>=pcm.length/22050||i&&t<=heads[i-1]))throw Error('局所成分の入力打点が不正');
 const probe=makeLocalRoleProbe(pcm),events=[],summary={harmonic:0,percussive:0,low:0,mixed:0,unknown:0};
 for(const [i,t] of heads.entries()){
  const p=probe(t);let result=classifyLocalRole(p),stableLow=false;
  if(result?.kind==='low'){
   const left=classifyLocalRole(probe(t-.008)),right=classifyLocalRole(probe(t+.008));
   stableLow=left?.kind==='low'&&right?.kind==='low'&&Math.min(result.confidence,left.confidence,right.confidence)>=.80;
   if(!stableLow)result={kind:'unknown',reason:'low-window-unstable',confidence:0,uncalibrated:true};
  }
  const kind=result?.kind??'unknown';summary[kind]++;
  if(result&&kind!=='unknown')events.push({t,kind,confidence:result.confidence,reason:result.reason,stableLow,lowShare:p.lowLine?.share??0,lowPersistence:Math.min(1000,p.lowLine?.persistence??0),lowContrast:Math.min(1000,p.lowLine?.contrast??0),midShare:p.midLine?.share??0,midPersistence:Math.min(1000,p.midLine?.persistence??0),highEffective:p.features.highEffective,highDecay:p.features.highDecay,shortLineShare:p.features.shortLineShare,uncalibrated:true});
  if(i%16===0)onProgress(i/Math.max(1,heads.length));
 }
 onProgress(1);return{schema:'orbit-local-role-v1',duration:pcm.length/22050,headCount:heads.length,events,summary,uncalibrated:true};
}
if(typeof module!=='undefined')module.exports.analyzeLocalRoles=analyzeLocalRoles;
else self.onmessage=e=>{try{const r=analyzeLocalRoles(e.data?.pcm,e.data?.heads,v=>self.postMessage({type:'progress',value:v}));self.postMessage({type:'done',...r})}catch(err){self.postMessage({type:'error',message:String(err.message||err)})}};
