// Independent causal linear-prediction residual onset probe. Numerical
// signal analysis only. It does not receive chart events or note grids.
'use strict';
function detectPredictiveAttacks(pcm,onProgress=()=>{}, opts={}){
 const sr=22050,hop=22,p=opts.order??14,modelStride=8,train=1540,guard=220;
 if(!(pcm instanceof Float32Array)||pcm.length<sr*.5||pcm.length>sr*300||!pcm.every(Number.isFinite)||p<4||p>30)throw Error('invalid PCM');
 let max=0;for(let i=0;i<pcm.length;i+=3)max=Math.max(max,Math.abs(pcm[i]));
 const n=Math.ceil(pcm.length/hop),energy=new Float64Array(n),pre=new Float64Array(n),sh=new Float64Array(n),post=new Float64Array(n);
 const floor=Math.max(1e-12,max*max*1e-7);
 if(max<1e-7)return {schema:'orbit-predictive-onset-v1',duration:pcm.length/sr,events:[],uncalibrated:true};
 let a=new Float64Array(p+1),b=new Float64Array(p+1),coef=new Float64Array(p+1),old=new Float64Array(p+1);const R=new Float64Array(p+1);
 for(let q=0;q<n;q++){
  if(q%4096===0)onProgress(.65*q/n);
  if(q%modelStride===0){
   old.set(coef);R.fill(0);const end=q*hop-guard,start=end-train;
   if(start>=p){
    for(let k=0;k<=p;k++)for(let i=start;i<end;i+=2)R[k]+=pcm[i]*pcm[i-k];
    R[0]+=Math.max(floor*train,1e-5*R[0]);let err=R[0];a.fill(0);
    if(err>floor*train)for(let k=1;k<=p;k++){
     let num=R[k];for(let j=1;j<k;j++)num-=a[j]*R[k-j];
     const kappa=Math.min(.995,Math.max(-.995,num/Math.max(err,floor*train)));
     b.set(a);for(let j=1;j<k;j++)b[j]=a[j]-kappa*a[k-j];b[k]=kappa;a.set(b);err*=1-kappa*kappa;
    }
    coef.set(a);
   }
  }
  let e=0,d=0,h=0,raw=0,pr=0,last=0;
  const u=(q%modelStride+1)/modelStride;
  for(let i=Math.max(q*hop,p);i<Math.min(pcm.length,(q+1)*hop);i++){
   const x=pcm[i];let v=x;
   for(let j=1;j<=p;j++)v-=(old[j]+(coef[j]-old[j])*u)*pcm[i-j];
   e+=v*v;raw+=x*x;const df=x-pcm[i-1];d+=df*df;
   const dd=df-(pcm[i-1]-pcm[i-2]);h+=dd*dd;pr+=Math.abs(v);last=v;
  }
  energy[q]=Math.sqrt(e/hop);pre[q]=Math.sqrt(raw/hop);sh[q]=Math.sqrt(d/hop);post[q]=Math.sqrt(h/hop);
 }
 const me=a=>{const z=[...a].sort((a,b)=>a-b);return z[Math.floor(z.length/2)]||0};
 const stats=(v,l,h)=>{const x=Array.from(v.slice(Math.max(0,l),Math.min(v.length,h)));const m=me(x),mad=me(x.map(v=>Math.abs(v-m)));return [m,mad]};
 const outcome=[];
 const stre=opts.strength??4.5, ratio=opts.ratio??1.75, rise=opts.rise??.9, min=opts.min??0.0013, tail=opts.tail??52;
 // Compare short local evidence to the preceding envelope, not to charts.
 // Use a short floor for a clear step and a longer MAD baseline to abstain
 // when surrounding predictive innovations fluctuate heavily.
 for(let q=Math.ceil((train+guard)/hop)+5;q<n-15;q++){
  if(q%4096===0)onProgress(.65+.34*q/n);
  const v=energy[q],pv=Math.max(energy[q-1],energy[q-2]),vnext=Math.max(energy[q+1],energy[q+2]);
  if(v<max*min||Math.max(v,vnext)<pv*1.18)continue;
  const [b,mad]=stats(energy,q-16,q-4),[bo,mo]=stats(energy,q-tail,q-8);
  const peak=Math.max(...energy.slice(q,q+7)),pbase=Math.max(b,bo*.7,max*min*.5),scale=Math.max(1.4826*mad,1.0*mo, max*min*.14);
  const z=(peak-pbase)/scale,r=peak/pbase;
  if(z<stre||r<ratio||peak-pbase<max*min)continue;
  const tr=pbase+Math.max(.16*(peak-pbase),scale*1.7,pbase*.2);
  if(v<tr||energy[q-1]>=tr||Math.max(v,vnext)<pbase+.36*(peak-pbase))continue;
  // Independent physical feature: an upward shift in RMS, first difference
  // or second difference must coincide with the innovation (or a much larger
  // prediction change in a narrow tonal onset). Avoid residual-only instability.
  let support=0,quality=0;
  for(const x of [pre,sh,post]){
   const [c,cm]=stats(x,q-17,q-4),pk=Math.max(...x.slice(q,q+9)),z2=(pk-c)/Math.max(1.4826*cm, max*min*.15);
   if(pk-c>=Math.max(c*.085,max*min*.3)&&z2>=2.7){support++;quality=Math.max(quality,z2);}
  }
  if(support<1&&!(z>=stre+5&&r>=ratio+1.2))continue;
  const forward=me(energy.slice(q+1,q+5)),back=me(energy.slice(q-4,q));
  if(forward<Math.max(pbase*(1+rise*.24),back*1.19))continue;
  const avg=(l,h)=>energy.slice(l,h).reduce((a,b)=>a+b,0)/Math.max(1,h-l);
  const integrated=avg(q,q+6)/Math.max(pbase,max*min*.5),postRatio=avg(q,q+12)/Math.max(pbase,max*min*.5),beforeRatio=avg(q-4,q)/pbase,noiseRatio=scale/pbase;
  const score=Math.min(16,z)+Math.min(7,r)+support*.8;
  const e={t:q*hop/sr,z,ratio:r,support,score,integrated,postRatio,beforeRatio,noiseRatio,prediction:true};
  if(outcome.length&&e.t-outcome.at(-1).t<.026){const old=outcome.at(-1);if(e.score>old.score*1.32&&e.t-old.t>.008)outcome[outcome.length-1]=e;}else outcome.push(e);
 }
 onProgress(1);return{schema:'orbit-predictive-onset-v1',duration:pcm.length/sr,events:outcome,uncalibrated:true};
}

// Experimental independent spectral evidence; no predictions of notes, rhythm,
// or pitch sequences. Times are measured relative to source PCM samples.
function computeSpectralEvidence(buffer,onProgress=()=>{},tune={}){
 if(!buffer||![22050,44100,48000].includes(buffer.sampleRate)||!Number.isInteger(buffer.length)||buffer.length<buffer.sampleRate*.5||buffer.length>buffer.sampleRate*300||buffer.numberOfChannels<1)throw Error('音響入力形式が不正');
 const sr=buffer.sampleRate,N=2**Math.round(Math.log2(sr*.023)),hop=Math.max(1,Math.round(sr*.005)),nb=N/2+1,frames=Math.ceil(buffer.length/hop),ch=Array.from({length:Math.min(2,buffer.numberOfChannels)},(_,i)=>buffer.getChannelData(i));
 const re=new Float64Array(N),im=new Float64Array(N),rev=new Uint16Array(N),win=new Float64Array(N),cos=new Float64Array(N/2),sin=new Float64Array(N/2),bins=new Float64Array(nb),prev=new Float64Array(nb),older=new Float64Array(nb),smooth=new Float64Array(frames);
 let peak=0;for(const x of ch)for(let i=0;i<x.length;i+=7)peak=Math.max(peak,Math.abs(x[i]));const floor=Math.max(1e-8,peak*.00045);
 for(let i=0;i<N;i++){let a=i,r=0;for(let j=0;j<Math.log2(N);j++){r=(r<<1)|(a&1);a>>=1}rev[i]=r;win[i]=.5-.5*Math.cos(2*Math.PI*i/N);}
 for(let i=0;i<N/2;i++){cos[i]=Math.cos(-2*Math.PI*i/N);sin[i]=Math.sin(-2*Math.PI*i/N);}
 function fft(x,center){for(let i=0;i<N;i++){let j=center+i-N/2;re[rev[i]]=win[i]*(j<0||j>=x.length?0:x[j]);im[rev[i]]=0;}for(let len=2;len<=N;len*=2){let half=len/2,step=N/len;for(let i=0;i<N;i+=len)for(let j=0;j<half;j++){let b=i+j,d=b+half,k=j*step,tr=cos[k]*re[d]-sin[k]*im[d],ti=cos[k]*im[d]+sin[k]*re[d];re[d]=re[b]-tr;im[d]=im[b]-ti;re[b]+=tr;im[b]+=ti;}}for(let k=1;k<nb;k++)bins[k]+=Math.hypot(re[k],im[k])/N;}
 const low=Math.max(1,Math.ceil(65*N/sr)),hi=Math.min(nb-1,Math.floor(10000*N/sr));let weight=0;for(let i=low;i<=hi;i++)weight+=i*sr/N<1500?1.25:1;
 let f0=new Float64Array(frames),energyByBand=Array.from({length:4},()=>new Float64Array(frames));
 for(let n=0;n<frames;n++){if(n%256===0)onProgress(.75*n/frames);bins.fill(0);for(const x of ch)fft(x,n*hop);let score=0;for(let k=low;k<=hi;k++){const freq=k*sr/N,band=freq<250?0:freq<1000?1:freq<3500?2:3;energyByBand[band][n]+=bins[k]*bins[k];const cur=Math.log1p(bins[k]/floor),past=Math.max(prev[k],older[k]*.9);if(n>1)score+=Math.max(0,cur-past)*(k*sr/N<1500?1.25:1);older[k]=prev[k];prev[k]=cur;}f0[n]=score/Math.max(1,weight);}
 for(let n=0;n<frames;n++)smooth[n]=.7*f0[n]+.15*(f0[n-1]||0)+.15*(f0[n+1]||0);
 onProgress(.78);const out=[],median=a=>{a.sort((x,y)=>x-y);return a[a.length>>1]||0};
 for(let n=2;n<frames-2;n++){
  const v=smooth[n];if(v<smooth[n-1]||v<=smooth[n+1]||v<smooth[n-2]||v<smooth[n+2])continue;
  const window=Array.from(smooth.slice(Math.max(0,n-12),Math.min(frames,n+13)));const med=median(window),mad=median(window.map(x=>Math.abs(x-med)));
  if(v<Math.max(tune.abs??.008,med+(tune.z??3)*mad+(tune.delta??.006),med*(tune.ratio??2.0)))continue;
  const positiveRise=energyByBand.some(x=>{const before=median(Array.from(x.slice(Math.max(0,n-5),Math.max(1,n-1)))),after=median(Array.from(x.slice(n+1,Math.min(frames,n+5))));return after>before*(tune.rise??1.18)+floor*floor*1.5;});
  if(!positiveRise)continue;
  const e={t:n*hop/sr,strength:v,contrast:v/(med+.004)};
  const prior=out.at(-1);if(prior&&e.t-prior.t<.023){if(e.strength>prior.strength)out[out.length-1]=e}else out.push(e);
 }
 onProgress(1);return out;
}


// Experimental physical time-domain refinement for independently measured
// spectral attacks. No constant timestamp correction or generated time grid.
function refineOne(buffer,e){
 const sr=buffer.sampleRate,hop=Math.max(1,Math.round(sr/1000)),at=Math.round(e.t*sr),ch=Array.from({length:Math.min(2,buffer.numberOfChannels)},(_,i)=>buffer.getChannelData(i));
 if(at-30*hop<2||at+19*hop>=buffer.length)return {...e,refined:false};
 const env=[];for(let q=-28;q<=18;q++){
  const a=at+q*hop,b=a+hop;let broad=0,edge=0,curve=0;
  for(const x of ch)for(let i=a;i<b;i++){const v=x[i],d=v-x[i-1],d2=d-(x[i-1]-x[i-2]);broad+=v*v;edge+=d*d;curve+=d2*d2;}
  env.push([broad,edge,curve]);
 }
 const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)],base=env.slice(0,15),search=env.slice(20,44),candidates=[];
 const lift=k=>Math.max(...search.map(x=>x[k]))-median(base.map(x=>x[k]));
 if(lift(2)<Math.max(1e-12,.055*lift(0)))return {...e,refined:false};
 for(let k=0;k<3;k++){
  const b=median(base.map(x=>x[k])),mad=median(base.map(x=>Math.abs(x[k]-b))),peak=Math.max(...search.map(x=>x[k]));
  const lift=peak-b;if(lift<=Math.max(1e-12,6*mad,b*.25))continue;
  const threshold=b+Math.max(.10*lift,5*mad,b*.20,1e-12);let index=-1;
  for(let j=20;j<=42;j++)if(env[j][k]>=threshold&&(env[j+1][k]>=threshold*.9||env[j][k]>=b+.45*lift)&&env[j-1][k]<threshold){index=j;break;}
  if(index<0)continue;const rise=Math.max(env[index][k],env[index+1][k]);if(rise<b+.50*lift)continue;const q=index-28;if(q< -8||q>14)continue;
  const score=lift/Math.max(1e-12,b+6*mad);candidates.push({q,k,score});
 }
 // Prefer a clear high-frequency/time-domain edge; disagreement keeps the
 // original spectral measurement rather than a guessed onset shift.
 if(!candidates.length)return {...e,refined:false};candidates.sort((a,b)=>Math.min(100,b.score)-Math.min(100,a.score)||b.k-a.k);
 const best=candidates[0],other=candidates.find(x=>x.k!==best.k&&x.score>=3);
 if(other&&Math.abs(best.q-other.q)>6)return {...e,refined:false};
 const n=at+best.q*hop;return {...e,t:n/sr,refined:true};
}
function refineMeasuredOnsets(buffer,list){
 const next=list.map(e=>refineOne(buffer,e));let changes=true,pass=0;while(changes&&pass++<next.length){changes=false;for(let i=1;i<next.length;i++)if(next[i].t-next[i-1].t<.019&&(next[i-1].refined||next[i].refined)){next[i-1]={...list[i-1],refined:false};next[i]={...list[i],refined:false};changes=true;}}return next;
}

function analyzeIndependentOnsets(pcm,onProgress=()=>{},tune={}){
 if(!(pcm instanceof Float32Array)||pcm.length<11025||pcm.length>22050*300||!pcm.every(Number.isFinite))throw Error('0.5～300秒の有限なPCMに対応');
 const duration=pcm.length/22050,buffer={sampleRate:22050,length:pcm.length,duration,numberOfChannels:1,getChannelData:()=>pcm};
 const coarse=computeSpectralEvidence(buffer,v=>onProgress(.88*v),tune).filter(x=>x.t>=0&&x.t<duration);
 const events=refineMeasuredOnsets(buffer,coarse).map((x,j)=>({...x,shiftMs:(x.t-coarse[j].t)*1000}));
 onProgress(1);
 return{schema:'orbit-spectral-onsets-v2',duration,events,refinedCount:events.filter(x=>x.refined).length,uncalibrated:true};
}

function denseAuditAnalysis(pcm,progress=()=>{}){
 const first=detectPredictiveAttacks(pcm,v=>progress(v*.54));
 const second=analyzeIndependentOnsets(pcm,v=>progress(.54+v*.46),{abs:.005,z:2,delta:.003,ratio:1.35,rise:1.10});
 const wave=first.events.filter(e=>e.support>=1&&e.z>=5&&e.integrated>=1.5&&e.postRatio>=1.2).map(x=>({t:x.t,z:Math.min(1000000,x.z),support:x.support,integrated:Math.min(1000000,x.integrated),postRatio:Math.min(1000000,x.postRatio)}));
 const spectral=second.events.filter(e=>e.contrast>=1.35).map(x=>({t:x.t,contrast:x.contrast}));
 return {schema:'orbit-dense-audit-v1',uncalibrated:true,duration:first.duration,wave,spectral,summary:{wave:wave.length,spectral:spectral.length}};
}
if(typeof module!=='undefined')module.exports={denseAuditAnalysis};
else self.onmessage=e=>{try{const result=denseAuditAnalysis(e.data?.pcm,value=>self.postMessage({type:'progress',value}));self.postMessage({type:'done',...result})}catch(err){self.postMessage({type:'error',message:String(err.message||err)})}};
