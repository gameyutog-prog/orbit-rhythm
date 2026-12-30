const assert=require('node:assert/strict');
function guideShape316(q,u){
 u=Math.max(0,Math.min(1,u));const p=q.ribbonPath;
 if(Array.isArray(p)&&p.length>=2){let i=1;while(i<p.length-1&&p[i].u<u)i++;const a=p[i-1],b=p[i],f=Math.max(0,Math.min(1,(u-a.u)/Math.max(1e-7,b.u-a.u)));return {x:a.x+(b.x-a.x)*f,w:a.w+(b.w-a.w)*f};}
 return {x:q.x+(q.dx||0)*(.5-.5*Math.cos(Math.PI*u)),w:q.w};
}
function guideFingerprint316(q){return JSON.stringify([q.time,q.x,q.w,q.d,q.dx,q.type,q.ribbonPath||null]);}

// 13777: automatic, bounded exact-PTS inspection only for the edges of
// crossing-fragment review pairs. Mask other visible candidates, so absence
// behind an occluder is never accepted as a missing cap. No chart mutation.
function crossCapEdge13777(q,e){
 const v=q?.guideEvidence316;if(!v||v.signature!==guideFingerprint316(q))return null;
 const x=v.result?.ends?.[e];if(!x||!Number.isInteger(x.frames)||!Number.isInteger(x.cap)||!Number.isInteger(x.noCap)||x.frames<4||x.cap<0||x.noCap<0||x.cap+x.noCap>x.frames)return null;
 return {frames:x.frames,cap:x.cap,noCap:x.noCap,status:x.cap>=3&&x.cap/x.frames>=.60?'cap':x.cap===0&&x.noCap>=Math.ceil(.8*x.frames)?'no-cap':'uncertain'};
}
function crossCapPair13777(m){
 const outer=[crossCapEdge13777(m.a,0),crossCapEdge13777(m.b,1)],inner=[crossCapEdge13777(m.a,1),crossCapEdge13777(m.b,0)];
 const fmt=x=>!x?'未観測・遮蔽':x.status==='cap'?'キャップ '+x.cap+'/'+x.frames:x.status==='no-cap'?'キャップなし観測 '+x.noCap+'/'+x.frames:'不確定 '+x.frames+'枚';
 const type=outer.every(x=>x?.status==='cap')?'両外端キャップあり・ロングらしい':outer.every(x=>x?.status==='no-cap')?'両外端にキャップなし・ガイドらしい':'端点の種類は未確定';
 return {outer,inner,type,label:'外端 '+outer.map(fmt).join('／')+'、交差側 '+inner.map(fmt).join('／')+'。'+type+'（接続・操作は未確定）',notGroundTruth:true,autoCorrection:false};
}

const note=(t,type='hold')=>({time:t,d:.6,x:1,w:2,dx:3,type});
const caps={frames:9,cap:9,noCap:0},clear={frames:9,cap:0,noCap:9},masked={frames:0,cap:0,noCap:0},weak={frames:4,cap:2,noCap:2};
function row(t,a,b,type){const q=note(t,type);q.guideEvidence316={signature:guideFingerprint316(q),result:{ends:[a,b]}};return q}
const a=row(4.05,caps,masked),b=row(4.86,masked,caps),m={a,b};
const r=crossCapPair13777(m);
assert.deepEqual(r.outer.map(x=>x.status),['cap','cap']);
assert.deepEqual(r.inner,[null,null]);
assert.match(r.type,/ロングらしい/);assert.match(r.label,/接続・操作は未確定/);
assert.equal(r.autoCorrection,false);assert.equal(r.notGroundTruth,true);
const g=crossCapPair13777({a:row(1.36,clear,clear,'unknown'),b:row(2.06,clear,clear,'unknown')});
assert.match(g.type,/ガイドらしい/);assert.deepEqual(g.outer.map(x=>x.noCap),[9,9]);
assert.equal(crossCapEdge13777(row(1,{...caps,frames:3,cap:3},clear),0),null);
assert.equal(crossCapEdge13777(row(1,{...clear,noCap:12},clear),0),null);
assert.equal(crossCapEdge13777(row(1,weak,caps),0).status,'uncertain');
assert.equal(crossCapEdge13777(row(1,{frames:10,cap:0,noCap:7},caps),0).status,'uncertain');
assert.equal(crossCapEdge13777(row(1,{frames:10,cap:5,noCap:0},caps),0).status,'uncertain');
assert.equal(crossCapEdge13777(row(1,{frames:10,cap:6,noCap:0},caps),0).status,'cap');
assert.equal(crossCapEdge13777(row(1,{frames:10,cap:0,noCap:8},caps),0).status,'no-cap');
assert.equal(crossCapEdge13777({...a,x:3},0),null);
assert.equal(crossCapEdge13777(note(1),1),null);
assert.match(crossCapPair13777({a:row(1,caps,masked),b:row(1.9,masked,clear)}).type,/未確定/);
const snapshot=JSON.stringify(m);for(let i=0;i<1000;i++)crossCapPair13777(m);assert.equal(JSON.stringify(m),snapshot);
console.log('18 cap evidence/occlusion/mutation tests PASS');
