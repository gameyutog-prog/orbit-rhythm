const assert=require('node:assert/strict');
// 13779: local cadence is measured only inside an isolated observed ribbon.
// It is a tick period, not necessarily the musical BPM. Never use it to
// synthesize new notes or overwrite a user BPM; missing OCR breaks a run.
function comboCadence13780(data,list,scopes,bpm,ticks=2){
 const out=[];if(!Array.isArray(data?.events)||!Array.isArray(list)||list.length>16000||!Array.isArray(scopes))return out;
 const rr=list.filter(q=>q&&Number.isFinite(q.time)&&Number.isFinite(q.d)&&q.d>=0).sort((a,b)=>a.time-b.time),prefix=[];
 for(let i=0;i<rr.length;i++)prefix[i]=Math.max(i?prefix[i-1]:-Infinity,rr[i].time+rr[i].d);
 const ev=data.events.filter(e=>Number.isFinite(e.from)&&Number.isFinite(e.to)&&e.to>=e.from&&e.delta>0).sort((a,b)=>a.from-b.from);
 const lower=(arr,t,fn)=>{let l=0,r=arr.length;while(l<r){const m=(l+r)>>1;if(fn(arr[m])<t)l=m+1;else r=m;}return l;};
 const med=a=>{const z=[...a].sort((a,b)=>a-b);return (z[(z.length-1)>>1]+z[z.length>>1])/2;};
 const rs=(data.readings||[]).filter(r=>Number.isFinite(r.time)&&Number.isSafeInteger(r.value)&&r.confidence>=.85).sort((a,b)=>a.time-b.time);
 function corroborated(e){
  if(e.confidence>=.90)return 'strict';
  if(e.confidence<.85||!Number.isInteger(e.segment))return null;
  const i=lower(rs,e.from+.000001,r=>r.time)-1,j=lower(rs,e.to-.000001,r=>r.time),l=rs[i],r=rs[j];
  if(!l||!r||e.from-l.time>.035||r.time-e.to>.035||l.segment!==e.segment||r.segment!==e.segment||r.value-l.value!==1)return null;
  // At least two accepted same-value readings on both sides, close to
  // the event; a low-confidence single observation cannot start a run.
  const ll=rs[i-1],rr=rs[j+1];
  if(!ll||!rr||l.time-ll.time>.075||rr.time-r.time>.075||ll.segment!==e.segment||rr.segment!==e.segment||ll.value!==l.value||rr.value!==r.value)return null;
  return 'corroborated';
 }
 const step=Number.isFinite(bpm)&&bpm>=30&&bpm<=400?60/(bpm*([1,2,4].includes(ticks)?ticks:2)):null;
 let work=0;
 for(let i=0;i<rr.length;i++){
  const q=rr[i];if(q.d<1.1||q.d>60||q.guideOnly316||q.selected===false||!['hold','goldHold','tailFlick','goldTailFlick'].includes(q.type)||q.visual224?.ambiguous||q.visual224?.choices232?.length)continue;
  const a=q.time+.17,b=q.time+q.d-.17;
  if(!scopes.some(s=>a>=s.start&&b<=s.end))continue;
  // An overlapping other candidate could account for the same combo events.
  if(i>0&&prefix[i-1]>=a-.06||rr[i+1]&&rr[i+1].time<=b+.06)continue;
  let run=[],lowerCount=0;
  function flush(){
   if(run.length<(lowerCount?9:6)){run=[];lowerCount=0;return;}
   const gaps=[];for(let j=1;j<run.length;j++)gaps.push(run[j]-run[j-1]);
   const period=(run.at(-1)-run[0])/gaps.length,mad=med(gaps.map(v=>Math.abs(v-period))),max=Math.max(...gaps.map(v=>Math.abs(v-period)));
   // Frame resolution sets a floor on the jitter margin.
   if(period>=.071&&period<=1.0&&mad<=Math.max(.014,.08*period)&&max<=Math.max(.035,.18*period)&&out.length<120){
    out.push({q,from:run[0],to:run.at(-1),period,mad,max,intervals:gaps.length,corroborated:lowerCount,declared:step,disagrees:step!==null&&Math.abs(period-step)>Math.max(.040,.18*step),notGroundTruth:true});
   }
   run=[];lowerCount=0;
  }
  let segment=null,last=-Infinity;
  for(let j=lower(ev,a,e=>e.from);j<ev.length&&ev[j].to<=b;j++){
   if(++work>160000)return out;
   const e=ev[j],t=(e.from+e.to)/2;
   const proof=corroborated(e);
   if(e.delta!==1||!proof||!Number.isInteger(e.segment)||e.to-e.from>.075||!Number.isFinite(e.confidence)){flush();segment=null;last=-Infinity;continue;}
   if(segment!==null&&(e.segment!==segment||t-last<.065||t-last>1.0))flush();
   segment=e.segment;last=t;run.push(t);lowerCount+=+(proof==='corroborated');
  }
  flush();
 }
 return out;
}

// Cadence disagrees with the configured BPM only inside its observed
// isolated candidate's span. This is a reason to withhold count inference,
// not to change BPM or claim that missed notes do not exist.
function cadenceConflict13780(cadence,from,to){
 if(!Number.isFinite(from)||!Number.isFinite(to)||from>to)return null;
 return cadence.find(m=>m.disagrees&&Number.isFinite(m.q?.time)&&m.q.d>0&&from>=m.q.time-.025&&to<=m.q.time+m.q.d+.025)||null;
}

const hold=(t,d=3,extra={})=>({time:t,d,type:'hold',selected:true,...extra});
const ev=(start,n,step,extra={})=>Array.from({length:n},(_,i)=>({from:start+i*step-.008,to:start+i*step+.008,delta:1,segment:0,confidence:.97,...extra}));
const scope=[{start:0,end:12}],check=(events,rows,bpm=120)=>comboCadence13780({events},rows,scope,bpm);
let r=check(ev(1.25,9,.25),[hold(1)]);assert.equal(r.length,1);assert.ok(Math.abs(r[0].period-.25)<1e-9);assert.equal(r[0].disagrees,false);
r=check(ev(1.25,12,1/6),[hold(1)]);assert.equal(r.length,1);assert.equal(r[0].disagrees,true);
assert.equal(check(ev(1.25,9,.25),[hold(1)],0)[0].declared,null);
assert.equal(check(ev(1.25,5,.25),[hold(1)]).length,0);
assert.equal(check(ev(1.25,9,.25,{delta:2}),[hold(1)]).length,0);
assert.equal(check(ev(1.25,9,.25,{confidence:.89}),[hold(1)]).length,0);
assert.equal(check(ev(1.25,9,.25),[hold(1),{time:2,d:0,type:'tap'}]).length,0);
assert.equal(check(ev(1.25,9,.25),[hold(1),{time:.8,d:.5,type:'unknown',selected:false}]).length,0);
assert.equal(check(ev(1.25,9,.25),[hold(1,3,{guideOnly316:true})]).length,0);
assert.equal(check(ev(1.25,9,.25),[hold(1,3,{selected:false})]).length,0);
assert.equal(check(ev(1.25,9,.25).map((e,i)=>i===4?{...e,from:e.from-.07}:e),[hold(1)]).length,0);
assert.equal(check(ev(1.25,9,.25).map((e,i)=>({...e,segment:i<5?0:1})),[hold(1)]).length,0);
assert.equal(check(ev(1.25,9,.25).map((e,i)=>({...e,from:e.from+(i%2)*.08,to:e.to+(i%2)*.08})),[hold(1)]).length,0);
assert.equal(check([...ev(1.25,9,.25),...ev(5.25,12,1/6)],[hold(1),hold(5)]).length,2);

const weak=ev(1.25,12,1/6,{confidence:.86});
const readings=Array.from({length:120},(_,i)=>{const t=1+i/30;return {time:t,value:10+weak.filter(e=>e.to<=t+.02).length,segment:0,confidence:.87};});
// Construct exactly bracketed stable anchor pairs for the weak events.
const exact=[];for(const [i,e] of weak.entries()){exact.push({time:e.from-.03,value:10+i,segment:0,confidence:.86},{time:e.from,value:10+i,segment:0,confidence:.86},{time:e.to,value:11+i,segment:0,confidence:.86},{time:e.to+.03,value:11+i,segment:0,confidence:.86});}
let recovered=comboCadence13780({events:weak,readings:exact},[hold(1)],scope,120);
assert.equal(recovered.length,1);assert.equal(recovered[0].corroborated,12);assert.ok(Math.abs(recovered[0].period-1/6)<1e-9);assert.equal(recovered[0].disagrees,true);
assert.equal(comboCadence13780({events:weak,readings:[]},[hold(1)],scope,120).length,0);
assert.equal(comboCadence13780({events:weak.slice(0,8),readings:exact},[hold(1)],scope,120).length,0);
assert.equal(comboCadence13780({events:weak,readings:exact.filter((x,i)=>i%4!==0&&i%4!==3)},[hold(1)],scope,120).length,0);
assert.equal(comboCadence13780({events:weak.map(e=>({...e,confidence:.84})),readings:exact},[hold(1)],scope,120).length,0);
assert.equal(comboCadence13780({events:weak,readings:exact.map(x=>({...x,segment:1}))},[hold(1)],scope,120).length,0);
assert.ok(cadenceConflict13780(recovered,1.2,3.8));assert.equal(cadenceConflict13780(recovered,.8,3.8),null);assert.equal(cadenceConflict13780(recovered,3.8,4.2),null);
assert.equal(cadenceConflict13780(recovered,3.5,3.2),null);
console.log('25 cadence/corroboration/conflict guards PASS');
