// Experimental independent spectral evidence; no predictions of notes, rhythm,
// or pitch sequences. Times are measured relative to source PCM samples.
function computeSpectralEvidence(buffer,onProgress=()=>{}){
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
  if(v<Math.max(.008,med+3*mad+.006,med*2.0))continue;
  const positiveRise=energyByBand.some(x=>{const before=median(Array.from(x.slice(Math.max(0,n-5),Math.max(1,n-1)))),after=median(Array.from(x.slice(n+1,Math.min(frames,n+5))));return after>before*1.18+floor*floor*1.5;});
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

function analyzeIndependentOnsets(pcm,onProgress=()=>{}){
 if(!(pcm instanceof Float32Array)||pcm.length<11025||pcm.length>22050*300||!pcm.every(Number.isFinite))throw Error('0.5～300秒の有限なPCMに対応');
 const duration=pcm.length/22050,buffer={sampleRate:22050,length:pcm.length,duration,numberOfChannels:1,getChannelData:()=>pcm};
 const coarse=computeSpectralEvidence(buffer,v=>onProgress(.88*v)).filter(x=>x.t>=0&&x.t<duration);
 const events=refineMeasuredOnsets(buffer,coarse).map((x,j)=>({...x,shiftMs:(x.t-coarse[j].t)*1000}));
 onProgress(1);
 return{schema:'orbit-spectral-onsets-v2',duration,events,refinedCount:events.filter(x=>x.refined).length,uncalibrated:true};
}
if(typeof module!=='undefined'&&module.exports)module.exports={computeSpectralEvidence,analyzeIndependentOnsets};
else self.onmessage=e=>{try{const result=analyzeIndependentOnsets(e.data?.pcm,value=>self.postMessage({type:'progress',value}));self.postMessage({type:'done',...result})}catch(err){self.postMessage({type:'error',message:String(err.message||err)})}};
