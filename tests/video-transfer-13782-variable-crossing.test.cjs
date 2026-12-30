const assert=require('node:assert/strict');
function guideShape316(q,u){
 u=Math.max(0,Math.min(1,u));const p=q.ribbonPath;
 if(Array.isArray(p)&&p.length>=2){let i=1;while(i<p.length-1&&p[i].u<u)i++;const a=p[i-1],b=p[i],f=Math.max(0,Math.min(1,(u-a.u)/Math.max(1e-7,b.u-a.u)));return {x:a.x+(b.x-a.x)*f,w:a.w+(b.w-a.w)*f};}
 return {x:q.x+(q.dx||0)*(.5-.5*Math.cos(Math.PI*u)),w:q.w};
}
function guideFingerprint316(q){return JSON.stringify([q.time,q.x,q.w,q.d,q.dx,q.type,q.ribbonPath||null]);}

function guideOccluders317(q,rows){
 if(!Array.isArray(rows)||rows.length>16000)return [];
 const start=q.time-.13,end=q.time+q.d+.13;
 return rows.filter(n=>n!==q&&n&&Number.isFinite(n.time)&&Number.isFinite(n.d)&&n.d>=0&&n.x>=0&&n.w>0&&n.x+n.w<=12&&
  (n.selected!==false||n.guideOnly316===true||n.guideSweep316===true)&&n.time<=end&&n.time+n.d>=start);
}
function occludedLane317(lane,at,occluders){
 for(const n of occluders){
  const arrow=typeof n.type==='string'&&/flick/i.test(n.type);if(at<n.time-.035||at>n.time+n.d+(arrow?.11:.035))continue;
  // Flick arrows may occupy time after the judged cap, but exact arrow
  // time is not a new note. Exclude nearby projected arrow lane as well.
  const p=guideShape316(n,n.d?(at-n.time)/n.d:0);
  if(lane>=p.x-.30&&lane<=p.x+p.w+.30)return true;
 }
 return false;
}
function guideEndpointVisibility317(q,edge,occluders){
 const at=q.time+edge*q.d,sign=edge?-1:1,inner=Math.min(.070,q.d*.3);
 const offsets=[-.020,0,.020,sign*inner,sign*Math.min(.04,q.d*.3),sign*Math.min(.055,q.d*.3),sign*Math.min(.09,q.d*.3)];
 const mask=offsets.map(d=>{
  const u=Math.abs(d)>.021?(edge?1-Math.abs(d)/q.d:Math.abs(d)/q.d):edge,p=guideShape316(q,u),v=[];
  for(let j=0;j<16;j++){const x=p.x+p.w*(.12+.76*(j+.5)/16);v.push(!occludedLane317(x,at+d,occluders));}
  return v;
 });
 const visible=mask.map(a=>a.filter(Boolean).length/16);
 return {visible,usable:Math.max(...visible.slice(3))>=.50&&visible.slice(0,3).filter(x=>x>=.50).length>=2};
}

function toVirtualRow320(row,map){
 const a=map.clock(row.time),b=map.clock(row.time+(row.d||0));if(a===null||b===null)return null;
 const q={...row,time:a,d:b-a};
 if(Array.isArray(row.ribbonPath)&&row.d>0&&q.d>0){const path=[];for(const p of row.ribbonPath){const s=map.clock(row.time+row.d*p.u);if(s===null)return null;path.push({u:Math.max(0,Math.min(1,(s-a)/(b-a))),x:p.x,w:p.w});}path[0].u=0;path.at(-1).u=1;q.ribbonPath=path;}
 return q;
}

// 13782: plan exact cap-edge observations within one
// independently verified scroll map. Never bridge islands/extrapolated spans.
function crossVariablePlan13782(pairs,allRows,mapFor,duration){
 if(!Array.isArray(pairs)||!Array.isArray(allRows)||allRows.length>16000||typeof mapFor!=='function'||!Number.isFinite(duration)||duration<=0)return {targets:[],jobs:[],withheld:0};
 const targets=[],jobs=new Map();let withheld=0;
 for(const m of pairs.slice(0,4)){
  const A=mapFor(m.a),B=mapFor(m.b),R=mapFor(m.rival);
  if(!A||A!==B||A!==R||typeof A.clock!=='function'||typeof A.inverse!=='function'||A.extrapolated&&!A.observedRange){withheld++;continue;}
  const range=A.observedRange||{start:A.start,end:A.end};
  if(!Number.isFinite(range.start)||!Number.isFinite(range.end)||range.end<=range.start||[m.a,m.b,m.rival].some(q=>q.time<range.start||q.time+q.d>range.end)){withheld++;continue;}
  for(const q of [m.a,m.b]){
   if(targets.some(x=>x.q===q))continue;
   const v=toVirtualRow320(q,A);if(!v||!Number.isFinite(v.time)||!(v.d>0)){withheld++;continue;}
   const vr=allRows.filter(x=>mapFor(x)===A).map(x=>x===q?v:toVirtualRow320(x,A)).filter(Boolean),occluders=guideOccluders317(v,vr),target={q,v,map:A,range,occluders,request:[]};
   for(const edge of [0,1]){
    if(!guideEndpointVisibility317(v,edge,occluders).usable)continue;
    for(const delay of [.43,.39,.35,.31,.27,.23,.19,.15,.105]){
     const t=A.inverse(v.time+edge*v.d-delay);
     if(!Number.isFinite(t)||t<range.start||t>range.end||t<0||t>=duration)continue;
     const s=A.clock(t);if(!Number.isFinite(s)||Math.abs(s-(v.time+edge*v.d-delay))>.0001)continue;
     const key=Math.round(t*1e6)/1e6;
     if(!jobs.has(key))jobs.set(key,{time:t,edges:[]});jobs.get(key).edges.push({i:targets.length,edge});
     target.request.push({time:t,edge});
    }
   }
   targets.push(target);
  }
 }
 return {targets,jobs:[...jobs.values()].sort((a,b)=>a.time-b.time),withheld};
}

// The geometry may be available from a supplied profile or an independently
// validated observed clock. Do not use weak, extrapolated, or mismatched rows.
function crossMap13782(q,c,source){
 if(!q?.variableSource320||!c||c.file!==source||q.variableSource320.token322!==c.token322||q.variableSource320.extrapolated||q.islandBoundary324||q.variableSource320.fastReview325)return null;
 const pass=v=>Number.isInteger(v?.count)&&v.count>=30&&Number.isFinite(v.p90Ms)&&v.p90Ms<=8;
 if(c.meta?.highWhite345?.whiteOnly||c.meta?.lowMixed346?.partialOnly)return null;
 if(c.islands324){const i=c.islands324.find(g=>g.id===q.variableSource320.island324);return i&&!i.map?.extrapolated&&pass(i.validation)?i.map:null;}
 if(c.kind==='本人設定')return c.map&&!c.map.extrapolated?c.map:null;
 return c.kind==='観測による推定'&&pass(c.validation322)?c.map:null;
}

const map=(a=0,b=12)=>({start:a,end:b,baseK:3.519,clock(t){if(t<a||t>b)return null;return t<5.8?t:5.8+1.35*(t-5.8)},inverse(s){const t=s<5.8?s:5.8+(s-5.8)/1.35;return t<a||t>b?null:t;}});
const A=map(),B=map();const q=(time,d,x,w,dx,type='hold')=>({time,d,x,w,dx,type,selected:true});
const left=q(5.05,.69,1,2,3),right=q(5.86,.95,7,1,1),rival=q(5.66,.28,4,4,-1,'unknown'),pair={a:left,b:right,rival};
const rows=[left,right,rival],r=crossVariablePlan13782([pair],rows,()=>A,12);
assert.equal(r.targets.length,2);assert.ok(r.jobs.length>0);assert.equal(r.withheld,0);
for(const target of r.targets)for(const t of target.request){const s=A.clock(t.time),e=target.v.time+t.edge*target.v.d;assert.ok([.43,.39,.35,.31,.27,.23,.19,.15,.105].some(delay=>Math.abs(e-s-delay)<1e-6));}
assert.equal(crossVariablePlan13782([pair],rows,x=>x===right?B:A,12).targets.length,0);
assert.equal(crossVariablePlan13782([pair],rows,x=>x===rival?null:A,12).targets.length,0);
const bad={...A,extrapolated:true,observedRange:{start:6,end:12}};
assert.equal(crossVariablePlan13782([pair],rows,()=>bad,12).withheld,1);
const qOther={...A,extrapolated:true};assert.equal(crossVariablePlan13782([pair],rows,()=>qOther,12).targets.length,0);
assert.equal(crossVariablePlan13782([pair],rows,()=>map(5.5,12),12).targets.length,0);
assert.equal(crossVariablePlan13782([],rows,()=>A,12).jobs.length,0);
const r2=crossVariablePlan13782([pair,pair],rows,()=>A,12);assert.equal(r2.targets.length,2);assert.equal(r2.jobs.length,r.jobs.length);

const source={},token='test',mk=(q)=>({...q,variableSource320:{token322:token}});
const v={file:source,kind:'観測による推定',map:A,token322:token,validation322:{count:30,p90Ms:7}};
assert.equal(crossMap13782(mk(left),v,source),A);
assert.equal(crossMap13782(mk(left),{...v,validation322:{count:29,p90Ms:7}},source),null);
assert.equal(crossMap13782(mk(left),{...v,validation322:{count:50,p90Ms:8.01}},source),null);
assert.equal(crossMap13782(mk(left),v,{}),null);
assert.equal(crossMap13782({...mk(left),variableSource320:{token322:'bad'}},v,source),null);
assert.equal(crossMap13782({...mk(left),islandBoundary324:true},v,source),null);
assert.equal(crossMap13782({...mk(left),variableSource320:{token322:token,extrapolated:true}},v,source),null);
assert.equal(crossMap13782(mk(left),{...v,kind:'本人設定',validation322:null},source),A);
assert.equal(crossMap13782(mk(left),{...v,kind:'本人設定',map:{...A,extrapolated:true}},source),null);
assert.equal(crossMap13782({...mk(left),variableSource320:{token322:token,island324:2}},{...v,islands324:[{id:2,map:A,validation:{count:40,p90Ms:6}}]},source),A);
assert.equal(crossMap13782({...mk(left),variableSource320:{token322:token,island324:3}},{...v,islands324:[{id:2,map:A,validation:{count:40,p90Ms:6}}]},source),null);
assert.equal(crossMap13782(mk(left),{...v,meta:{lowMixed346:{partialOnly:true}}},source),null);
console.log('21 variable map and scope guard cases PASS');
