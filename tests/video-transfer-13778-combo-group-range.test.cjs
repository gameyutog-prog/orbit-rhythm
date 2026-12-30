const assert=require('node:assert/strict');
// 13778: compare cumulative combo changes in complete, independently
// bracketed groups of selected candidates. Per-event upper bounds alone can
// miss reused endpoints or fragmented holds. This is a conditional estimate
// at the declared BPM, not source note ground truth.
function comboGroupRange13778(data,list,scopes,bpm,options={}){
 const out=[],step=Number.isFinite(bpm)&&bpm>=30&&bpm<=400?60/(bpm*([1,2,4].includes(options.ticks)?options.ticks:2)):0,pad=[.05,.10,.15,.20].includes(options.pad)?options.pad:.10;
 if(!Array.isArray(list)||list.length>16000||!Array.isArray(data?.readings)||!Array.isArray(scopes))return {out,checked:0,withheld:0};
 const allowed=new Set(['tap','gold','flick','goldFlick','trace','goldTrace','traceFlick','goldTraceFlick','hold','goldHold','tailFlick','goldTailFlick']);
 const rows=list.filter(q=>q&&q.selected!==false&&!q.guideOnly316&&Number.isFinite(q.time)&&Number.isFinite(q.d)&&q.d>=0).sort((a,b)=>a.time-b.time);
 const reads=data.readings.filter(r=>Number.isFinite(r.time)&&Number.isSafeInteger(r.value)&&Number.isFinite(r.confidence)&&r.confidence>=.88).sort((a,b)=>a.time-b.time);
 const lower=t=>{let l=0,r=reads.length;while(l<r){const m=(l+r)>>1;if(reads[m].time<t)l=m+1;else r=m;}return l;};
 const groups=[];let group=null,checked=0,withheld=0;
 for(const q of rows){if(!group||q.time-group.end>2*pad+.14){group={start:q.time,end:q.time+q.d,rows:[q]};groups.push(group);}else{group.end=Math.max(group.end,q.time+q.d);group.rows.push(q);}}
 for(let index=0;index<groups.length;index++){const g=groups[index];
  if(g.rows.length>1000||g.end-g.start>45||g.rows.length===1&&g.rows[0].d===0){withheld++;continue;}
  const a=g.start-pad,b=g.end+pad;
  if(!scopes.some(s=>a>=s.start&&b<=s.end)){withheld++;continue;}
  const i=lower(a)-1,j=lower(b),L=reads[i],R=reads[j];
  if(!L||!R||j<=i||a-L.time>.10||R.time-b>.10||!Number.isInteger(L.segment)||L.segment!==R.segment){withheld++;continue;}
  let good=true;
  for(let k=i+1;k<=j;k++)if(reads[k].segment!==L.segment||reads[k].time-reads[k-1].time>.12||reads[k].value<reads[k-1].value){good=false;break;}
  // Do not let an adjacent group's note enter either observed margin.
  const prev=groups[index-1],next=groups[index+1];
  if(!good||prev&&prev.end>=L.time||next&&next.start<=R.time){withheld++;continue;}
  let min=0,max=0,holds=0;
  for(const q of g.rows){
   if(!allowed.has(q.type)||q.visual224?.ambiguous||q.visual224?.choices232?.length||q.passiveConfirmed1944||q.d>0&&!/hold|tailflick/i.test(q.type)){good=false;break;}
   if(!q.d){min++;max++;continue;}
   holds++;
   const t=q.holdTicks;
   if(Array.isArray(t)&&t.length<=16000&&t.every((x,k)=>Number.isFinite(x)&&x>0&&x<q.d&&(!k||x>t[k-1]))){min+=2+t.length;max+=2+t.length;}
   else if(t!==undefined||!step){good=false;break;}
   else{const n=q.d/step;min+=2+Math.max(0,Math.ceil(n-1e-6)-1);max+=2+Math.max(0,Math.ceil(n+1e-6));}
  }
  if(!good){withheld++;continue;}
  const observed=R.value-L.value;checked++;
  if((observed<min||observed>max)&&out.length<100)out.push({from:g.start,to:g.end,observed,min,max,holds,kind:observed<min?'excess':'omission',notGroundTruth:true});
 }
 return {out,checked,withheld,truncated:out.length===100};
}

const q=(time,d=0,type=d?'hold':'tap',extra={})=>({time,d,type,selected:true,...extra});
const mk=(ts,cut=null,options={})=>({readings:Array.from({length:480},(_,i)=>{let t=i/60;return {time:t,value:10+ts.filter(x=>x<=t).length,segment:cut!==null&&t>=cut?1:0,confidence:options.low&&t>=options.low[0]&&t<=options.low[1]?.4:.99};})});
const scope=[{start:0,end:8}];const audit=(ts,rows,bpm=120,opts={},s=scope)=>comboGroupRange13778(mk(ts),rows,s,bpm,opts);
const events=[4.05,4.30,4.55,4.80,5.05,5.30,5.45];
const rows=[q(4.05,.69),q(4.86,.60)];
let r=audit(events,rows);assert.equal(r.checked,1);assert.equal(r.out.length,1);assert.deepEqual([r.out[0].observed,r.out[0].min,r.out[0].kind],[7,8,'excess']);
assert.equal(audit(events,[q(4.05,1.40)]).out.length,0);
assert.equal(audit(events,rows,0).checked,0);
assert.equal(audit(events,[...rows,q(4.65,.2,'unknown')]).checked,0);
assert.equal(audit(events,[...rows,q(4.1,1,'unknown',{selected:false})]).out.length,1);
assert.equal(audit(events,[...rows,q(4.1,1,'hold',{guideOnly316:true})]).out.length,1);
assert.equal(audit(events,[q(4.05,.69,'hold',{passiveConfirmed1944:true}),rows[1]]).checked,0);
assert.equal(audit(events,[q(4.05,.69,'hold',{visual224:{ambiguous:true}}),rows[1]]).checked,0);
assert.equal(audit(events,[q(4.05,.69,'hold',{holdTicks:[.25]}),q(4.86,.6,'hold',{holdTicks:[.25,.5]})],0).out.length,0);
assert.equal(audit(events,[q(4.05,.69,'hold',{holdTicks:[.25,.25]}),rows[1]]).checked,0);
assert.equal(audit(events,rows,120,{},[{start:4,end:6}]).checked,0);
assert.equal(comboGroupRange13778(mk(events,4.5),rows,scope,120).checked,0);
assert.equal(comboGroupRange13778(mk(events,null,{low:[4.5,4.8]}),rows,scope,120).checked,0);
assert.equal(audit([1,1.1,1.2],[q(1),q(1.2)],0).out[0].kind,'omission');
assert.equal(audit([1,1.1],[q(1),q(1.1)],0).out.length,0);
assert.equal(audit([1,1.5],[q(1),q(1.5)],0).checked,0);
const snap=JSON.stringify(rows);for(let i=0;i<1000;i++)audit(events,rows);assert.equal(JSON.stringify(rows),snap);
console.log('17 cumulative range checks +1000 immutable repeats PASS');
