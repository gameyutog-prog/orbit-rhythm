// Independent audit-only detector: per-band spectral novelty and independently
// calculated causal time-domain envelope. No pitch sequences or generated notes.
'use strict';
function detectBandAttacks(pcm,onProgress=()=>{}, tune={}){
 const sr=22050,N=512,hop=110,B=6,cuts=[55,220,620,1450,3200,6200,10500];
 if(!(pcm instanceof Float32Array)||pcm.length<sr*.5||pcm.length>sr*300||!pcm.every(Number.isFinite))throw Error('0.5～300秒の有限なPCMに対応');
 const duration=pcm.length/sr,frames=Math.ceil(pcm.length/hop);
 const re=new Float64Array(N),im=new Float64Array(N),rev=new Uint16Array(N),win=new Float64Array(N),cos=new Float64Array(N/2),sin=new Float64Array(N/2),prev=new Float64Array(N/2+1),older=new Float64Array(N/2+1);
 const flux=Array.from({length:B},()=>new Float64Array(frames)),power=Array.from({length:B},()=>new Float64Array(frames)),phase=Array.from({length:B},()=>new Float64Array(frames)),pa=new Float64Array(N/2+1),pb=new Float64Array(N/2+1);
 const band=new Int8Array(N/2+1);band.fill(-1);const size=new Uint16Array(B);
 for(let k=1;k<=N/2;k++){const f=k*sr/N,j=cuts.findIndex((x,i)=>i<B&&f>=x&&f<cuts[i+1]);band[k]=j;if(j>=0)size[j]++;}
 let peak=0;for(let i=0;i<pcm.length;i+=3)peak=Math.max(peak,Math.abs(pcm[i]));const floor=Math.max(1e-9,peak*.00035);
 if(peak<1e-7)return {schema:'orbit-band-attacks-v1',uncalibrated:true,duration,events:[],summary:{candidates:0,physical:0}};
 for(let i=0;i<N;i++){let a=i,r=0;for(let j=0;j<9;j++){r=(r<<1)|(a&1);a>>=1}rev[i]=r;win[i]=.5-.5*Math.cos(2*Math.PI*i/N);}
 for(let i=0;i<N/2;i++){cos[i]=Math.cos(-2*Math.PI*i/N);sin[i]=Math.sin(-2*Math.PI*i/N);}
 for(let f=0;f<frames;f++){
  if(f%256===0)onProgress(.58*f/frames);
  const center=f*hop;
  for(let j=0;j<N;j++){const k=center+j-N/2;re[rev[j]]=win[j]*(k<0||k>=pcm.length?0:pcm[k]);im[rev[j]]=0;}
  for(let len=2;len<=N;len*=2){const h=len/2,step=N/len;for(let a=0;a<N;a+=len)for(let j=0;j<h;j++){const b=a+j,d=b+h,k=j*step,tr=cos[k]*re[d]-sin[k]*im[d],ti=cos[k]*im[d]+sin[k]*re[d];re[d]=re[b]-tr;im[d]=im[b]-ti;re[b]+=tr;im[b]+=ti;}}
  const pe=new Float64Array(B),pw=new Float64Array(B);
  for(let k=1;k<=N/2;k++){
   const b=band[k];if(b<0)continue;
   const m=Math.hypot(re[k],im[k])/N,l=Math.log1p(m/floor),a=Math.atan2(im[k],re[k]);
   power[b][f]+=m*m;
   if(f>=2){
    flux[b][f]+=Math.max(0,l-Math.max(prev[k],older[k]*.92))/size[b];
    // Phase departure is useful only if this bin is audible and rising.
    const w=Math.max(0,l-prev[k])*Math.min(1,m/(floor*8)),dev=1-Math.cos(a-2*pa[k]+pb[k]);pe[b]+=w*dev;pw[b]+=w;
   }
   older[k]=prev[k];prev[k]=l;pb[k]=pa[k];pa[k]=a;
  }
  for(let k=0;k<B;k++)phase[k][f]=pw[k]>.01?pe[k]/pw[k]:0;
 }
 // Causal time-domain filter bank independent of the FFT. 1-ms blocks.
 const qhop=22,qframes=Math.ceil(pcm.length/qhop),env=Array.from({length:B},()=>new Float64Array(qframes)),st=new Float64Array(cuts.length),alpha=cuts.map(x=>1-Math.exp(-2*Math.PI*x/sr));
 for(let i=0;i<pcm.length;i++){const v=pcm[i],q=Math.floor(i/qhop);for(let k=0;k<cuts.length;k++)st[k]+=(v-st[k])*alpha[k];for(let k=0;k<B;k++){const x=st[k+1]-st[k];env[k][q]+=x*x/qhop}}
 onProgress(.68);
 const med=a=>{const x=[...a].sort((a,b)=>a-b);return x.length?x[Math.floor(x.length*.5)]:0;};
 const robust=(a,lo,hi)=>{const x=Array.from(a.slice(Math.max(0,lo),Math.min(a.length,hi)));const m=med(x);return [m,med(x.map(v=>Math.abs(v-m)))]};
 const events=[];
 const zThreshold=tune.z??3.2,ratioThreshold=tune.ratio??1.6,absThreshold=tune.abs??.012,phaseThreshold=tune.phase??.2,physicalRise=tune.rise??.22;
 const diag={peaks:0,novelty:0,power:0,phase:0,local:0,physical:0};
 for(let b=0;b<B;b++){
  const f=flux[b],p=power[b],ph=phase[b],e=env[b],smooth=Float64Array.from(f,(x,i)=>x*.7+.15*(f[i-1]||0)+.15*(f[i+1]||0));
  for(let j=3;j<frames-3;j++){
   const v=smooth[j];if(v<smooth[j-1]||v<=smooth[j+1]||v<smooth[j-2]||v<smooth[j+2])continue;diag.peaks++;
   const [base,mad]=robust(smooth,j-28,j+29),z=(v-base)/Math.max(.002,1.4826*mad),ratio=v/(base+.006);
   if(v<absThreshold||ratio<ratioThreshold||z<zThreshold)continue;diag.novelty++;
   const pb=med(p.slice(j-5,j-1)),pf=med(p.slice(j+1,j+5)),powerRatio=pf/Math.max(floor*floor*1.5,pb);
   if(pf<pb*1.10+floor*floor*1.0)continue;diag.power++;
   if(Math.max(ph[j-1],ph[j],ph[j+1])<phaseThreshold)continue;diag.phase++;
   const t=j*hop/sr,q=Math.round(t*sr/qhop);
   if(q<32||q+25>=qframes)continue;
   const [eb,em]=robust(e,q-32,q-15),max=Math.max(...e.slice(q-7,q+18)),lift=max-eb;
   if(lift<Math.max(1e-12,floor*floor,eb*physicalRise,5*em))continue;diag.local++;
   const threshold=eb+Math.max(.15*lift,em*4,eb*.13,1e-12);
   let onset=-1;
   for(let k=q-8;k<=q+14;k++)if(e[k-1]<threshold&&e[k]>=threshold&&(e[k+1]>=threshold*.85||e[k]>=eb+lift*.45)){
    if(Math.max(e[k],e[k+1],e[k+2])>=eb+lift*.40){onset=k;break}
   }
   if(onset<0)continue;
   const et=onset*qhop/sr,shift=et-t;
   if(shift<-.009||shift>.014)continue;
   // A causal band envelope is an independent physical corroboration, not
   // ground truth. No generated chart time is used in this detector.
   diag.physical++;
   events.push({t:et,spectralTime:t,band:b,contrast:ratio,z,phase:Math.max(ph[j-1],ph[j],ph[j+1]),powerRatio:Math.min(1000,powerRatio),strength:v,waveLift:Math.min(1000,lift/(eb+floor*floor)),score:Math.min(8,z)+Math.min(4,ratio)+Math.min(3,lift/(eb+floor*floor))});
  }
  onProgress(.68+.3*(b+1)/B);
 }
 events.sort((a,b)=>a.t-b.t);
 const grouped=[];
 for(const e of events){
  const g=grouped.at(-1);
  if(g&&e.t-g.start<=.018){g.events.push(e);continue;}
  grouped.push({start:e.t,events:[e]});
 }
 const out=[];
 for(const g of grouped){
  const byBand=new Map();
  for(const e of g.events){const p=byBand.get(e.band);if(!p||e.score>p.score)byBand.set(e.band,e)}
  const es=[...byBand.values()].sort((a,b)=>b.score-a.score||a.t-b.t),best=es[0];
  const within=es.filter(e=>Math.abs(e.t-best.t)<=.008),multiple=within.length>=2;
  // Single-band events must meet stricter robustness thresholds.
  if(!multiple&&!(best.z>=zThreshold+1.0&&best.contrast>=ratioThreshold+.3&&best.waveLift>=.4&&best.powerRatio>=1.20))continue;
  const high=within.filter(e=>e.band>=3),timestamps=(high.length>=2?high:within).map(e=>e.t).sort((a,b)=>a-b);const time=multiple?(timestamps[Math.floor((timestamps.length-1)/2)]+timestamps[Math.floor(timestamps.length/2)])/2:best.t;
  const item={t:time,bandMask:within.reduce((a,e)=>a|(1<<e.band),0),bandCount:within.length,contrast:best.contrast,z:best.z,strength:best.strength,waveLift:best.waveLift,phase:best.phase,powerRatio:best.powerRatio,physical:true};
  if(out.length&&item.t-out.at(-1).t<.024){const p=out.at(-1);if(item.bandCount>p.bandCount||(item.bandCount===p.bandCount&&item.z>p.z))out[out.length-1]=item;}else out.push(item);
 }
 onProgress(1);return{schema:'orbit-band-attacks-v1',uncalibrated:true,duration,events:out,summary:{candidates:out.length,physical:out.length,diag}};
}
if(typeof module!=='undefined'&&module.exports)module.exports={detectBandAttacks};
else self.onmessage=e=>{try{const x=detectBandAttacks(e.data?.pcm,value=>self.postMessage({type:'progress',value}));self.postMessage({type:'done',...x})}catch(err){self.postMessage({type:'error',message:String(err.message||err)})}};
