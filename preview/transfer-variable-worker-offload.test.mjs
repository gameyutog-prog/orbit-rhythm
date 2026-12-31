import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(process.env.SOURCE_HTML ?? new URL('./chart-video-transfer-rhyvia-v1300.html',import.meta.url),'utf8');
const workerStart=source.indexOf('function componentWorkerSource512()');
const workerEnd=source.indexOf('function componentWorker512(',workerStart);
const helperStart=source.indexOf('const componentObjectsCache13764=new WeakMap();');
const helperEnd=source.indexOf('function componentWorkerSource512()',helperStart);
const objectsStart=source.indexOf('function multiObjects219(');
const objectsEnd=source.indexOf('// Selection still uses the same priority',objectsStart);
assert.ok(workerStart>=0&&workerEnd>workerStart,'worker source function exists');
assert.ok(helperStart>=0&&helperEnd>helperStart,'main-thread object cache exists');
assert.ok(objectsStart>=0&&objectsEnd>objectsStart,'exact object extraction function exists');

const workerSource=source.slice(workerStart,workerEnd);
const helperSource=source.slice(helperStart,helperEnd);
const objectsSource=source.slice(objectsStart,objectsEnd);
const context={WHITE_PROFILE212:{laneIntercept:.04,laneSlope:.1},componentObjectsCache13764:new WeakMap()};
vm.runInNewContext(objectsSource+'\n'+helperSource,context);

test('worker computes the same object extraction before returning frame results',()=>{
 assert.ok(workerSource.includes('multiObjects219.toString()'));
 assert.ok(workerSource.includes('objects=multiObjects219(rows,W,H)'));
 assert.ok(workerSource.includes('objects13764:objects'));
 assert.ok(source.includes('rememberComponentObjects13764(m.rows,m.objects13764)'));
 assert.ok(source.includes('objectsFromComponents13764(components,W,H)'));
 assert.ok(source.includes('perf.workerObjectFrames13764=(perf.workerObjectFrames13764||0)+1'));
 assert.ok(source.includes('形状整理Worker'));
});

test('cached worker objects are reused and uncached fallback stays identical',()=>{
 const W=320,H=180,components=[
  {palette:'white',w:22,h:8,thick:.5,width:2,fill:.8,x:150,y:100,top:96,bottom:104,lane:6,arrow:false},
  {palette:'green',w:8,h:50,thick:.8,width:2,fill:.9,x:170,y:120,top:95,bottom:145,lane:7,arrow:false,bottomWidth:1}
 ];
 const expected=context.multiObjects219(components,W,H);
 const fallback=context.objectsFromComponents13764(components,W,H);
 assert.equal(JSON.stringify(fallback),JSON.stringify(expected));
 const fromWorker={caps:[{lane:2,width:1}],ribbons:[]};
 context.rememberComponentObjects13764(components,fromWorker);
 assert.equal(context.objectsFromComponents13764(components,W,H),fromWorker);
 assert.equal(JSON.stringify(context.objectsFromComponents13764(components,W,H)),JSON.stringify(fromWorker));
});
