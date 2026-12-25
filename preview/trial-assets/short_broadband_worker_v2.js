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
// Independent short-window acoustic component evidence for crowded attacks.
// Analysis stops at the next measured attack; no audio or pitch sequence output.
'use strict';
function makeShortProbe(pcm,sr=22050){
 if(!(pcm instanceof Float32Array)||sr!==22050||!pcm.every(Number.isFinite))throw Error('invalid audio');
 const N=2048,B=N/2+1,rev=new Uint16Array(N),cos=new Float64Array(N/2),sin=new Float64Array(N/2),re=new Float64Array(N),im=new Float64Array(N),windows=new Map(),EPS=1e-12;
 for(let i=0;i<N;i++){let k=i,r=0;for(let j=0;j<11;j++){r=(r<<1)|(k&1);k>>=1;}rev[i]=r}
 for(let i=0;i<N/2;i++){cos[i]=Math.cos(-2*Math.PI*i/N);sin[i]=Math.sin(-2*Math.PI*i/N);}
 function fft(from,len){
  const n=Math.round(len*sr),at=Math.round(from*sr);if(n<200||n>N||at<0||at+n>pcm.length)return null;
  let w=windows.get(n);if(!w){const x=new Float64Array(n);let s=0;for(let j=0;j<n;j++){x[j]=.5-.5*Math.cos(2*Math.PI*j/(n-1));s+=x[j];}w={x,s};windows.set(n,w)}
  re.fill(0);im.fill(0);for(let i=0;i<n;i++)re[rev[i]]=pcm[at+i]*w.x[i];
  for(let size=2;size<=N;size*=2){const half=size>>1,step=N/size;for(let a=0;a<N;a+=size)for(let j=0;j<half;j++){const b=a+j,d=b+half,k=j*step,tr=cos[k]*re[d]-sin[k]*im[d],ti=cos[k]*im[d]+sin[k]*re[d];re[d]=re[b]-tr;im[d]=im[b]-ti;re[b]+=tr;im[b]+=ti;}}
  const o=new Float64Array(B),norm=4/(w.s*w.s);for(let i=0;i<B;i++)o[i]=(re[i]*re[i]+im[i]*im[i])*norm;return o;
 }
 const b=f=>Math.round(f*N/sr),lo=b(40),hi=b(10000),sum=(a,l=lo,h=hi)=>{let v=0;for(let k=Math.max(lo,l);k<=Math.min(hi,h);k++)v+=a[k];return v;},res=(a,z,f=1.13)=>{const o=new Float64Array(B);for(let k=lo;k<=hi;k++)o[k]=Math.max(0,a[k]-f*z[k]);return o};
 const clip=(x,a=0,z=1)=>Math.max(a,Math.min(z,x));
 function lineShare(a,l=b(45),h=b(3000),width=5){
  const all=sum(a),total=all+EPS;let best=0,contrast=0,center=-1;
  for(let k=Math.max(lo+1,l);k<=Math.min(hi-1,h);k++){if(a[k]<a[k-1]||a[k]<=a[k+1])continue;const p=sum(a,k-width,k+width),out=sum(a,k-width*3,k-width-1)+sum(a,k+width+1,k+width*3);if(p/total>best){best=p/total;contrast=p/(out+EPS);center=k;}}
  return {share:best,contrast:Math.min(1000,contrast),center};
 }
 function probe(t,prev,next){
  const left=Number.isFinite(prev)?t-prev:Infinity,right=Number.isFinite(next)?next-t:Infinity;
  // Need three comparable short windows: pre, attack, post-decay. Do not
  // read across a neighbouring measured event. Very close attacks abstain.
  const len=Math.min(.0215,left-.010,(right-.012)/2);
  if(!Number.isFinite(t)||len<.0115||t-len-.006<0||t+2*len+.008>=pcm.length/sr)return null;
  const pre=fft(t-len-.006,len),on=fft(t-.001,len),after=fft(t+len+.005,len);
  const onsetB=fft(t+.003,len);if(!pre||!on||!after||!onsetB)return null;
  const ra=res(on,pre),rb=res(onsetB,pre),late=res(after,pre);
  const hb0=sum(ra,b(1500)),hb1=sum(rb,b(1500));const early=hb0>=hb1?ra:rb,post=hb0>=hb1?on:onsetB;
  const total=sum(early),preTotal=sum(pre),earlyHigh=sum(early,b(1500)),lateHigh=sum(late,b(1500)),preHigh=sum(pre,b(1500)),lateTotal=sum(late);
  if(total<1e-7||preTotal<1e-12)return null;
  const cuts=[45,175,420,1100,2500,5200,10000],areas=[];for(let i=0;i<cuts.length-1;i++)areas.push(sum(early,b(cuts[i]),b(cuts[i+1])));
  let entropy=0,broad=0;for(const a of areas){const p=a/(total+EPS);if(p>.035)broad++;if(p>0)entropy-=p*Math.log(p);}
  let sq=0,nb=0;for(let k=b(1500);k<=hi;k++){sq+=early[k]**2;nb++;}
  const effective=earlyHigh**2/(sq*nb+EPS),line=lineShare(early,b(45),b(2500),Math.round(5*.020/len)),lineLate=line.center>0?sum(late,line.center-6,line.center+6)/(sum(early,line.center-6,line.center+6)+EPS):0;
  const postHigh=sum(post,b(1500)),lateRawHigh=sum(after,b(1500));
  // Independent time-domain high-pass innovation, small causal windows.
  const td=(from,to)=>{const v=[];for(let a=Math.round(from*sr);a+22<Math.round(to*sr);a+=22){let z=0;for(let i=a;i<a+22;i++){const d=pcm[i]-pcm[i-1];z+=d*d;}v.push(z/22);}return v;};
  const ptd=td(t-len-.006,t-.006),etd=td(t-.001,t+len+.001),ltd=td(t+len+.005,t+2*len+.005);
  const med=x=>{const z=[...x].sort((a,b)=>a-b);return z.length?z[Math.floor(z.length/2)]:0;},base=med(ptd),mad=med(ptd.map(x=>Math.abs(x-base))),pe=[...etd].sort((a,b)=>b-a),pk=(pe[0]+(pe[1]??pe[0])+(pe[2]??pe[0]))/3,tail=med(ltd),rise=pk-base;
  const tdRatio=Math.min(1e6,pk/(base+EPS)),tdZ=Math.min(1e6,rise/Math.max(base*.07,1.4826*mad,EPS)),tdDecay=rise>0?Math.min(1e6,Math.max(0,tail-base)/(rise+EPS)):1e6;
  return {len,total,preTotal,tdRatio,tdZ,tdDecay,high:earlyHigh/(total+EPS),highLift:earlyHigh/(preHigh+EPS),highDecay:lateHigh/(earlyHigh+EPS),rawHighDecay:lateRawHigh/(postHigh+EPS),totalLift:total/(preTotal+EPS),decay:lateTotal/(total+EPS),entropy:entropy/Math.log(areas.length),broad,effective,lineShare:line.share,lineContrast:line.contrast,lineLate,low:sum(early,lo,b(175))/(total+EPS)};
 }
 return probe;
}
// Short broadband component presence (may coexist with a tonal component).
// A conservative signal descriptor, not an instrument identity or confidence probability.
function originalShortBroadband(f){return !!f&&f.high>=.16&&f.highLift>=.30&&f.highDecay<=.40&&f.rawHighDecay<=.50&&f.totalLift>=.015&&f.effective>=.15&&f.broad>=1;}
function shortBroadband(f){
 if(!f)return false;
 const original=f.high>=.16&&f.highLift>=.30&&f.highDecay<=.40&&f.rawHighDecay<=.50&&f.totalLift>=.015&&f.effective>=.15&&f.broad>=1;
 const compressed=f.high>=.16&&f.highLift>=.70&&f.highDecay<=.55&&f.rawHighDecay<=.78&&f.totalLift>=.02&&f.effective>=.18&&f.tdRatio>=1.3&&f.tdZ>=3&&f.tdDecay<=.50&&f.broad>=1;
 return original||compressed;
}
function stableShortBroadband(probe,t,prev,next){
 const features=[-.008,0,.008].map(j=>probe(t+j,prev,next));
 if(!features.every(shortBroadband))return null;
 return {kind:'short-broadband-component',stable:true,uncalibrated:true,high:Math.min(...features.map(x=>x.high)),effective:Math.min(...features.map(x=>x.effective)),highDecay:Math.max(...features.map(x=>x.highDecay)),rawHighDecay:Math.max(...features.map(x=>x.rawHighDecay)),minWindow:Math.min(...features.map(x=>x.len))};
}
function shortBroadbandConsensus(probe,t,prev,next){
 const f=[-.008,0,.008].map(j=>probe(t+j,prev,next)),a=f.map(originalShortBroadband),combined=f.map(shortBroadband);
 // Compressed-only evidence must agree across all three independent local
 // windows. It may not authorize the original central/two-window fallback.
 const promoted=combined.every(Boolean),good=promoted?combined:a,n=good.filter(Boolean).length;
 if(!good[1])return null;const usable=f.filter((x,i)=>good[i]);
 return {kind:'short-broadband-component',stable:n===3,consistent:n>=2,agreement:n,compressedSupplement:promoted&&!a.every(Boolean),uncalibrated:true,high:Math.min(...usable.map(x=>x.high)),effective:Math.min(...usable.map(x=>x.effective)),highDecay:Math.max(...usable.map(x=>x.highDecay)),rawHighDecay:Math.max(...usable.map(x=>x.rawHighDecay)),minWindow:Math.min(...usable.map(x=>x.len))};
}
function analyzeShortBroadband(pcm,heads,neighbors,onProgress=()=>{}){
 if(!(pcm instanceof Float32Array)||pcm.length<11025||pcm.length>6615000||!pcm.every(Number.isFinite)||!Array.isArray(heads)||heads.length>6000||!Array.isArray(neighbors)||neighbors.length>30000)throw Error('短い音響成分の入力が不正');
 const dur=pcm.length/22050,valid=a=>a.every((t,i)=>Number.isFinite(t)&&t>=0&&t<dur&&(!i||t>a[i-1]));
 if(!valid(heads)||!valid(neighbors))throw Error('打点の順序が不正');
 const old=analyzeLocalRoles(pcm,heads,v=>onProgress(v*.55)),oldMap=new Map(old.events.map(x=>[x.t,x])),probe=makeShortProbe(pcm),events=[],protectedTargets=[],summary={heads:heads.length,oldPercussive:0,windowOK:0,central:0,consistent:0,stable:0,compressed:0};
 const lower=t=>{let l=0,h=neighbors.length;while(l<h){const m=(l+h)>>1;if(neighbors[m]<t)l=m+1;else h=m;}return l;};
 for(const [i,t] of heads.entries()){
  const old=oldMap.get(t),oldKind=old?.kind??'unknown',oldConfidence=old?.confidence??0;
  if(['harmonic','percussive','low'].includes(oldKind)&&oldConfidence>=.84)protectedTargets.push(t);
  if(oldKind==='percussive'&&oldConfidence>=.84){summary.oldPercussive++;continue;}
  const prev=neighbors[lower(t-.018)-1],next=neighbors[lower(t+.018)],f=probe(t,prev,next);if(!f)continue;summary.windowOK++;
  const z=shortBroadbandConsensus(probe,t,prev,next);if(!z)continue;
  summary.central++;summary.consistent+=+z.consistent;summary.stable+=+z.stable;summary.compressed+=+z.compressedSupplement;events.push({...z,t,oldKind,oldConfidence,tdRatio:Math.max(0,Math.min(1e6,f.tdRatio)),tdZ:Math.max(0,Math.min(1e6,f.tdZ))});
  if(i%16===0)onProgress(.55+.45*i/Math.max(1,heads.length));
 }
 onProgress(1);return {schema:'orbit-short-broadband-v2',uncalibrated:true,duration:dur,headCount:heads.length,events,protectedTargets,summary};
}
if(typeof module!=='undefined')module.exports={analyzeShortBroadband};
else self.onmessage=e=>{try{const r=analyzeShortBroadband(e.data?.pcm,e.data?.heads,e.data?.neighbors,v=>self.postMessage({type:'progress',value:v}));self.postMessage({type:'done',...r})}catch(err){self.postMessage({type:'error',message:String(err.message||err)})}};
