'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const baseFile=process.argv[2]||process.env.RHYVIA_BASE_HTML,nextFile=process.argv[3]||process.env.RHYVIA_TEST_HTML||require('node:path').join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html');
function load(file){
 const txt=fs.readFileSync(file,'utf8'),slice=(a,b)=>{const i=txt.indexOf(a),j=txt.indexOf(b,i+1);assert(i>=0&&j>i,a);return txt.slice(i,j);};
 const c=vm.createContext({});
 return vm.runInContext(slice('const BASE_K320=3.519;','// Unambiguous white cap tracks;')+slice('function exactRepeatedCap13745(','function createTrackClock320(')+slice('function createIslandTrackClock324(','// Capture only the minimal already-observed geometry')+slice('function remapRows320(','if(typeof module')+slice('function mergeIslandRows324(', "$('islandConvert324').onclick=")+';({createIslandTrackClock324,createIslandDual324,chooseIslands324,mapFromKnots320,profileMap320,remapRows320,mergeIslandRows324})',c);
}
const Old=load(baseFile),New=load(nextFile),W=432,H=300,base=3.519,VP=41/720,J=.709,plain=v=>JSON.parse(JSON.stringify(v));
const profiles=[
 [{at:0,multiplier:1},{at:2,multiplier:1.4},{at:3.5,multiplier:.75},{at:4.5,multiplier:1.2}],
 [{at:0,multiplier:.9},{at:1.75,multiplier:1.3},{at:3,multiplier:.8},{at:5,multiplier:1.25}],
 [{at:0,multiplier:1}]
];
const model=segments=>({schema:'orbit-scroll-speed-v1',segments}),times=Array.from({length:211},(_,i)=>i/30);
function caps(t,map,palette,offset=0){
 const notes=Array.from({length:84},(_,i)=>({time:.65+i*.075+offset,lane:(i%12)+.5}));
 const list=[];for(const q of notes){const s=map.clock(q.time);if(s===null)continue;const z=VP+(J-VP)*Math.exp((map.clock(t)-s)*base);if(z>=.13&&z<=.685)list.push({y:z*H,palette,lane:q.lane,width:1,fill:.98,thick:.45,top:z*H-2,bottom:z*H+2});}
 return list;
}
function independent(api,profile,lo,hi,palette,offset=0){
 const map=api.profileMap320(profile,0,7,base,0),tr=api.createIslandTrackClock324(W,H,0,7,20,base,palette!=='white');
 for(const t of times)tr.add(t,{caps:t>=lo&&t<=hi?caps(t,map,palette,offset):[],ribbons:[]});
 return tr.finish({vp:VP});
}
function dual(api,profile){
 const map=api.profileMap320(profile,0,7,base,0),tr=api.createIslandDual324(W,H,0,7,20,base);
 for(const t of times){const list=[];
  if(t<=4)list.push(...caps(t,map,'white'));
  if(t>=2.5&&t<=5.5)list.push(...caps(t,map,'gold',.037));
  // Synthetic overload of all-color association. It must not invalidate
  // the separate white stream, nor make the later all-color range disappear.
  if(t<2.5)for(let i=0;i<201;i++){const y=H*(.15+.5*(i%40)/40);list.push({y,palette:'green',lane:.5+(i%12),width:1,fill:.98,thick:.45,top:y-2,bottom:y+2});}
  tr.add(t,{caps:list,ribbons:[]});
 }
 return tr.finish({vp:VP});
}
const span=r=>r.islands.reduce((sum,q)=>sum+q.observedEnd-q.observedStart,0);
function proveClip(old,now,parents,profile){
 assert.equal(old.islands.length,1);assert.equal(now.islands.length,2);
 const a=now.islands.find(q=>!q.clipped1410),b=now.islands.find(q=>q.clipped1410);
 assert.deepEqual(plain(a),plain(old.islands[0]));assert(span(now)>span(old)+.9);
 assert(b.validation.count>=12&&b.holdout>=2&&b.train>=3&&b.validation.p90Ms<=12&&b.validation.medianMs<=6);
 assert(b.observedStart>=a.observedEnd+.026||a.observedStart>=b.observedEnd+.026);
 if(parents){const original=parents.find(r=>r.observedStart===b.clipped1410.from&&r.observedEnd===b.clipped1410.to);assert(original);for(const k of b.map.knots){const match=original.map.knots.find(p=>p.t===k.t);assert(match&&match.s===k.s);}}
 const expected=New.profileMap320(profile,0,7,base,0);
 for(const k of b.map.knots)assert(Math.abs((b.map.clock(k.t)-b.map.scrollStart)-(expected.clock(k.t)-expected.clock(b.map.start)))<1e-8);
 assert.equal(b.map.clock(b.map.start-.001),null);assert.equal(b.map.clock(b.map.end+.001),null);
 const rt=Math.round((b.map.start+.55*(b.map.end-b.map.start))*1000)/1000;
 const raw={time:b.map.clock(rt),type:'tap',x:1,w:2,d:0,dx:0,dir:0,tailDir:0,selected:true,reviewed:false};
 const rows=New.remapRows320([raw,{...raw,time:b.map.scrollEnd+.02}],b.map,b.map.start,b.map.end);
 assert.equal(rows.rows.length,1);assert.equal(rows.rows[0].time,rt);assert.equal(rows.withheld.length,1);
 const merged=New.mergeIslandRows324([{id:1,map:a.map,rows:[{time:Math.round(a.map.end*1000)/1000,type:'tap',x:1,w:2,d:0,selected:true}]},{id:2,map:b.map,rows:rows.rows}],'test');
 assert.equal(merged.length,2);assert(merged.every(q=>q.selected===true&&q.variableSource320.partial===true));
 assert(!JSON.stringify(b.map).includes('clipEvidence1410'));
 console.log('PASS local revalidation & original time:',span(old).toFixed(3),'->',span(now).toFixed(3),b.observedStart,b.observedEnd,'holdout samples',b.validation.count);
}
for(const s of profiles){
 const profile=model(s),a0=independent(Old,profile,0,4,'white'),b0=independent(Old,profile,2.5,5.5,'gold'),a=independent(New,profile,0,4,'white'),b=independent(New,profile,2.5,5.5,'gold');
 proveClip(Old.chooseIslands324(a0,b0),New.chooseIslands324(a,b),[...a.islands,...b.islands],profile);
}
const profile=model(profiles[0]);
proveClip(dual(Old,profile),dual(New,profile),null,profile);
const a=independent(New,profile,0,4,'white'),b=independent(New,profile,2.5,5.5,'gold'),existing=New.chooseIslands324(a,{islands:[]});
const r=b.islands[0],m=r.map;
function withEvidence(e,extras={}){const copy={...m,...extras};Object.defineProperty(copy,'clipEvidence1410',{value:e,enumerable:false});return {...b,islands:[{...r,map:copy}]};}
const evidence=m.clipEvidence1410;
for(const bad of [
 withEvidence({...evidence,hold:evidence.hold.slice(0,1)}),
 withEvidence({...evidence,train:evidence.train.slice(0,2)}),
 withEvidence({...evidence,hold:evidence.hold.map(h=>h.map(q=>({...q,error:q.t>4?30:q.error})))}),
 withEvidence({...evidence,hold:evidence.hold.map(h=>h.filter(q=>q.t<4))}),
 withEvidence(undefined),
 withEvidence(evidence,{extrapolated:true})
])assert.deepEqual(plain(New.chooseIslands324(a,bad)),plain(existing));
const conflict=independent(New,model([{at:0,multiplier:1.8}]),2.5,5.5,'gold');
const conflicted=New.chooseIslands324(a,conflict);assert(conflicted.conflicts>=2);assert.equal(conflicted.islands.length,0);
const short=independent(New,profile,2.5,4.3,'gold');assert.deepEqual(plain(New.chooseIslands324(a,short)),plain(existing));
const disjoint=independent(New,profile,4.1,5.5,'gold');assert.deepEqual(plain(New.chooseIslands324(a,disjoint)),plain(Old.chooseIslands324(a,disjoint)));
console.log('PASS actual dual tracker, exact clocks, milliseconds unchanged, unknown ranges, score isolation, insufficient observations, mismatch, no clip for short tails, disjoint unchanged');
