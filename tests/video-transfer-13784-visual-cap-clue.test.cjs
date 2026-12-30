const assert=require('node:assert/strict');
// 13784: direct bright cap observation in actual screen coordinates.
// Independent of a speed map; no guessed arrival, lane continuation, or
// playable candidate. Detect only a moving bright horizontal component.
function nearVisibleCaps13784(frame,bg,W,H,kind){
 if(!['green','gold','pink'].includes(kind)||!frame||!bg||frame.length!==W*H*4||bg.length!==frame.length||W<240||H<160||W*H>2500000)return [];
 const groups=new Map(),y0=Math.ceil(.38*H),y1=Math.floor(.707*H);
 function bright(x,y){const i=(y*W+x)*4,r=frame[i],g=frame[i+1],b=frame[i+2],dr=r-bg[i],dg=g-bg[i+1],db=b-bg[i+2];if(dr*dr+dg*dg+db*db<2025)return false;
  if(kind==='green')return g>=215&&g-r>=30&&g-b>=8&&r>=70&&b>=130;
  if(kind==='gold')return r>=220&&g>=195&&r-b>=45&&g-b>=32;
  return r>=215&&r-g>=40&&b>=130&&b-g>=15;
 }
 for(let y=y0;y<=y1;y++){
  const cell=W*(-7.68015491/1036+.14421598*720/1036*y/H);if(cell<6)continue;
  const left=Math.max(0,Math.floor(W/2-cell*6)),right=Math.min(W-1,Math.ceil(W/2+cell*6));
  for(let x=left;x<=right;){if(!bright(x,y)){x++;continue;}const a=x++;while(x<=right&&bright(x,y))x++;const b=x-1;
   const l=6+(a-.5-W/2)/cell,r=6+(b+.5-W/2)/cell,lane=Math.round(l),w=Math.round(r)-lane;
   if(lane<0||w<1||w>10||lane+w>12||Math.abs(l-lane)>.45||Math.abs(r-lane-w)>.45||Math.abs(r-l-w)>.60)continue;
   const key=lane+':'+w,rows=groups.get(key)||[],prev=rows.at(-1);
   if(prev&&prev.bottom===y-1)prev.bottom=y;else rows.push({lane,w,top:y,bottom:y});groups.set(key,rows);
  }
 }
 const out=[];
 for(const rows of groups.values())for(const q of rows){
  if(q.top===y0||q.bottom===y1)continue;
  const y=(q.top+q.bottom)/2/H,cell=W*(-7.68015491/1036+.14421598*720/1036*y),h=q.bottom-q.top+1;
  if(h<2||h/cell<.055||h/cell>.70||y<.40||y>.70)continue;
  out.push({...q,y,kind});
 }
 return out.slice(0,60);
}
function trackVisibleCaps13784(frames){
 const out=[],tracks=new Map();let prev=-Infinity;
 function finish(tr,nextTime,closed){
  const a=tr.samples,b=a.at(-1);if(!closed||a.length<4||b.y-a[0].y<.12||b.y<.650||b.time-a[0].time<.045||nextTime-b.time>.055)return;
  // One clean approach and disappearance only, not a confirmed hit.
  out.push({from:a[0].time,last:b.time,after:nextTime,frames:a.length,depthStart:a[0].y,depthEnd:b.y,lane:b.lane,w:b.w,kind:b.kind,notGroundTruth:true,arrivalUnknown:true});
 }
 for(const f of frames){if(!Number.isFinite(f?.time)||f.time<=prev||!Array.isArray(f.caps))continue;
  if(f.time-prev>.055){tracks.clear();}prev=f.time;
  const counts=new Map();for(const q of f.caps){const key=q.kind+':'+q.lane+':'+q.w;counts.set(key,(counts.get(key)||0)+1);}
  const active=new Set();
  for(const q of f.caps){const key=q.kind+':'+q.lane+':'+q.w;if(counts.get(key)!==1||!Number.isFinite(q.y)||q.y<.40||q.y>.70)continue;
   active.add(key);const tr=tracks.get(key),last=tr?.samples.at(-1);
   if(last&&q.y-last.y>=.002&&q.y-last.y<=.18&&f.time-last.time<=.055)tr.samples.push({...q,time:f.time});else{if(tr)tracks.delete(key);tracks.set(key,{samples:[{...q,time:f.time}]});}
  }
  for(const [k,tr] of tracks)if(!active.has(k)){if(!counts.has(k))finish(tr,f.time,true);tracks.delete(k);}
  if(out.length>=60)break;
 }
 return out;
}

const t=(i,y,lane=8,w=2)=>({time:i/60,caps:[{kind:'green',y,lane,w}]});
const approach=[t(0,.43),t(1,.47),t(2,.52),t(3,.58),t(4,.66),{time:5/60,caps:[]}];
assert.equal(trackVisibleCaps13784(approach).length,1);assert.equal(trackVisibleCaps13784(approach)[0].arrivalUnknown,true);
assert.equal(trackVisibleCaps13784(approach.slice(0,-1)).length,0);
assert.equal(trackVisibleCaps13784([t(0,.6),t(1,.6),t(2,.6),t(3,.6),t(4,.6),{time:5/60,caps:[]}]).length,0);
assert.equal(trackVisibleCaps13784([t(0,.43),t(1,.48),t(2,.53),{time:3/60,caps:[]}]).length,0);
assert.equal(trackVisibleCaps13784([...approach.slice(0,4),{time:10/60,caps:[]}]).length,0);
assert.equal(trackVisibleCaps13784(approach.map((f,i)=>i===2?{...f,caps:[...f.caps,...f.caps]}:f)).length,0);
assert.equal(trackVisibleCaps13784([t(0,.43),t(1,.47),t(2,.42),t(3,.58),t(4,.66),{time:5/60,caps:[]}]).length,0);
const W=576,H=400,bg=new Uint8Array(W*H*4),body=new Uint8Array(bg.length);for(let y=160;y<280;y++)for(let x=200;x<350;x++){const i=(y*W+x)*4;body[i]=35;body[i+1]=182;body[i+2]=123;}
assert.equal(nearVisibleCaps13784(body,bg,W,H,'green').length,0);
assert.equal(nearVisibleCaps13784(body,bg,W,H,'unknown').length,0);
const flash=new Uint8Array(bg.length);for(let y=160;y<280;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;flash[i]=100;flash[i+1]=255;flash[i+2]=180;}
assert.equal(nearVisibleCaps13784(flash,bg,W,H,'green').length,0);
assert.equal(nearVisibleCaps13784(new Uint8Array(4),bg,W,H,'green').length,0);
const snap=JSON.stringify(approach);for(let i=0;i<1000;i++)trackVisibleCaps13784(approach);assert.equal(JSON.stringify(approach),snap);
console.log('13 direct-screen cap observation guards PASS');