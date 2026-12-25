/* Local acoustic role evidence. Original FFT + median spectral masks, no external
   model or network. No waveform reconstruction, pitches, lyrics, or audio output.
   Harmonic/percussive are signal classes, not identified instruments or singers. */
(function(root){'use strict';
const RATE=22050,N=1024,HOP=256,BINS=N/2+1,EPS=1e-15;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const quantile=(x,p)=>{if(!x.length)return 0;const a=Array.from(x).sort((a,b)=>a-b);return a[Math.floor((a.length-1)*p)]};
function median(s,n){for(let i=1;i<n;i++){const x=s[i];let j=i-1;while(j>=0&&s[j]>x){s[j+1]=s[j];j--}s[j+1]=x}return s[n>>1];}
const reflect=(i,n)=>i<0?-i-1:i>=n?2*n-i-1:i;
function makeFFT(){const rev=new Uint16Array(N),cos=new Float64Array(N/2),sin=new Float64Array(N/2),window=new Float64Array(N);let bits=Math.log2(N);for(let i=0;i<N;i++){let a=i,r=0;for(let j=0;j<bits;j++){r=(r<<1)|(a&1);a>>=1}rev[i]=r;window[i]=.5-.5*Math.cos(2*Math.PI*i/N)}for(let i=0;i<N/2;i++){cos[i]=Math.cos(-2*Math.PI*i/N);sin[i]=Math.sin(-2*Math.PI*i/N)}return {rev,cos,sin,window}}
const K=makeFFT();
function fftMagnitude(pcm,center,re,im,output,offset){for(let i=0;i<N;i++){const at=center+i-N/2;re[K.rev[i]]=(at>=0&&at<pcm.length?pcm[at]:0)*K.window[i];im[K.rev[i]]=0}for(let len=2;len<=N;len*=2){let half=len/2,step=N/len;for(let a=0;a<N;a+=len)for(let j=0;j<half;j++){let b=a+j,c=b+half,k=j*step,tr=K.cos[k]*re[c]-K.sin[k]*im[c],ti=K.sin[k]*re[c]+K.cos[k]*im[c];re[c]=re[b]-tr;im[c]=im[b]-ti;re[b]+=tr;im[b]+=ti}}for(let b=0;b<BINS;b++)output[offset+b]=Math.hypot(re[b],im[b])/N;}
function cosine(a,b){let xy=0,xx=0,yy=0;for(let i=0;i<a.length;i++){xy+=a[i]*b[i];xx+=a[i]*a[i];yy+=b[i]*b[i]}return xx>EPS&&yy>EPS?xy/Math.sqrt(xx*yy):0;}
/* Local analysis of coarse acoustic features. No audio, note sequence, or
   chroma fingerprint leaves the worker. Repeated textures are not chorus labels. */
const limit01=x=>Math.max(0,Math.min(1,x));
const qsort=(x,p)=>x.length?[...x].sort((a,b)=>a-b)[Math.floor((x.length-1)*p)]:0;
const W=[1.4,1.2,1.2,.8,.8,.8,.9,.9,...Array(12).fill(.5)],WS=W.reduce((s,x)=>s+x,0);
function l1vec(a,b){let d=0;for(let i=0;i<W.length;i++)d+=W[i]*Math.abs(a[i]-b[i]);return d/WS}
function sampleShape(seq,n=8){let out=[];for(let k=0;k<n;k++){let x=k*(seq.length-1)/(n-1),a=Math.floor(x),b=Math.min(seq.length-1,a+1),u=x-a;out.push(seq[a].map((v,i)=>v*(1-u)+seq[b][i]*u))}return out;}
function shapeSimilarity(a,b){let dis=0,dot=0,aa=0,bb=0;for(let t=0;t<a.length;t++){dis+=l1vec(a[t],b[t]);if(t)for(let i=0;i<W.length;i++){const da=(a[t][i]-a[t-1][i])*Math.sqrt(W[i]),db=(b[t][i]-b[t-1][i])*Math.sqrt(W[i]);dot+=da*db;aa+=da*da;bb+=db*db}}const level=1-dis/a.length,delta=aa>1e-10&&bb>1e-10?dot/Math.sqrt(aa*bb):0;return {level,delta,score:limit01(.74*level+.26*Math.max(0,delta))};}
function recurrenceV2(blocks,vectors){
 if(!Array.isArray(blocks)||!Array.isArray(vectors)||blocks.length!==vectors.length||blocks.length>151||vectors.some(v=>!Array.isArray(v)||v.length!==W.length||v.some(x=>!Number.isFinite(x)||x<0||x>1.00001)))throw Error('structure evidence schema');
 const windows=[];for(const length of [3,4,5,6])for(let i=0;i+length<=blocks.length;i++){
  const chunk=blocks.slice(i,i+length),span=chunk.at(-1).end-chunk[0].start;if(span<length*2-.05||chunk.filter(b=>!b.quiet).length<Math.ceil(length*.75))continue;
  const seq=vectors.slice(i,i+length),diff=seq.slice(1).map((x,j)=>l1vec(seq[j],x)),dynamic=diff.reduce((s,x)=>s+x,0)/diff.length,maxChange=Math.max(...diff);if(dynamic<.038||maxChange<.095)continue;
  const shape=sampleShape(seq),meanEnergy=chunk.reduce((s,x)=>s+x.energy,0)/length,meanH=chunk.reduce((s,x)=>s+x.harmonic,0)/length;windows.push({i,start:chunk[0].start,end:chunk.at(-1).end,span,shape,meanEnergy,meanH,dynamic});
 }
 let scores=[],candidates=[];for(let i=0;i<windows.length;i++)for(let j=i+1;j<windows.length;j++){
  let a=windows[i],b=windows[j];if(a.start>b.start)[a,b]=[b,a];if(b.start-a.end<1.99)continue;const ratio=b.span/a.span;if(ratio<.70||ratio>1.43||Math.abs(a.meanEnergy-b.meanEnergy)>.30||Math.abs(a.meanH-b.meanH)>.28)continue;const m=shapeSimilarity(a.shape,b.shape);scores.push(m.score);if(m.level>=.91&&m.delta>=.72)candidates.push({a:a.start,b:b.start,durationA:a.span,durationB:b.span,stretchRatio:ratio,similarity:m.score,levelSimilarity:m.level,changeSimilarity:m.delta});
 }
 const baseline=qsort(scores,.75),threshold=Math.min(.985,Math.max(.93,baseline+.025)),repeats=[];candidates.sort((a,b)=>b.similarity-a.similarity||Math.min(b.durationA,b.durationB)-Math.min(a.durationA,a.durationB));
 for(const r of candidates){if(r.similarity<threshold)break;if(repeats.some(q=>Math.abs(q.a-r.a)<4&&Math.abs(q.b-r.b)<4))continue;repeats.push(r);if(repeats.length>=12)break;}
 return {repeats,comparisonCount:scores.length,informativeWindows:windows.length,similarityBaseline:baseline,similarityThreshold:threshold,uncalibrated:true};
}


function aggregateStructure(blocks,vectors){
 const warp=recurrenceV2(blocks,vectors);
 const boundaries=[];for(let i=1;i<blocks.length;i++){const a=blocks[i-1],b=blocks[i];if(a.quiet&&b.quiet)continue;const d=.45*Math.abs(b.energy-a.energy)+.25*Math.abs(b.harmonic-a.harmonic)+.2*Math.abs(b.percussive-a.percussive)+.1*Math.abs(b.low-a.low);if(d>=.24&&(!boundaries.length||b.start-boundaries.at(-1).t>=4))boundaries.push({t:b.start,score:clamp(d),kind:b.quiet?'quiet':a.quiet?'entry':b.energy>a.energy?'rising':'settling'});}
 return {...warp,boundaries,uncalibrated:true};
}
function analyzeRole(pcm,onProgress=()=>{}){
 if(!(pcm instanceof Float32Array)||pcm.length<RATE/2||pcm.length>RATE*300||!pcm.every(Number.isFinite))throw Error('0.5～300秒の有限なPCMに対応');
 const duration=pcm.length/RATE,frames=Math.ceil(pcm.length/HOP),mag=new Float32Array(frames*BINS),re=new Float64Array(N),im=new Float64Array(N);
 for(let f=0;f<frames;f++){fftMagnitude(pcm,f*HOP,re,im,mag,f*BINS);if(f%256===0)onProgress(.35*f/frames)}
 const hf=new Float32Array(frames),pf=new Float32Array(frames),lf=new Float32Array(frames),hr=new Float32Array(frames),pr=new Float32Array(frames),lr=new Float32Array(frames),pt=new Float32Array(frames),lt=new Float32Array(frames),energy=new Float32Array(frames),hs=new Float32Array(frames),ps=new Float32Array(frames),ls=new Float32Array(frames),mids=new Float32Array(frames),highs=new Float32Array(frames),prevH=new Float32Array(BINS),prevP=new Float32Array(BINS),prevL=new Float32Array(BINS),scratch=new Float64Array(17),chromas=Array.from({length:Math.ceil(duration/2)},()=>new Float64Array(12));
 const lowMax=Math.floor(250*N/RATE),midMax=Math.floor(2200*N/RATE),minBin=Math.max(1,Math.ceil(48*N/RATE));
 const pc=new Int8Array(BINS);pc.fill(-1);for(let b=minBin;b<=Math.min(BINS-1,Math.floor(4000*N/RATE));b++){let midi=Math.round(69+12*Math.log2((b*RATE/N)/440));pc[b]=(midi%12+12)%12;}
 for(let f=0;f<frames;f++){
  let he=0,pe=0,le=0,me=0,hi=0,hd=0,pd=0,ld=0,hm=0,pm=0,lm=0,block=chromas[Math.min(chromas.length-1,Math.floor(f*HOP/RATE/2))];const off=f*BINS;
  for(let b=minBin;b<BINS;b++){
   const m=mag[off+b];if(m<=1e-10){prevH[b]=prevP[b]=prevL[b]=0;continue;}
   for(let j=0;j<17;j++){let at=reflect(f+j-8,frames);scratch[j]=mag[at*BINS+b]}const h=median(scratch,17);
   for(let j=0;j<9;j++){let at=reflect(b+j-4,BINS);scratch[j]=mag[off+at]}const p=median(scratch,9);
   const hh=h*h,pp=p*p,mask=hh+pp>EPS?hh/(hh+pp):.5,e=m*m,H=e*mask,P=e*(1-mask);
   he+=H;pe+=P;if(b<=lowMax)le+=e;else if(b<=midMax)me+=e;else hi+=e;
   const hv=m*mask,pv=m*(1-mask),lv=b<=lowMax?m:0;
   hd+=Math.max(0,hv-prevH[b]);pd+=Math.max(0,pv-prevP[b]);ld+=Math.max(0,lv-prevL[b]);hm+=hv;pm+=pv;lm+=lv;prevH[b]=hv;prevP[b]=pv;prevL[b]=lv;
   if(pc[b]>=0)block[pc[b]]+=H;
  }
  const total=he+pe;energy[f]=total;hs[f]=total>EPS?he/total:0;ps[f]=total>EPS?pe/total:0;ls[f]=total>EPS?le/total:0;mids[f]=total>EPS?me/total:0;highs[f]=total>EPS?hi/total:0;hf[f]=hd;pf[f]=pd;lf[f]=ld;hr[f]=hm>1e-8?hd/hm:0;pr[f]=pm>1e-8?pd/pm:0;lr[f]=lm>1e-8?ld/lm:0;pt[f]=hm+pm>1e-8?pd/(hm+pm):0;lt[f]=hm+pm>1e-8?ld/(hm+pm):0;
  if(f%128===0)onProgress(.35+.59*f/frames);
 }
 const peak=quantile(energy,.95),quietFloor=Math.max(1e-12,peak*.001),activeIndices=[];for(let i=0;i<frames;i++)if(energy[i]>quietFloor)activeIndices.push(i);
 const quantFlux=x=>quantile(activeIndices.map(i=>x[i]).filter(v=>v>1e-7),.92);const hq=quantFlux(hf),pq=quantFlux(pf),lq=quantFlux(lf);
 const blocks=[],vectors=[],db=activeIndices.map(i=>10*Math.log10(energy[i])),lo=quantile(db,.1),hi=quantile(db,.9),dbScale=Math.max(4,hi-lo);
 for(let start=0;start<duration;start+=2){const a=Math.ceil(start*RATE/HOP),z=Math.min(frames,Math.ceil((start+2)*RATE/HOP));let e=0,h=0,p=0,l=0,m=0,high=0,n=0,hOn=0,pOn=0;for(let i=a;i<z;i++){if(energy[i]<=quietFloor)continue;e+=energy[i];h+=energy[i]*hs[i];p+=energy[i]*ps[i];l+=energy[i]*ls[i];m+=energy[i]*mids[i];high+=energy[i]*highs[i];hOn+=hq>1e-7?clamp(hf[i]/hq):0;pOn+=pq>1e-7?clamp(pf[i]/pq):0;n++}const quiet=n<Math.max(1,(z-a)*.03)||e<=EPS,energyNorm=quiet?0:clamp((10*Math.log10(e/n)-lo)/dbScale);const b={start,end:Math.min(duration,start+2),quiet,energy:energyNorm,harmonic:quiet?0:h/e,percussive:quiet?0:p/e,low:quiet?0:l/e,mid:quiet?0:m/e,high:quiet?0:high/e,harmonicActivity:quiet?0:hOn/n,percussiveActivity:quiet?0:pOn/n};blocks.push(b);const ch=chromas[blocks.length-1],sum=ch.reduce((s,v)=>s+v,0);vectors.push([b.energy,b.harmonic,b.percussive,b.low,b.mid,b.high,b.harmonicActivity,b.percussiveActivity,...Array.from(ch,v=>sum>EPS?v/sum:0)]);}
 // Use local maxima of each positive flux. Group within two hop frames; event
 // times remain independent evidence, never output notes or fill in rhythms.
 const events=[];const peakAt=(a,i)=>a[i]>=a[Math.max(0,i-1)]&&a[i]>a[Math.min(frames-1,i+1)];
 for(let i=1;i<frames-1;i++){
  const t=i*HOP/RATE;if(t>=duration||energy[i]<=quietFloor)continue;const h=hq>1e-7?clamp(hf[i]/hq):0,p=pq>1e-7?clamp(pf[i]/pq):0,l=lq>1e-7?clamp(lf[i]/lq):0;const hValid=hs[i]>=.12&&hr[i]>=.035,pValid=(ps[i]>=.12||pt[i]>=.025)&&pr[i]>=.06,lValid=(ls[i]>=.035||lt[i]>=.02)&&lr[i]>=.06;if(!(h>=.28&&hValid&&peakAt(hf,i)||p>=.28&&pValid&&peakAt(pf,i)||l>=.38&&lValid&&peakAt(lf,i)))continue;
  const eh=hValid?h:0,ep=pValid?p:0,el=lValid?l:0;const event={t,harmonic:eh,percussive:ep,low:el,harmonicRatio:hs[i],percussiveRatio:ps[i],support:Math.max(eh,ep,el)};
  const prior=events.at(-1);if(prior&&t-prior.t<=2*HOP/RATE+.000001){if(event.support>prior.support)events[events.length-1]=event;continue;}events.push(event);
 }
 const structure=aggregateStructure(blocks,vectors);onProgress(1);
 let total=0,harmonic=0,percussive=0,low=0;for(let i of activeIndices){total+=energy[i];harmonic+=energy[i]*hs[i];percussive+=energy[i]*ps[i];low+=energy[i]*ls[i]}
 return {schema:'orbit-role-evidence-v2',duration,blocks,events,structure,summary:{activeFrames:activeIndices.length,frames,harmonic:total>EPS?harmonic/total:0,percussive:total>EPS?percussive/total:0,low:total>EPS?low/total:0,uncalibrated:true}};
}
if(typeof module!=='undefined'&&module.exports)module.exports={analyzeRole};else root.onmessage=e=>{try{const result=analyzeRole(e.data?.pcm,value=>root.postMessage({type:'progress',value}));root.postMessage({type:'done',...result})}catch(err){root.postMessage({type:'error',message:String(err.message||err)})}};
})(typeof self!=='undefined'?self:globalThis);
