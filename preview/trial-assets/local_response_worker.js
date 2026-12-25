// Independent local harmonic attack analysis, using an original short FFT.
// No audio/pitch sequence is saved. A result describes one measured existing head.
(function(root){'use strict';
const RATE=22050,N=4096,WIN=1536,BINS=N/2+1,EPS=1e-12;
const rev=new Uint16Array(N),cr=new Float64Array(N/2),ci=new Float64Array(N/2),win=new Float64Array(WIN);
for(let i=0;i<N;i++){let n=i,r=0;for(let j=0;j<12;j++){r=(r<<1)|(n&1);n>>=1;}rev[i]=r;}
for(let i=0;i<N/2;i++){cr[i]=Math.cos(-2*Math.PI*i/N);ci[i]=Math.sin(-2*Math.PI*i/N);}
let wsum=0;for(let i=0;i<WIN;i++){win[i]=.5-.5*Math.cos(2*Math.PI*i/(WIN-1));wsum+=win[i];}
const hz=b=>b*RATE/N,bin=f=>f*N/RATE,midi=f=>69+12*Math.log2(f/440),ratio=(a,b)=>a/Math.max(EPS,b);
function makeHarmonicAttackAnalyzer(pcm,rate=RATE){
 if(!(pcm instanceof Float32Array)||rate!==RATE||pcm.length<RATE/2||pcm.length>RATE*300)throw Error('Invalid mono 22.05kHz PCM');
 const re=new Float64Array(N),im=new Float64Array(N),three=Array.from({length:3},()=>new Float64Array(BINS));
 function spectrum(t,out){
  re.fill(0);im.fill(0);const start=Math.round(t*rate-WIN/2);
  if(start<0||start+WIN>pcm.length)return false;
  for(let i=0;i<WIN;i++){const x=pcm[start+i];if(!Number.isFinite(x))return false;re[rev[i]]=x*win[i];}
  for(let len=2;len<=N;len*=2){const h=len/2,step=N/len;for(let a=0;a<N;a+=len)for(let j=0;j<h;j++){const b=a+j,c=b+h,k=j*step,u=cr[k]*re[c]-ci[k]*im[c],v=cr[k]*im[c]+ci[k]*re[c];re[c]=re[b]-u;im[c]=im[b]-v;re[b]+=u;im[b]+=v;}}
  for(let b=0;b<BINS;b++)out[b]=2*Math.hypot(re[b],im[b])/wsum;
  return true;
 }
 return function scan(t){
  if(!Number.isFinite(t)||t<.095||t+.12>pcm.length/rate)return null;
  const [pre,post,late]=three;
  if(!spectrum(t-.058,pre)||!spectrum(t+.038,post)||!spectrum(t+.078,late))return null;
  const flux=b=>Math.max(0,Math.min(post[b],late[b])-.70*pre[b]);
  // Local maxima in stable post-attack positive spectral increase. Interpolated
  // from the stable spectra, not from MIDI bins. Disallow broadband-only changes.
  const ps=[];let total=0,peak=0;
  const lo=Math.ceil(bin(95)),hi=Math.floor(bin(5200));
  for(let b=lo;b<=hi;b++){
   const d=flux(b);total+=d*d;peak=Math.max(peak,d);
   if(d<.0025||d<flux(b-1)||d<=flux(b+1)||ratio(Math.min(post[b],late[b]),pre[b])<1.45)continue;
   let a=Math.log(flux(b-1)+EPS),c=Math.log(d+EPS),e=Math.log(flux(b+1)+EPS),den=a-2*c+e;
   let delta=den<0?Math.max(-.5,Math.min(.5,.5*(a-e)/den)):0;
   const f=hz(b+delta),stability=Math.min(post[b],late[b])/Math.max(EPS,post[b],late[b]);
   if(stability<.42)continue;
   // One neighboring-band contrast, broad noise peaks do not form tone lines.
   const side=(flux(Math.max(lo,b-7))+flux(Math.min(hi,b+7)))/2;
   if(side>d*.52)continue;
   ps.push({f,v:d,b,stability});
  }
  if(peak<.008||total<1e-5||!ps.length)return null;
  ps.sort((a,b)=>b.v-a.v);const top=ps.slice(0,28);
  const families=[];
  for(const p of top){
   if(p.f<110||p.f>1500||p.v<peak*.13)continue;
   const partials=[p];let power=p.v*p.v;
   for(let h=2;h<=5;h++){
    const expect=p.f*h;let q=top.filter(x=>Math.abs(x.f-expect)<=Math.max(6,expect*.018)).sort((a,b)=>b.v-a.v)[0];
    if(q&&q.v>=p.v*.11){partials.push(q);power+=q.v*q.v;}
   }
   const score=Math.sqrt(power)*(1+.07*(partials.length-1));
   families.push({f:p.f,v:p.v,score,partials,power,stability:p.stability});
  }
  if(!families.length)return null;families.sort((a,b)=>b.score-a.score);
  const a=families[0],unrelated=families.find(b=>b!==a&&!a.partials.includes(top.find(x=>x.f===b.f))&&Math.abs(b.f/a.f-1)>.035);
  // Reject unresolvable simultaneous new pitches; an octave may be a harmonic
  // family only when its measured line belongs to the chosen lower fundamental.
  if(unrelated&&unrelated.score>=a.score*.66)return null;
  const tonalShare=a.power/Math.max(EPS,total);
  const m=midi(a.f),note=Math.round(m),cents=(m-note)*100;
  if(note<45||note>90||tonalShare<.095||Math.abs(cents)>47||a.stability<.45)return null;
  const margin=unrelated?1-unrelated.score/a.score:1;
  const confidence=Math.min(.99,.32+.28*Math.min(1,tonalShare/.24)+.25*margin+.14*a.stability);
  return {midi:note,confidence,cents,tonalShare,margin,partials:a.partials.length,uncalibrated:true};
 };
}
root.makeHarmonicAttackAnalyzer=makeHarmonicAttackAnalyzer;
})(typeof self!=='undefined'?self:globalThis);

// Independent targeted rise/decay measurements at already measured heads.
// Diagnostic signal classes, not identified singer or drum instruments.
function makeLocalResponseProbe(pcm,makeHarmonicAnalyzer,rate=22050){
 if(!(pcm instanceof Float32Array)||rate!==22050||typeof makeHarmonicAnalyzer!=='function')throw Error('invalid input');
 const pitch=makeHarmonicAnalyzer(pcm),hop=Math.round(rate*.002),med=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
 return function at(t){
  if(!Number.isFinite(t)||t<.05||t+.12>pcm.length/rate)return null;
  const center=Math.round(t*rate),env=[];
  for(let k=-19;k<=45;k++){let x=0,d=0;const pos=center+k*hop;
   for(let i=pos;i<pos+hop;i++){const p=pcm[i],v=p-pcm[i-1];if(!Number.isFinite(p)||!Number.isFinite(v))return null;x+=p*p;d+=v*v;}
   env.push({t:k*.002,x:x/hop,d:d/hop});
  }
  const pre=env.slice(0,11),search=env.filter(q=>q.t>=-.018&&q.t<=.025);
  const base=med(pre.map(q=>q.x)),edge=med(pre.map(q=>q.d)),mad=med(pre.map(q=>Math.abs(q.x-base))),emad=med(pre.map(q=>Math.abs(q.d-edge)));
  const peak=search.reduce((a,b)=>b.x>a.x?b:a),edgePeak=search.reduce((a,b)=>b.d>a.d?b:a);
  const lift=Math.max(0,peak.x-base),edgeLift=Math.max(0,edgePeak.d-edge);
  const early=search.find(q=>q.x>=base+Math.max(lift*.17,mad*5,base*.25,1e-7));
  if(!early||lift<Math.max(7*mad,base*.4,2e-6))return null;
  const p=pitch(t),late=med(env.filter(q=>q.t>=.046&&q.t<=.082).map(q=>q.x)),decay=(late-base)/Math.max(1e-9,lift);
  const harmonic=!!p&&p.confidence>=.82&&p.tonalShare>=.12&&p.margin>=.4;
  const percussive=edgeLift>=Math.max(emad*7,edge*.65,1e-6)&&edgeLift/Math.max(1e-9,lift)>=.45&&decay<=.32&&Math.abs(peak.t-edgePeak.t)<=.018;
  if(harmonic===percussive)return null; // both or neither are ambiguous.
  return {kind:harmonic?'lead':'beat',raw:Math.sqrt(lift),confidence:harmonic?p.confidence:Math.min(.99,.72+.08*Math.min(1,edgeLift/Math.max(1e-9,lift))+.10*(1-Math.max(0,decay))),uncalibrated:true};
 };
}

self.onmessage=e=>{try{
 const {pcm,heads}=e.data??{};if(!(pcm instanceof Float32Array)||pcm.length<11025||pcm.length>6615000||!pcm.every(Number.isFinite)||!Array.isArray(heads)||heads.length>16000||heads.some((t,i)=>!Number.isFinite(t)||t<0||t>=pcm.length/22050||(i&&t<=heads[i-1])))throw Error('Invalid local response input');
 const probe=makeLocalResponseProbe(pcm,makeHarmonicAttackAnalyzer),events=[];for(let i=0;i<heads.length;i++){const t=heads[i],r=probe(t);if(r&&r.confidence>=.82)events.push({t,kind:r.kind,raw:r.raw,confidence:r.confidence});if(i%24===0)self.postMessage({type:'progress',value:i/Math.max(1,heads.length)})}
 self.postMessage({type:'done',schema:'orbit-local-response-v1',duration:pcm.length/22050,headCount:heads.length,events,uncalibrated:true});
}catch(err){self.postMessage({type:'error',message:String(err.message||err)})}};
