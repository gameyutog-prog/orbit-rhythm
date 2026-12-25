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


function analyzeIndependentOnsets(pcm,onProgress=()=>{}){
 if(!(pcm instanceof Float32Array)||pcm.length<11025||pcm.length>22050*300||!pcm.every(Number.isFinite))throw Error('0.5～300秒の有限なPCMに対応');
 const duration=pcm.length/22050,buffer={sampleRate:22050,length:pcm.length,duration,numberOfChannels:1,getChannelData:()=>pcm};
 const events=computeSpectralEvidence(buffer,onProgress).filter(x=>x.t>=0&&x.t<duration);
 return{schema:'orbit-spectral-onsets-v1',duration,events,uncalibrated:true};
}
if(typeof module!=='undefined'&&module.exports)module.exports={computeSpectralEvidence,analyzeIndependentOnsets};
else self.onmessage=e=>{try{const result=analyzeIndependentOnsets(e.data?.pcm,value=>self.postMessage({type:'progress',value}));self.postMessage({type:'done',...result})}catch(err){self.postMessage({type:'error',message:String(err.message||err)})}};
