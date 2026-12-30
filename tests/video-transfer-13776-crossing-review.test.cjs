const assert=require('node:assert/strict');
function guideShape316(q,u){
 u=Math.max(0,Math.min(1,u));const p=q.ribbonPath;
 if(Array.isArray(p)&&p.length>=2){let i=1;while(i<p.length-1&&p[i].u<u)i++;const a=p[i-1],b=p[i],f=Math.max(0,Math.min(1,(u-a.u)/Math.max(1e-7,b.u-a.u)));return {x:a.x+(b.x-a.x)*f,w:a.w+(b.w-a.w)*f};}
 return {x:q.x+(q.dx||0)*(.5-.5*Math.cos(Math.PI*u)),w:q.w};
}

// 13776: a combo total can agree while a crossing ribbon is split into two
// selected pieces. This independent, review-only check uses visible candidate
// geometry. It does not merge, infer a hidden path or assign interaction type.
function crossingRibbonAudit13776(list,scopes){
 const out=[];let comparisons=0,truncated=false;
 if(!Array.isArray(list)||list.length>16000||!Array.isArray(scopes))return {out,truncated:true};
 const kind=q=>q.type==='goldHold'||q.type==='goldTailFlick'||q.hue317===1?'gold':q.type==='hold'||q.type==='tailFlick'||[2,3].includes(q.hue317)?'green':null;
 const valid=q=>q&&Number.isFinite(q.time)&&Number.isFinite(q.d)&&q.d>=.20&&q.d<=60&&Number.isFinite(q.x)&&Number.isFinite(q.w)&&q.x>=0&&q.w>=.5&&q.x+q.w<=12&&(q.guideOnly316||q.type==='unknown'||/hold|tailflick/i.test(q.type||''));
 const rr=list.filter(valid).sort((a,b)=>a.time-b.time),prefix=[];
 for(let i=0;i<rr.length;i++)prefix[i]=Math.max(i?prefix[i-1]:-Infinity,rr[i].time+rr[i].d);
 const lower=(t,arr,fn)=>{let l=0,r=arr.length;while(l<r){const m=(l+r)>>1;if(fn(arr[m])<t)l=m+1;else r=m;}return l;};
 const shape=(q,t)=>{const p=guideShape316(q,(t-q.time)/q.d);return Number.isFinite(p.x)&&Number.isFinite(p.w)&&p.w>=.4&&p.x>=-.01&&p.x+p.w<=12.01?p:null;};
 const selected=q=>q.selected!==false&&!q.guideOnly316&&q.type!=='unknown';
 const overlap=(a,b)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
 for(const a of rr){
  const end=a.time+a.d,ka=kind(a);if(!ka)continue;
  for(let j=lower(end+.024,rr,q=>q.time);j<rr.length&&rr[j].time<=end+.261;j++){
   const b=rr[j];if(++comparisons>180000||out.length>=80){truncated=true;return {out,truncated,comparisons};}
   if(kind(b)!==ka||selected(a)!==selected(b)||a===b||!scopes.some(s=>end-.10>=s.start&&b.time+.10<=s.end))continue;
   const L=shape(a,end),R=shape(b,b.time);if(!L||!R)continue;
   const distance=Math.abs((L.x+L.w/2)-(R.x+R.w/2));if(distance>3.5||Math.max(L.w,R.w)>3.1*Math.min(L.w,R.w))continue;
   // Test a narrow crossing corridor only. This is not a reconstructed path.
   const corridor={x:Math.max(0,Math.min(L.x,R.x)-.25),w:Math.min(12,Math.max(L.x+L.w,R.x+R.w)+.25)-Math.max(0,Math.min(L.x,R.x)-.25)};
   let best=null,support=0;
   for(let k=lower(end-.025,prefix,x=>x);k<rr.length&&rr[k].time<=b.time+.025;k++){
    if(++comparisons>180000){truncated=true;return {out,truncated,comparisons};}
    const q=rr[k];if(q===a||q===b||q.time>end+.025||q.time+q.d<b.time-.025)continue;
    let count=0;
    for(const t of [end,(end+b.time)/2,b.time]){const p=shape(q,t);if(p&&overlap(corridor,p)>=Math.min(.45,p.w*.35))count++;}
    if(count>=2&&count>support){best=q;support=count;}
   }
   if(!best)continue;
   out.push({a,b,rival:best,from:end,to:b.time,distance,kind:ka,selected:selected(a),support,notGroundTruth:true});
  }
 }
 return {out,truncated,comparisons};
}

const scopes=[{start:0,end:8}];
const hold=(time,d,x,w,dx=0,extra={})=>({time,d,x,w,dx,selected:true,type:'hold',...extra});
const left=hold(4.05,.69,1,2,3),right=hold(4.86,.60,7,1,1),cross=hold(4.66,.28,4,4,-1,{type:'unknown',selected:false,hue317:2});
const original=[left,right,cross],snapshot=JSON.stringify(original);
const audit=(list,s=scopes)=>crossingRibbonAudit13776(list,s);
const check=(list,n,s=scopes)=>assert.equal(audit(list,s).out.length,n);
check(original,1); assert.equal(audit(original).out[0].selected,true);
assert.equal(audit(original).out[0].support,3);
assert.equal(JSON.stringify(original),snapshot);
check([right,cross,left],1);
check([left,right],0);
check([left,right,{...cross,x:0,w:1,dx:0}],0);
check([left,{...right,time:5.1},cross],0);
check([left,{...right,time:4.745},cross],0);
check([left,{...right,type:'goldHold'},cross],0);
check([left,{...right,selected:false},cross],0);
check(original,0,[{start:0,end:4.81}]);
check([left,right,{...cross,d:.1}],0);
check([left,{...right,x:11,w:1,dx:0},cross],0);
check([left,{...right,w:8,x:3,dx:0},cross],0);
const guideA=hold(1.36,.60,1,2,4,{type:'unknown',selected:false,hue317:2});
const guideB=hold(2.06,.48,7,1,1,{type:'unknown',selected:false,hue317:2});
const gold=hold(1.35,1.203,9,2,-7,{type:'goldHold'});
check([guideA,guideB,gold],1);assert.equal(audit([guideA,guideB,gold]).out[0].selected,false);
check([guideA,{...guideB,hue317:1},gold],0);
check([guideA,{...guideB,hue317:undefined},gold],0);
check([...original,hold(0,.1,0,1)],1);
check([left,right,{...cross,ribbonPath:[{u:0,x:NaN,w:2},{u:1,x:5,w:2}]}],0);
check([left,right,{...cross,time:4.82,d:.28}],0);
assert.equal(audit(new Array(16001).fill(left)).truncated,true);
assert.equal(audit(null).truncated,true);
console.log('21 crossing/shape/mutation/bounds cases PASS');
