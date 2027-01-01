const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function cut(a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i);return s.slice(i,j)}
const api=new Function([
 cut('const BASE_K320=3.519;','// Unambiguous white cap tracks;'),
 cut('function validateScrollSpeed313(','function scrollPoints313('),
 cut('function laneMotion109(','function attachMotion109('),
 cut('function retainFixedOutsideZones(','function currentFixedBackup601('),
 cut('function eligibleVisualProfile322(','function normalKFromInterval323('),
 cut('const LOCAL_BASE_SPEED13887=','function stopLocalAuto13763('),
 'return {portableMotion109,eligibleVisualProfile322,localPreviewMotion13887,localDisplayClock13891,scrollClock313,retainFixedOutsideZones,laneMotion109}'
].join('\n'))();
const file={},rows=[{variableSource320:{partial:true,token322:'session1'}}];
const c={file,zero322:1,duration322:10,token322:'session1',partial:true,islands324:[],meta:{}};
function motion(fn){return api.portableMotion109(c,Array.from({length:300},(_,i)=>({t:1+i/30,k:3.7*fn(i)})))}
test('normal rate jitter, single spike and stationary images do not trigger a speed change',()=>{
 assert.equal(motion(i=>i===150?2:1+.04*Math.sin(i)),null);
 const sensor=api.laneMotion109(480,360),pixels=new Uint8ClampedArray(480*360*4).fill(200);
 for(let i=0;i<12;i++)sensor.add(i/30,pixels);
 assert.equal(sensor.samples.length,0);
});
test('sparse rising movement survives between normal intervals',()=>{
 const v=motion(i=>i>=90&&i<102?.15+.06*(i-90):1);
 assert(v.segments.some(x=>x.multiplier<=.3));
 assert(v.segments.some(x=>x.multiplier>.5&&x.multiplier<.9));
 assert.equal(v.segments.at(-1).multiplier,1);
});
test('preview and saved clock agree across every transition including the end',()=>{
 const profile=motion(i=>i>=90&&i<150?.7:1),conversion={...c,meta:{motion109:profile}};
 const out=api.eligibleVisualProfile322(conversion,file,1,10,rows);
 const saved=api.scrollClock313(JSON.parse(JSON.stringify(out.profile)),10);
 const preview=api.localDisplayClock13891(api.localPreviewMotion13887(conversion,file,1,10,rows,true));
 assert.equal(saved.multiplierAt(4),.7);assert.equal(saved.multiplierAt(7),1);
 for(let i=0;i<=600;i++)assert(Math.abs(preview.clock(i/60)-saved.integral(i/60))<1e-7);
 assert.throws(()=>api.eligibleVisualProfile322(conversion,{},1,10,rows));
 assert.throws(()=>api.eligibleVisualProfile322(conversion,file,1,10,[{variableSource320:{token322:'stale'}}]));
});
test('boundary chord and crossing hold are preserved unless the same lanes are occupied',()=>{
 const conversion={map:{start:2,end:4}};
 const v=api.retainFixedOutsideZones(conversion,[{time:2,x:0,w:2,d:0}],[{time:1.99,x:0,w:2},{time:1.99,x:3,w:2},{time:1,x:7,w:2,d:2}]);
 assert.deepEqual(v.map(q=>q.x),[7,3,0]);
});
