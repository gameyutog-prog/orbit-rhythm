const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const {resolveOverlap1011,capIndex1011,validRibbonPath225}=new Function(
 'const ms=x=>Math.round(x*1000)/1000;'+cut('function median320(','function mapFromKnots320(')+
 cut('function validRibbonPath225(','function ribbonGeometry225(')+
 cut('function capIndex1011(','function retainFixedOutsideZones(')+
 'return {resolveOverlap1011,capIndex1011,validRibbonPath225}')();
const H=360,k=3.74;
function index(events){
 const out=capIndex1011(H);
 for(const [at,palette,x,width] of events){
  for(const dt of [.06,.1,.14,.18]){
   const y=H*(41/720+(.709-41/720)*Math.exp(-k*dt));
   out.add(at-dt,[{palette,y,width,lane:x+width/2,fill:.94,thick:.5}]);
  }
 }
 return out;
}
const resolve=(list,events)=>resolveOverlap1011(list,index(events),k,60);
const unknown=(time,x,w,d,colors,path,pairSplit)=>({time,x,w,d,type:'unknown',fixedFallback:true,visual224:{colors,path,pairSplit}});
test('different color flick pair replaces merged head and reflection, preserving other notes',()=>{
 const full={type:'goldFlick',x:0,w:12,time:5.01},q=unknown(5.07,8,3,0,[0,0,0,.48],[]),tap={time:9,type:'tap',x:4,w:3};
 const list=[full,q,tap],events=[[5,'gold',0,6],[5,'white',6,6]],out=resolve(list,events);
 assert.deepEqual(out.map(n=>n.type),['goldFlick','flick','tap']);
 assert.deepEqual(out.slice(0,2).map(n=>[n.time,n.x,n.w]),[[5,0,6],[5,6,6]]);
 assert.equal(out[2],tap);assert.equal(resolve(list,events.slice(1)),list);
 assert.equal(resolve(out,events),out);
});
test('tapered dual tails have different valid paths even with coincident starts',()=>{
 const path=Array.from({length:12},(_,i)=>({x:3-i/4,w:6+i/2,u:i/11}));
 const q=unknown(22,3,6,.35,[.32,.61,0,0],path,{failure:'separated-ends',span:55,twos:41});
 const out=resolve([q],[]);
 assert.equal(out.length,2);assert(out.every(n=>validRibbonPath225(n)&&n.d===.53));
 assert.deepEqual(out.map(n=>n.ribbonPath.at(-1).x),[0,11]);
 assert.equal(resolve([{...q,reviewed:true}],[])[0].type,'unknown');
 assert.equal(resolve([{...q,selected:false}],[])[0].type,'unknown');
});
test('long split preserves the measured left and right rail endpoints',()=>{
 const side=x=>({rows:120,start:32,end:33,path:[{x:x/2,w:6,u:0},{x,w:3,u:1}]});
 const q=unknown(30,0,12,3,[0,.86,0,0],[],{failure:'length',longVisible13744:{fragments:[{left:side(0),right:side(9)}]}});
 const out=resolve([q],[]);assert.equal(out.length,2);assert(out.every(validRibbonPath225));
 assert.deepEqual(out.map(n=>n.ribbonPath.at(-1).x),[0,9]);
});
test('only independent frames count toward a cap match',()=>{
 const idx=capIndex1011(H),cap={palette:'pink',width:3,lane:1.5,fill:.88,thick:.5,y:H*.5};
 for(let i=0;i<8;i++)idx.add(7,[cap]);
 assert.equal(idx.find(7.1,'pink',0,3,k),null);
});
test('a Y shaped ribbon needs two corroborated pink tails',()=>{
 const q=unknown(9,0,4,1,[0,0,.93,0],[{u:.4,x:4,w:4},{u:1,x:0,w:12}],{failure:'separated-ends',twos:35,span:100});
 const events=[[10,'pink',0,3],[10,'pink',9,3]];
 assert.deepEqual(resolve([q],events).map(n=>n.type),['hold','tailFlick','tailFlick']);
 assert.equal(resolve([q],events.slice(1))[0],q);
});
test('faded tail must agree with both independent fragments and white head times',()=>{
 const q=unknown(31,0,4,1,[0,0,.9,0],[{u:.5,x:4,w:4},{u:1,x:0,w:12}],{failure:'separated-ends',twos:34,span:100});
 const fragments=[1,8].map(x=>({type:'tailFlick',variableSource320:{},time:31.7,d:.3,x,dx:x===1?-1:1,w:3,selected:false}));
 const events=[[32,'white',0,3],[32,'white',9,3]];
 assert.equal(resolve([q],events)[0],q);
 assert.equal(resolve([q,...fragments],events).filter(n=>n.overlap1011).length,3);
 assert.equal(resolve([q,...fragments],events.slice(1))[0],q);
});
test('main game compares ribbon geometry independently of JSON key order without accepting altered points',()=>{
 const game=fs.readFileSync(path.join(__dirname,'../preview/rhyvia-cyber-v1300.html'),'utf8');
 const eq=new Function(game.slice(game.indexOf('function sameNoteField1012('),game.indexOf('async function decodePublicVisual1326('))+'return sameNoteField1012')();
 const a=[{u:0,x:2,w:4},{u:1,x:4,w:3}],b=a.map(({u,x,w})=>({x,w,u}));
 assert(eq('ribbonPath',a,b));assert(!eq('ribbonPath',a,b.slice().reverse()));
 assert(!eq('ribbonPath',a,[b[0],{...b[1],w:2}]));
 assert(!eq('ribbonPath',a,[b[0],{...b[1],extra:0}]));
 assert(!eq('dir',0,45));
});
test('alternating curve needs two gold anchors and a verified seam',()=>{
 const path=Array.from({length:31},(_,i)=>({x:2,w:5,u:i/30}));
 path[30]={u:1,x:0,w:6};
 const q=unknown(25,3,9,.6,[.32,.57,0,0],path,{failure:'separated-ends',twos:6,span:60});
 const events=[[25,'gold',0,7],[25.6,'gold',8,4]];
 assert.equal(resolve([q],events)[0],q);
 path[15]={x:0,w:12,u:.5};
 const out=resolve([q],events);
 assert.equal(out.length,4);assert(out.every(validRibbonPath225));
 assert.equal(resolve([q],events.slice(1))[0],q);
});
