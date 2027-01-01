const fs=require('fs'),assert=require('assert/strict'),test=require('node:test'),path=require('node:path');
const s=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i);return s.slice(i,j)};
const api=new Function(cut('const BASE_K320=3.519;','// Unambiguous white cap tracks;')+'\n'+cut('const LOCAL_BASE_SPEED13887=','function stopLocalAuto13763(')+'\n'+cut('function createAbruptProbe13889(','function createFixedMotion599(')+'\nreturn {mapFromKnots320,profileMap320,localPreviewMotion13887,localZone13887,localDisplayClock13891,localMotionDepth13887,localAutoFrame13763,createAbruptProbe13889}')();
const {mapFromKnots320,profileMap320,localPreviewMotion13887,localZone13887,localDisplayClock13891,localAutoFrame13763,createAbruptProbe13889}=api;
const close=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,JSON.stringify({a,b,e}));
const file={},zero=.25,duration=8,token322='own',rows=[{variableSource320:{token322}}];
const A=mapFromKnots320([{t:zero+.4,s:0},{t:zero+2,s:1.6}]),B=mapFromKnots320([{t:zero+4,s:0},{t:zero+6,s:4}]);
const conv={file,zero322:zero,duration322:duration,token322,map:null,kind:'観測による推定',islands324:[{map:A},{map:B}],partial:true};
const m=localPreviewMotion13887(conv,file,zero,duration,rows),display=localDisplayClock13891(m);m.display13891=display;
const ctxFactory=()=>{const draw=[];return {draw,ctx:{fillStyle:'',globalAlpha:1,fillRect(x,y,w,h){draw.push({x,y,w,h,color:this.fillStyle})},beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){},fillText(text){draw.push({text})},save(){},restore(){},translate(){},rotate(){}}}};
test('measured islands remain separate, display only clock is continuous across before/gap/after; known rates unchanged',()=>{
 assert.equal(localZone13887(m,3),null);assert.equal(localZone13887(m,7),null);close(display.distance(1.9,2.1),.2);close(display.distance(3.9,4.1),.3);close(display.distance(5.9,6.1),.3);close(display.distance(4.3,4.6),.6);close(display.distance(.1,.4),.3);assert(display.approximateOnly);assert.equal(A.clock(zero+3),null);assert.equal(B.clock(zero+3),null);
});
test('every provided playable note hits the line even in unobserved gaps and ends',()=>{
 for(const t of [.18,.43,1.8,2.02,3.05,3.98,4.02,5.99,6.03,7.8]){const {ctx,draw}=ctxFactory(),note={t,d:0,x:5,w:2,dx:0};localAutoFrame13763(ctx,[note],t,m);const cap=draw.find(x=>x.color==='#6dcaff');assert(cap,`missing ${t}`);close(cap.y+cap.h/2,548);if(!localZone13887(m,t))assert(draw.some(q=>q.text?.includes('参考速度10')));}
 const {ctx,draw}=ctxFactory();localAutoFrame13763(ctx,[{t:4.05,d:0,x:5,w:2,dx:0}],3.9,m);assert(draw.some(q=>q.color==='#6dcaff'),'incoming note at island edge should not suddenly appear at the hit line');
});
test('stale clock renders only clearly marked reference-speed notes, does not invent observed rates',()=>{const stale=localPreviewMotion13887(conv,{},zero,duration,rows);assert.equal(stale.zones.length,0);const {ctx,draw}=ctxFactory();localAutoFrame13763(ctx,[{t:3,d:0,x:5,w:2,dx:0}],3,stale);assert(draw.some(q=>q.color==='#6dcaff'));assert(draw.some(q=>q.text?.includes('参考速度10')));});
function geometry(segments,round=false,conflict=false){const W=576,H=400,D=8,VP=41/720,J=.709,map=profileMap320({schema:'orbit-scroll-speed-v1',segments},0,D,3.519,0),r=createAbruptProbe13889(W,H,0,D,3.519);const notes=Array.from({length:120},(_,i)=>({t:.72+i*.055,x:(i*5)%12}));for(let i=0;i<480;i++){const t=i/60,caps=[];for(const n of notes){const k=conflict&&n.x>=6?t:map.clock(t),h=conflict&&n.x>=6?n.t:map.clock(n.t),y=VP+(J-VP)*Math.exp(3.519*(k-h));if(y>=.2&&y<=.68)caps.push({palette:n.x%4===0?'gold':'white',lane:n.x+.5,y:round?Math.round(y*H):y*H,width:1,fill:.98,thick:.4});}r.add(t,{caps,ribbons:[]});}return r.finish();}
test('sustained modest speed changes below old abrupt factor are independently detected',()=>{const segments=[{at:0,multiplier:1},{at:1.5,multiplier:1.1},{at:3,multiplier:1.22},{at:4.5,multiplier:1.35},{at:6,multiplier:1.45}],q=geometry(segments);assert(q.warning);assert(q.events.some(x=>x.kind==='sustained'));assert.equal(geometry([{at:0,multiplier:1}],true).warning,false);assert.equal(geometry(segments,false,true).warning,false);console.log('sustained windows/events',q.sustainedWindows13891,q.events.length);});
test('rendered note actually accelerates with slope across a known speed boundary, not just indicator text',()=>{const declared={...conv,islands324:[],kind:'本人設定',partial:false,map:profileMap320({schema:'orbit-scroll-speed-v1',segments:[{at:0,multiplier:1},{at:4,multiplier:2}]},zero,zero+duration,3.519,zero)};const m=localPreviewMotion13887(declared,file,zero,duration,rows);m.display13891=localDisplayClock13891(m);const note={t:4.22,d:0,x:5,w:2,dx:0};function y(t){const {ctx,draw}=ctxFactory();localAutoFrame13763(ctx,[note],t,m);const c=draw.find(x=>x.color==='#6dcaff');assert(c);return c.y+c.h/2;}const before=(y(4)-y(3.999))/.001,after=(y(4.001)-y(4))/.001;assert(after/before>1.98&&after/before<2.04,JSON.stringify({before,after}));close(y(4.22),548);});
test('AUTO keeps measured islands when fallback is enabled and uses 1x only between them',()=>{
 const motion=localPreviewMotion13887(conv,file,zero,duration,rows,true);
 const clock=localDisplayClock13891(motion);
 assert.equal(motion.zones.length,2);
 close(clock.distance(3,4),1);close(clock.distance(4,5),2);close(clock.distance(3.5,4.5),1.5);
 close(clock.horizon(3.5,1.5),4.5);
 assert.equal(localPreviewMotion13887(conv,{},zero,duration,rows,true).zones.length,0);
});
test('partial conversion preserves fixed notes in gaps without duplicates or crossing holds',()=>{
 const retain=new Function(cut('function retainFixedOutsideZones(','function currentFixedBackup601(')+'return retainFixedOutsideZones')();
 const original=[{time:.3},{time:1},{time:2.26},{time:3},{time:3.8,d:1},{time:5},{time:7,selected:false},{time:7.5}];
 const result=retain(conv,[{time:1},{time:5}],original);
 assert.deepEqual(result.map(q=>q.time),[.3,1,3,5,7.5]);
 assert.equal(original[0].fixedFallback,undefined);
 assert.equal(result[0].reviewed,false);
});
test('isolated extreme estimates do not turn small normal fluctuations into a speed change',()=>{
 const recommend=new Function(cut('function motionRecommendation415(','function createSegmentMotion415(')+'return motionRecommendation415')();
 const zone=measuredK=>({measuredK,status:'consistent',pairs:180,windows:20,coverage:.9,mad:.06});
 const run=values=>recommend(zone(3.5),values.map(zone),3.519).kind;
 assert.notEqual(run([3.36,3.45,3.5,3.55,3.64]),'variable');
 assert.equal(run([3.5,3.51,3.5,4.2,4.21]),'variable');
});
