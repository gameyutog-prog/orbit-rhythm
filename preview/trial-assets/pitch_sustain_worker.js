(function(root){
'use strict';
// Resolve false re-attacks in a polyphonic pitch estimate using independent
// narrowband continuity. All sound/estimates stay in the current session.
function sustainEvidence(pcm,events,rate=22050){
 if(!(pcm instanceof Float32Array)||rate!==22050||pcm.length<1024||pcm.length>rate*300||!Array.isArray(events)||events.length>60000)throw Error('invalid sustain input');
 if(!pcm.every(Number.isFinite))throw Error('nonfinite audio');const duration=pcm.length/rate;
 const valid=e=>e&&Number.isFinite(e.t)&&Number.isFinite(e.end)&&e.t>=0&&e.end>e.t&&e.end<=duration+.002&&Number.isInteger(e.midi)&&e.midi>=40&&e.midi<=96&&Number.isFinite(e.confidence)&&e.confidence>=.30&&e.confidence<=1&&typeof e.endReliable==='boolean';
 const byPitch=new Map();for(const e of events.filter(valid)){if(!byPitch.has(e.midi))byPitch.set(e.midi,[]);byPitch.get(e.midi).push(e);}
 const chain=[];
 for(const [midi,all] of byPitch){
  let run=[],runEnd=-1;const finish=()=>{if(run.length<2||runEnd-run[0].t>3.2)return;const start=run[0].t,end=runEnd,conf=run.map(e=>e.confidence).sort((a,b)=>a-b),last=run.reduce((a,b)=>a.end>b.end?a:b);if(last.endReliable&&end-start>=.58&&end-start<=3.2&&conf[conf.length>>1]>=.41&&start>=.10&&end<=duration-.10)chain.push({midi,start,end,run:[...run],confidence:conf[conf.length>>1]});};
  for(const e of all.sort((a,b)=>a.t-b.t||a.end-b.end)){if(run.length&&e.t>runEnd+.065){finish();run=[];runEnd=-1;}run.push(e);runEnd=Math.max(runEnd,e.end);}finish();
 }
 chain.sort((a,b)=>b.confidence-a.confidence||b.end-b.start-(a.end-a.start)||a.start-b.start);
 const tested=chain.slice(0,240),cache=new Map(),accepted=[];
 const median=a=>a.length?[...a].sort((x,y)=>x-y)[a.length>>1]:0;
 const frame=(midi,t)=>{
  const key=midi+':'+Math.round(t*1000);if(cache.has(key))return cache.get(key);
  const f=440*2**((midi-69)/12),n=Math.round(rate*(midi<52?.09:.065)),first=Math.round(t*rate-n/2);let energy=0,sumw=0;
  const coeff=[-.36,0,.36].map(x=>2*Math.cos(2*Math.PI*f*2**(x/12)/rate)),a=[0,0,0],b=[0,0,0];
  for(let i=0;i<n;i++){const w=.5-.5*Math.cos(2*Math.PI*i/(n-1)),x=(pcm[first+i]||0)*w;energy+=x*x;sumw+=w;for(let j=0;j<3;j++){const y=x+coeff[j]*a[j]-b[j];b[j]=a[j];a[j]=y;}}
  const amp=2*Math.sqrt(Math.max(0,...a.map((v,j)=>v*v+b[j]*b[j]-coeff[j]*v*b[j])))/Math.max(1,sumw),rms=Math.sqrt(energy/n),out={amp,ratio:amp/Math.max(.0001,2*rms)};cache.set(key,out);return out;
 };
 for(const c of tested){
  const {midi,start,end,run}=c;
  const inside=[];for(let t=start+.08;t<=end-.08;t+=.045)inside.push(frame(midi,t));
  if(inside.length<8)continue;
  const level=median(inside.map(x=>x.amp));if(level<.008||median(inside.map(x=>x.ratio))<.12)continue;
  if(inside.filter(x=>x.amp>=level*.42).length/inside.length<.9)continue;
  const prior=frame(midi,start-.08),after=frame(midi,end+.08);if(prior.amp>level*.62||after.amp>level*.62)continue;
  // Every inferred re-attack must bridge with no true narrowband break or
  // pronounced re-articulation. Even a single missing join rejects the chain.
  let all=true;for(let i=1;i<run.length;i++){
   const t=run[i].t,flock=[frame(midi,t-.055),frame(midi,t-.02),frame(midi,t+.02),frame(midi,t+.055)].map(x=>x.amp);
   if(Math.min(...flock)<level*.47||Math.max(...flock)>Math.max(.013,Math.min(...flock))*1.9){all=false;break}
  }
  if(!all)continue;
  accepted.push({t:start,end,confidence:c.confidence,midi,endReliable:true,continuityVerified:true,fragments:run.length});
 }
 return {schema:'orbit-sustain-evidence-v1',duration,events:accepted,summary:{chains:chain.length,tested:tested.length,merged:accepted.length,uncalibrated:true}};
}
if(typeof module!=='undefined'&&module.exports)module.exports={sustainEvidence};
else root.onmessage=e=>{try{const out=sustainEvidence(e.data.pcm,e.data.events);root.postMessage({type:'done',...out});}catch(err){root.postMessage({type:'error',message:String(err.message||err)});}};
})(typeof self!=='undefined'?self:globalThis);
