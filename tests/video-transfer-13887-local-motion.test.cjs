const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i);return src.slice(i,j)};
const api=new Function(cut('const BASE_K320=3.519;','// Unambiguous white cap tracks;')+'\n'+cut('const LOCAL_BASE_SPEED13887=','function stopLocalAuto13763(')+'\nreturn {mapFromKnots320,profileMap320,localPreviewMotion13887,localZone13887,localMotionDepth13887,localPreviewIndex13887,localPreviewWindow13887,localRibbonSamples13887,localAutoFrame13763,LOCAL_LEAD13887}')();
const {mapFromKnots320,profileMap320,localPreviewMotion13887,localZone13887,localMotionDepth13887,localPreviewIndex13887,localPreviewWindow13887,localRibbonSamples13887,localAutoFrame13763,LOCAL_LEAD13887}=api;
const reference={},z=.25,d=8,profile={schema:'orbit-scroll-speed-v1',segments:[{at:0,multiplier:1},{at:2,multiplier:.5},{at:4,multiplier:2},{at:6,multiplier:1}]};
const conv={file:reference,zero322:z,duration322:d,token322:'test-motion',map:profileMap320(profile,z,z+d,3.519,z),kind:'本人設定',partial:false,profile322:profile};
const rows=[{variableSource320:{token322:'test-motion'}}];
const close=(a,b,e=1e-9)=>assert(Math.abs(a-b)<=e,JSON.stringify({a,b,e}));
test('known score: speed=10, 5, 20, 10; continuous integrated visual distance but fixed hit times',()=>{
 const m=localPreviewMotion13887(conv,reference,z,d,rows);assert.equal(m.partial,false);const zone=localZone13887(m,0);
 for(const [t,mult] of [[0,1],[1.999,1],[2,.5],[3,.5],[4,2],[5,2],[6,1]]){const rate=zone.rate(t);close(rate.multiplier,mult);close(rate.relative10,mult);close(localMotionDepth13887(zone,t,t),1);}
 close(zone.distance(1.8,2.2),.3);close(zone.distance(3.8,4.2),.5);
 close(zone.horizon(2.05)-2.05,LOCAL_LEAD13887*2);close(zone.horizon(4.1)-4.1,LOCAL_LEAD13887/2);
 close(localMotionDepth13887(zone,1.999999,2.3),localMotionDepth13887(zone,2.000001,2.3),.00002);
});
test('baseline 10 reference and user-confirmed normal differ without rescaling audio',()=>{
 const map=profileMap320(profile,z,z+d,3.519*1.05,z),c={...conv,map,kind:'観測による推定',normalConfirmed323:true,normalK323:3.519*1.05};
 const m=localPreviewMotion13887(c,reference,z,d,rows),zone=localZone13887(m,2.1);
 close(zone.rate(2.1).multiplier,.5);close(zone.rate(2.1).relative10,.525);close(zone.distance(2.1,2.6),.2625);
 const q=localZone13887(localPreviewMotion13887({...c,normalConfirmed323:false},reference,z,d,rows),2.1);close(q.rate(2.1).multiplier,.525);
});
test('unsupported gaps, extrapolated ends, and stale token cannot masquerade as fixed-speed preview',()=>{
 const a=mapFromKnots320([{t:z+.1,s:0},{t:z+2,s:1.9}]),b=mapFromKnots320([{t:z+4,s:0},{t:z+6,s:4}]);
 const m=localPreviewMotion13887({...conv,map:null,islands324:[{map:a},{map:b}],partial:true},reference,z,d,rows);
 assert.equal(m.partial,true);assert.equal(localZone13887(m,3),null);const zone=localZone13887(m,1.9);assert.equal(zone.distance(1.9,4.1),null);close(zone.horizon(1.9),2);
 const ext={...conv.map,extrapolated:true,observedRange:{start:z+.2,end:z+d-.2}};
 const v=localPreviewMotion13887({...conv,map:ext},reference,z,d,rows);assert.equal(localZone13887(v,.1),null);assert.equal(localZone13887(v,7.9),null);
 assert.equal(localPreviewMotion13887(conv,{},z,d,rows).zones.length,0);assert.equal(localPreviewMotion13887(conv,reference,z,d,[]),null);
});
test('prefix index equivalent to full range check on dense charts and holds',()=>{
 const a=Array.from({length:16000},(_,i)=>({t:i*.018,d:i%31===0?5:0,x:i%12,w:1}));
 const idx=localPreviewIndex13887(a);for(let t=0;t<280;t+=1.37){const f=t-.14,to=t+1.7;assert.deepEqual(localPreviewWindow13887(idx,f,to),a.filter(n=>n.t<=to+1e-7&&n.t+n.d>=f-1e-7));}
});
test('ribbons clipped by actual time and guides stay noninteractive',()=>{
 const n={t:1,d:4,x:2,w:2,dx:4,ribbonPath:[{u:0,x:2,w:2},{u:.5,x:3,w:3},{u:1,x:6,w:2}]};
 const q=localRibbonSamples13887(n,2,4);close(q[0].t,2);close(q.at(-1).t,4);assert(q.some(p=>p.t===3&&p.x===3&&p.w===3));
 const motion=localPreviewMotion13887(conv,reference,z,d,rows),draw=[];
 const ctx={fillStyle:'',globalAlpha:1,fillRect(x,y,w,h){draw.push({kind:'rect',x,y,w,h,color:this.fillStyle})},beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){draw.push({kind:'band',alpha:this.globalAlpha,color:this.fillStyle})},fillText(){},save(){},restore(){},translate(){},rotate(){}};
 const notes=[{t:3,d:0,x:4,w:2,dx:0}],guides=[{t:2.2,d:1,color:'#2bb285',path:[{u:0,x:2,w:2},{u:1,x:3,w:2}]}];
 localAutoFrame13763(ctx,notes,2.7,motion,guides);const cap=draw.find(x=>x.color==='#6dcaff');assert(cap);const zone=localZone13887(motion,2.7),y=640*.1125+(548-640*.1125)*localMotionDepth13887(zone,2.7,3);close(cap.y+cap.h/2,y);assert(draw.some(x=>x.kind==='band'&&x.color==='#2bb285'&&x.alpha===.24));
 draw.length=0;localAutoFrame13763(ctx,notes,3,motion,guides);const arrived=draw.find(x=>x.color==='#6dcaff');close(arrived.y+arrived.h/2,548);
});
test('preview reads source conversion independently from export controls and does not retime the media',()=>{
 const t=cut('function startLocalAuto13763(){','function showAutoDialog372(');
 assert(t.includes('localPreviewMotion13887(variableConversion320,source,z,d,rows,previewFixedFallback13892)'));assert(t.includes('localAutoFrame13763(ctx,a.notes,t,motion,guides,indices)'));assert(!t.includes('visualPack322'));assert(!t.includes('playbackRate'));assert(t.includes('media.currentTime-offset'));
});
test('only independently validated full observed map may be saved as baseline-10 visual profile',()=>{
 const f=new Function(cut('const BASE_K320=3.519;','// Unambiguous white cap tracks;')+'\n'+cut('function validateScrollSpeed313(','function scrollPoints313(')+'\n'+cut('function profileForMap322(','function normalKFromInterval323(')+'return eligibleVisualProfile322')();
 const observed={...conv,kind:'観測による推定',normalConfirmed323:false,normalK323:3.519,validation322:{count:60,p90Ms:3}};
 assert.throws(()=>f(observed,reference,z,d,rows),/校正/);
 const v=f(observed,reference,z,d,rows,true);assert.equal(v.kind,'推定・要確認');assert.equal(v.reference10,true);assert.deepEqual(v.profile.segments,profile.segments);close(v.maxScrollMs,0,1e-5);
 assert.throws(()=>f({...observed,partial:true},reference,z,d,rows,true),/曲全体/);
 assert.throws(()=>f({...observed,validation322:{count:60,p90Ms:9}},reference,z,d,rows,true),/根拠/);
});
