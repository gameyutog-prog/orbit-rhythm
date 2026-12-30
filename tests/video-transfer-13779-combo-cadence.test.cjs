const assert=require('node:assert/strict');
// 13779: local cadence is measured only inside an isolated observed ribbon.
// It is a tick period, not necessarily the musical BPM. Never use it to
// synthesize new notes or overwrite a user BPM; missing OCR breaks a run.
function comboCadence13779(data,list,scopes,bpm,ticks=2){
 const out=[];if(!Array.isArray(data?.events)||!Array.isArray(list)||list.length>16000||!Array.isArray(scopes))return out;
 const rr=list.filter(q=>q&&Number.isFinite(q.time)&&Number.isFinite(q.d)&&q.d>=0).sort((a,b)=>a.time-b.time),prefix=[];
 for(let i=0;i<rr.length;i++)prefix[i]=Math.max(i?prefix[i-1]:-Infinity,rr[i].time+rr[i].d);
 const ev=data.events.filter(e=>Number.isFinite(e.from)&&Number.isFinite(e.to)&&e.to>=e.from&&e.delta>0).sort((a,b)=>a.from-b.from);
 const lower=(arr,t,fn)=>{let l=0,r=arr.length;while(l<r){const m=(l+r)>>1;if(fn(arr[m])<t)l=m+1;else r=m;}return l;};
 const med=a=>{const z=[...a].sort((a,b)=>a-b);return (z[(z.length-1)>>1]+z[z.length>>1])/2;};
 const step=Number.isFinite(bpm)&&bpm>=30&&bpm<=400?60/(bpm*([1,2,4].includes(ticks)?ticks:2)):null;
 let work=0;
 for(let i=0;i<rr.length;i++){
  const q=rr[i];if(q.d<1.1||q.d>60||q.guideOnly316||q.selected===false||!['hold','goldHold','tailFlick','goldTailFlick'].includes(q.type)||q.visual224?.ambiguous||q.visual224?.choices232?.length)continue;
  const a=q.time+.17,b=q.time+q.d-.17;
  if(!scopes.some(s=>a>=s.start&&b<=s.end))continue;
  // An overlapping other candidate could account for the same combo events.
  if(i>0&&prefix[i-1]>=a-.06||rr[i+1]&&rr[i+1].time<=b+.06)continue;
  let run=[];
  function flush(){
   if(run.length<6){run=[];return;}
   const gaps=[];for(let j=1;j<run.length;j++)gaps.push(run[j]-run[j-1]);
   const period=med(gaps),mad=med(gaps.map(v=>Math.abs(v-period))),max=Math.max(...gaps.map(v=>Math.abs(v-period)));
   // Frame resolution sets a floor on the jitter margin.
   if(period>=.071&&period<=1.0&&mad<=Math.max(.014,.08*period)&&max<=Math.max(.035,.18*period)&&out.length<120){
    out.push({q,from:run[0],to:run.at(-1),period,mad,max,intervals:gaps.length,declared:step,disagrees:step!==null&&Math.abs(period-step)>Math.max(.040,.18*step),notGroundTruth:true});
   }
   run=[];
  }
  let segment=null,last=-Infinity;
  for(let j=lower(ev,a,e=>e.from);j<ev.length&&ev[j].to<=b;j++){
   if(++work>160000)return out;
   const e=ev[j],t=(e.from+e.to)/2;
   if(e.delta!==1||e.confidence<.90||!Number.isInteger(e.segment)||e.to-e.from>.075||!Number.isFinite(e.confidence)){flush();segment=null;last=-Infinity;continue;}
   if(segment!==null&&(e.segment!==segment||t-last<.065||t-last>1.0))flush();
   segment=e.segment;last=t;run.push(t);
  }
  flush();
 }
 return out;
}

const hold=(t,d=3,extra={})=>({time:t,d,type:'hold',selected:true,...extra});
const ev=(start,n,step,extra={})=>Array.from({length:n},(_,i)=>({from:start+i*step-.008,to:start+i*step+.008,delta:1,segment:0,confidence:.97,...extra}));
const scope=[{start:0,end:12}],check=(events,rows,bpm=120)=>comboCadence13779({events},rows,scope,bpm);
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
console.log('14 cadence isolation/uncertainty checks PASS');
