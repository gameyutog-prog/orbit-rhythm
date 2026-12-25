'use strict';
// Relative acoustic drop and re-entry detection. Does NOT classify silence,
// song emotion, instrument identity or automatically suppress any notes.
function detectBreakCues(pcm,sr=22050,component="global"){
 if(!['global','high'].includes(component)||!(pcm instanceof Float32Array)||sr!==22050||pcm.length<sr||pcm.length>sr*300||!pcm.every(Number.isFinite))throw Error('invalid PCM');
 const hop=Math.round(sr*.005),dt=hop/sr,frames=[],duration=pcm.length/sr,alpha=f=>1-Math.exp(-2*Math.PI*f/sr),a=alpha(220),b=alpha(1850);
 let lo=0,midLow=0;
 for(let at=0;at<pcm.length;at+=hop){
  let all=0,l=0,m=0,h=0;const end=Math.min(at+hop,pcm.length),n=end-at;
  for(let i=at;i<end;i++){const x=pcm[i];lo+=a*(x-lo);midLow+=b*(x-midLow);const p=midLow-lo,q=x-midLow;all+=x*x;l+=lo*lo;m+=p*p;h+=q*q;}
  frames.push({rms:Math.sqrt((component==='high'?h:all)/n),full:Math.sqrt(all/n),band:[Math.sqrt(l/n),Math.sqrt(m/n),Math.sqrt(h/n)]});
 }
 const quant=(x,p)=>{const q=x.slice().sort((a,b)=>a-b);return q.length?q[Math.floor((q.length-1)*p)]:0};
 const slice=(a,b)=>frames.slice(Math.max(0,a),Math.min(frames.length,b)),median=(a,k)=>quant(a.map(k),.5),span=s=>Math.round(s/dt);
 // Every 150 ms a local robust high level over 2.4 sec, never a global
 // single loudness threshold. Adjacent windows interpolate.
 const step=span(.15),refs=[];
 for(let i=0;i<frames.length;i+=step)refs.push(quant(slice(i-span(1.2),i+span(1.2)).map(f=>f.rms),.78));
 function ref(i){const k=Math.floor(i/step),x=i/step-k;return (refs[k]||0)*(1-x)+(refs[k+1]??refs[k]??0)*x;}
 const weak=i=>frames[i].rms<=Math.max(.0006,ref(i)*.18)&&ref(i)>=.014;
 const runs=[];
 let from=-1;for(let i=0;i<=frames.length;i++){
  if(i<frames.length&&weak(i)){if(from<0)from=i;}
  else if(from>=0){if(i-from>=span(.115)&&i-from<=span(1.65))runs.push([from,i]);from=-1;}
 }
 const N=2048,W=Math.round(sr*.064),rev=new Uint16Array(N),cs=new Float64Array(N/2),sn=new Float64Array(N/2),hann=Float64Array.from({length:W},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(W-1))),rr=new Float64Array(N),ii=new Float64Array(N),edges=[45,170,420,1050,1800,3000,5300,9000].map(f=>Math.round(f*N/sr));
 for(let i=0;i<N;i++){let r=0,k=i;for(let j=0;j<11;j++){r=(r<<1)|(k&1);k>>=1}rev[i]=r;}
 for(let i=0;i<N/2;i++){cs[i]=Math.cos(-2*Math.PI*i/N);sn[i]=Math.sin(-2*Math.PI*i/N);}
 function spectralBands(t){
  const at=Math.round(t*sr-W/2);if(at<0||at+W>pcm.length)return null;rr.fill(0);ii.fill(0);
  for(let i=0;i<W;i++)rr[rev[i]]=pcm[at+i]*hann[i];
  for(let size=2;size<=N;size*=2)for(let a=0;a<N;a+=size)for(let j=0;j<size/2;j++){const b=a+j,d=b+size/2,k=j*N/size,tr=rr[d]*cs[k]-ii[d]*sn[k],ti=rr[d]*sn[k]+ii[d]*cs[k];rr[d]=rr[b]-tr;ii[d]=ii[b]-ti;rr[b]+=tr;ii[b]+=ti;}
  return edges.slice(0,-1).map((a,k)=>{let m=0;for(let i=a;i<edges[k+1];i++)m+=rr[i]**2+ii[i]**2;return m;});
 }
 const out=[],summary={runs:runs.length,rejected:{edge:0,context:0,drop:0,band:0,slow:0},uncalibrated:true};
 for(const [begin,end] of runs){
  if(begin<span(.36)||end+span(.36)>=frames.length){summary.rejected.edge++;continue;}
  const past=slice(begin-span(.29),begin-span(.035)),future=slice(end+span(.025),end+span(.28)),gap=slice(begin+span(.012),end-span(.012));
  const p=median(past,f=>f.rms),q=median(future,f=>f.rms),base=Math.min(p,q),floor=median(gap,f=>f.rms);
  if(base<.015||p/base>4||q/base>4||past.filter(f=>f.rms>=p*.50).length/past.length<.80||future.filter(f=>f.rms>=q*.50).length/future.length<.80){summary.rejected.context++;continue;}
  const widePast=slice(begin-span(.65),begin-span(.045)),wideFuture=slice(end+span(.045),end+span(.65));
  if(widePast.filter(f=>f.rms>=p*.33).length/widePast.length<.70||wideFuture.filter(f=>f.rms>=q*.33).length/wideFuture.length<.70){summary.rejected.context++;continue;}
  if(floor>base*.13||Math.max(...gap.map(f=>f.rms))>base*.24){summary.rejected.drop++;continue;}
  const Pb=[0,1,2].map(k=>median(past,f=>f.band[k])),Qb=[0,1,2].map(k=>median(future,f=>f.band[k])),Gb=[0,1,2].map(k=>median(gap,f=>f.band[k]));
  let active=0,dropped=0;for(let k=0;k<3;k++){const z=Math.min(Pb[k],Qb[k]);if(z>=base*.14){active++;if(Gb[k]<=z*.17)dropped++;}}
  if(component==='global'&&(active<2||dropped!==active)){summary.rejected.band++;continue;}
  if(component==='high'&&(Gb[2]>Math.min(Pb[2],Qb[2])*.17||median(past,f=>f.full)<.025||median(future,f=>f.full)<.025)){summary.rejected.band++;continue;}
  // Time-domain filter bleed can mistake a lone low tone for two bands.
  // Independently verify real non-neighbouring spectral regions in the
  // surrounding active audio and their broad attenuation in the gap.
  const sp=spectralBands((begin-span(.11))*dt),sq=spectralBands((end+span(.11))*dt),sg=spectralBands((begin+end)*.5*dt);
  if(!sp||!sq||!sg){summary.rejected.band++;continue;}
  const firstBand=component==='high'?4:0,st=sp.slice(firstBand).reduce((a,b)=>a+b,0),qt=sq.slice(firstBand).reduce((a,b)=>a+b,0),occupied=[];
  for(let k=firstBand;k<sp.length;k++)if(sp[k]>=st*.06&&sq[k]>=qt*.06&&sg[k]<=Math.min(sp[k],sq[k])*.055)occupied.push(k);
  if(!occupied.some((k,i)=>occupied.slice(i+1).some(j=>j-k>=2))){summary.rejected.band++;continue;}
  // Require a genuine sharp rise after the drop, not a gradual fade-in.
  let re=end;const threshold=q*.42;while(re<end+span(.055)&&frames[re].rms<threshold)re++;
  if(re>=end+span(.055)||slice(re,re+span(.025)).filter(f=>f.rms>=q*.44).length<span(.015)){summary.rejected.slow++;continue;}
  let low=re;while(low>begin&&frames[low].rms>q*.10)low--;
  let high=re;while(high<re+span(.055)&&frames[high].rms<q*.62)high++;
  if(high>=re+span(.055)||(high-low)*dt>.040){summary.rejected.slow++;continue;}
  const t=Math.round(re*dt*1000)/1000,start=Math.round(begin*dt*1000)/1000,stop=Math.round(end*dt*1000)/1000;
  if(t>=duration||t-start<.10)continue;
  out.push({start,stop,t,gapMs:Math.round((t-start)*1000),dropDb:Math.min(80,20*Math.log10(base/Math.max(floor,.00001))),bands:component==='high'?occupied.length:dropped,kind:component==='high'?'high-component':'global-drop',uncalibrated:true});
 }
 // Closely repeating periodic gaps can be natural staccato, not distinct
 // phrase changes. Require at most one emphasis in a short musical region.
 const filtered=[];for(const e of out){if(filtered.length&&e.t-filtered.at(-1).t<1.1){if(e.dropDb>filtered.at(-1).dropDb+4)filtered[filtered.length-1]=e;}else filtered.push(e);}
 return {schema:'orbit-break-cues-v1',duration,events:filtered,summary:{...summary,component,detected:filtered.length,uncalibrated:true}};
}

self.onmessage=e=>{try{
 const {pcm}=e.data,a=detectBreakCues(pcm,22050,'global'),b=detectBreakCues(pcm,22050,'high'),events=[...a.events];
 for(const x of b.events)if(!events.some(y=>Math.abs(y.t-x.t)<.065))events.push(x);
 events.sort((x,y)=>x.t-y.t);self.postMessage({type:'done',schema:'orbit-break-cue-pair-v1',duration:a.duration,events,uncalibrated:true});
}catch(err){self.postMessage({type:'error',message:String(err.message||err)})}};
