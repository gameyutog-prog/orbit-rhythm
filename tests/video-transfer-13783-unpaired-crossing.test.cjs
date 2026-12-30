const assert=require('node:assert/strict');
function guideShape316(q,u){
 u=Math.max(0,Math.min(1,u));const p=q.ribbonPath;
 if(Array.isArray(p)&&p.length>=2){let i=1;while(i<p.length-1&&p[i].u<u)i++;const a=p[i-1],b=p[i],f=Math.max(0,Math.min(1,(u-a.u)/Math.max(1e-7,b.u-a.u)));return {x:a.x+(b.x-a.x)*f,w:a.w+(b.w-a.w)*f};}
 return {x:q.x+(q.dx||0)*(.5-.5*Math.cos(Math.PI*u)),w:q.w};
}
function guideFingerprint316(q){return JSON.stringify([q.time,q.x,q.w,q.d,q.dx,q.type,q.ribbonPath||null]);}

function crossCapEdge13777(q,e){
 const v=q?.guideEvidence316;if(!v||v.signature!==guideFingerprint316(q))return null;
 const x=v.result?.ends?.[e];if(!x||!Number.isInteger(x.frames)||!Number.isInteger(x.cap)||!Number.isInteger(x.noCap)||x.frames<4||x.cap<0||x.noCap<0||x.cap+x.noCap>x.frames)return null;
 return {frames:x.frames,cap:x.cap,noCap:x.noCap,status:x.cap>=3&&x.cap/x.frames>=.60?'cap':x.cap===0&&x.noCap>=Math.ceil(.8*x.frames)?'no-cap':'uncertain'};
}

// 13783: a long may terminate inside a crossing even when the other fragment
// isn't detectable at all (e.g. a velocity island ends before the real tail).
// Do not infer continuation. Flag a selected ordinary ribbon whose edge is
// hidden by a nearby unclassified band; a confirmed visible cap clears it.
function openCrossAudit13783(list,scopes,pairs=[]){
 const out=[];let work=0,truncated=false;
 if(!Array.isArray(list)||list.length>16000||!Array.isArray(scopes))return {out,truncated:true};
 const qrows=list.filter(q=>q&&Number.isFinite(q.time)&&Number.isFinite(q.d)&&q.d>=.2&&q.d<=60&&Number.isFinite(q.x)&&Number.isFinite(q.w)&&q.x>=0&&q.w>=.5&&q.x+q.w<=12).sort((a,b)=>a.time-b.time);
 const rivals=qrows.filter(q=>q.selected===false&&(q.type==='unknown'||q.guideSweep316||q.guideOnly316)),prefix=[];
 for(let i=0;i<rivals.length;i++)prefix[i]=Math.max(i?prefix[i-1]:-Infinity,rivals[i].time+rivals[i].d);
 const lower=t=>{let l=0,r=prefix.length;while(l<r){const m=(l+r)>>1;if(prefix[m]<t)l=m+1;else r=m;}return l;};
 const paired=new Set(pairs.flatMap(m=>[m.a,m.b]));
 for(const q of qrows){
  if(q.selected===false||q.guideOnly316||!['hold','goldHold'].includes(q.type)||q.reviewed||q.visual224?.ambiguous||q.visual224?.choices232?.length||paired.has(q))continue;
  for(const edge of [0,1]){
   const at=q.time+edge*q.d;
   if(!scopes.some(s=>at-.15>=s.start&&at+.15<=s.end)||crossCapEdge13777(q,edge)?.status==='cap')continue;
   const p=guideShape316(q,edge);if(!Number.isFinite(p.x)||!Number.isFinite(p.w)||p.w<.4)continue;
   let best=null,weight=0;
   for(let i=lower(at+(edge?.12:.04));i<rivals.length&&rivals[i].time<=at-(edge?.04:.12);i++){
    if(++work>120000||out.length>=80)return {out,truncated:true};
    const r=rivals[i];if(r===q||r.time+r.d<at+(edge?.12:.04))continue;
    const g=guideShape316(r,(at-r.time)/r.d);
    if(!Number.isFinite(g.x)||!Number.isFinite(g.w)||g.w<.4)continue;
    const over=Math.min(p.x+p.w,g.x+g.w)-Math.max(p.x,g.x);
    if(over>=Math.min(.45,p.w*.55)&&over/p.w>weight){best=r;weight=over/p.w;}
   }
   if(best)out.push({q,edge,rival:best,from:Math.max(q.time,at-.12),to:Math.min(best.time+best.d,at+.20),at,overlap:weight,notGroundTruth:true});
  }
 }
 return {out,truncated};
}

const q=(time,d,x,w,dx=0,extras={})=>({type:'hold',time,d,x,w,dx,...extras});
const unknown=(...a)=>q(...a);
const hold=q(5.048,.888,1,2,3),rival=q(5.826,.367,4,4,-1,{type:'unknown',selected:false,guideSweep316:true});
const a=[hold,rival],sc=[{start:0,end:6.683}];const run=(rows=a,scope=sc,p=[])=>openCrossAudit13783(rows,scope,p);
let o=run();assert.equal(o.out.length,1);assert.equal(o.out[0].edge,1);assert.equal(o.out[0].q,hold);
assert.equal(run([hold]).out.length,0);
assert.equal(run([hold,{...rival,x:9,w:1,dx:0}]).out.length,0);
assert.equal(run([hold,{...rival,d:.13}]).out.length,0);
assert.equal(run([hold,{...rival,selected:true}]).out.length,0);
assert.equal(run(a,[{start:0,end:6.03}]).out.length,0);
assert.equal(run([{...hold,reviewed:true},rival]).out.length,0);
assert.equal(run([{...hold,type:'tailFlick'},rival]).out.length,0);
assert.equal(run(a,sc,[{a:hold,b:q(6.1,.5,7,1)}]).out.length,0);
const visible={...hold};visible.guideEvidence316={signature:guideFingerprint316(visible),result:{ends:[null,{frames:9,cap:9,noCap:0}]}};
assert.equal(run([visible,rival]).out.length,0);
const hidden={...hold};hidden.guideEvidence316={signature:guideFingerprint316(hidden),result:{ends:[null,{frames:0,cap:0,noCap:0}]}};
assert.equal(run([hidden,rival]).out.length,1);
const snap=JSON.stringify(a);for(let i=0;i<1000;i++)run();assert.equal(JSON.stringify(a),snap);
const head=q(2,.7,4,2,3),h=q(1.7,.48,3,4,0,{type:'unknown',selected:false});assert.equal(run([head,h]).out[0].edge,0);
console.log('14 unpaired crossing / visible cap guards PASS');
