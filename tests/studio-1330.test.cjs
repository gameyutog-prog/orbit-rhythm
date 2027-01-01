// Pure helpers of the chart studio (beat grid, snapping, live input, mirror).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(process.env.ORBIT_GAME_FILE||path.join(__dirname,'../preview/rhyvia-cyber-v1300.html'),'utf8');
const js=html.split('<script id="rhStudioScript1330">')[1].split('</script>')[0];
const s=vm.runInNewContext(js.slice(js.indexOf('function studioGrid1330'),js.indexOf('const STUDIO_KINDS1330'))+';({studioSpan1335,studioClash1330,studioPoints1335,studioBuild1335,studioSetPoint1335,studioDot1335,studioCut1335,studioJoin1335,studioJoinAll1335,studioBend1335,studioAt1335,studioGuideRow1335,studioGuideNote1335,STUDIO_EASES1335,studioGrid1330,studioSnap1330,studioToBeat1330,studioToTime1330,studioBarRange1330,studioNote1330,studioMirror1330,studioQuantize1330,studioKind1330,studioFlow1330,studioShape1330,STUDIO_SHAPES1330,studioFinest1330,studioSounds1330,studioToText1330,studioFromText1330})',{Blob,CompressionStream,DecompressionStream,TextEncoder,TextDecoder,atob,btoa,Uint8Array});
const plain=v=>JSON.parse(JSON.stringify(v));
test('the grid covers the whole song when the first measured beat is late',()=>{
 const g=s.studioGrid1330([{t:1.1,down:true,meter:4},{t:1.6},{t:2.1},{t:2.6},{t:3.1,down:true,meter:4}],8,.5);
 assert.ok(g[0].t<.5);assert.ok(g.at(-1).t>=8);
 const at=t=>g.find(b=>Math.abs(b.t-t)<.01);
 assert.equal(at(1.1).down,true);assert.equal(at(5.1).down,true);assert.equal(at(4.6).down,false);
 for(let i=1;i<g.length;i++)assert.ok(g[i].t>g[i-1].t);
});
test('snapping follows a tempo change and beat positions convert back',()=>{
 const g=s.studioGrid1330([0,.5,1,1.5,2,2.4,2.8,3.2,3.6].map((t,i)=>({t,down:i%4===0,meter:4})),6,.5);
 assert.equal(s.studioSnap1330(g,.27,2),.25);assert.equal(s.studioSnap1330(g,2.21,2),2.2);assert.equal(s.studioSnap1330(g,.34,3),.333);assert.equal(s.studioSnap1330(g,.3456,0),.346);
 for(const t of [0,.3,1.9,2.3,3.5,5])assert.ok(Math.abs(s.studioToTime1330(g,s.studioToBeat1330(g,t))-t)<1e-9);
 assert.deepEqual(plain(s.studioBarRange1330(g,1.2)),{from:0,to:2,a:0,b:4});
});
test('live input is snapped, holds are kept, and doubles are dropped',()=>{
 const g=s.studioGrid1330([0,.5,1,1.5,2].map((t,i)=>({t,down:i%4===0,meter:4})),8,.5);
 const out=plain(s.studioQuantize1330([{t:.52,d:.06,x:0,w:3},{t:.49,d:.05,x:1,w:3},{t:1.03,d:.99,x:6,w:3},{t:1.52,d:.05,x:0,w:3,f:true,dir:90}],g,4,8,[]));
 assert.deepEqual(out.map(n=>[n.t,n.x,n.d,n.f,n.dir]),[[.5,0,0,false,0],[1,6,1,false,0],[1.5,0,0,true,90]]);
 assert.equal(s.studioQuantize1330([{t:.5,d:0,x:0,w:3}],g,4,8,[{t:.5,x:2,w:3}]).length,0);
});
test('notes stay inside 12 lanes and mirroring twice restores them',()=>{
 const n=s.studioNote1330({kind:'tailFlick',t:1,x:11,w:3,d:1,dx:9,dir:45});
 assert.equal(n.x,9);assert.equal(n.dx,0);assert.equal(s.studioKind1330(n),'tailFlick');
 const h=s.studioNote1330({kind:'hold',t:1,x:1,w:3,d:1,dx:4});
 assert.deepEqual(plain(s.studioMirror1330(s.studioMirror1330(h))),plain(h));assert.equal(s.studioMirror1330(h).x+s.studioMirror1330(h).dx,4);
});
test('the archived version and its converter point at each other',()=>{
 const d=path.join(__dirname,'../preview/');
 assert.match(html,/href="\.\/rhyvia-cyber-v132915\.html"/);
 assert.match(fs.readFileSync(d+'rhyvia-cyber-v132915.html','utf8'),/chart-video-transfer-rhyvia-v132915\.html\?embedded/);
 assert.match(fs.readFileSync(d+'chart-video-transfer-rhyvia-v132915.html','utf8'),/rhyvia-cyber-v132915\.html#studio/);
});

const bar=s.studioGrid1330([0,.5,1,1.5,2].map((t,i)=>({t,down:i%4===0,meter:4})),16,.5);
const tap=(t,x,w=3)=>s.studioNote1330({kind:'tap',t,x,w});
test('rhythm-only input gets playable lanes: inside, never stacked, hands alternate',()=>{
 const raw=[0,.25,.5,.75,1,1.25,1.5,1.75].map(t=>tap(t,0));raw.push(tap(1,6));
 const out=plain(s.studioFlow1330(raw,[s.studioNote1330({kind:'hold',t:0,x:0,w:3,d:.9})]));
 assert.equal(out.length,9);assert.ok(out.every(n=>n.x>=0&&n.x+n.w<=12));
 assert.ok(out.filter(n=>n.t>0&&n.t<.9).every(n=>n.x>=3),'the held lane stays free');
 const two=out.filter(n=>n.t===1);assert.ok(two[0].x+3<=two[1].x);
});
test('every shape fills one bar without clashes',()=>{
 for(const [key] of s.STUDIO_SHAPES1330)for(const div of [0,1,2,3,4,8])for(const w of [1,3,6]){
  const out=plain(s.studioShape1330(key,bar,{a:4,b:8},w,div,16));assert.ok(out.length>=4,key+div);
  assert.ok(out.every(n=>n.t>=2&&n.t<4&&n.t+n.d<=4.001&&n.x>=0&&n.x+n.w<=12));
 }
});
test('easier mode picks only the finest division',()=>{
 const out=s.studioFinest1330([tap(0,0),tap(.25,0),tap(.375,0),tap(.5,0)],bar);assert.deepEqual(plain(out).map(n=>n.t),[.375]);
 assert.equal(s.studioFinest1330([tap(0,0),tap(.5,0)],bar).length,0);
});
const chart=()=>{const k=['tap','hold','flick','trace','tailFlick','traceFlick'],ev=[];for(let i=0;i<600;i++)ev.push(s.studioNote1330({kind:k[i%6],t:i*.125,x:i*5%10,w:1+i%3,d:.25,dx:i%5-2,dir:[0,45,-90,180][i%4],gold:i%7===0}));
 ev.push({...s.studioNote1330({kind:'hold',t:80.1234,x:1,w:3,d:1,dx:4}),t:80.1234,ribbonPath:[{u:0,x:1,w:3},{u:.5,x:6,w:2},{u:1,x:5,w:3}]},{...s.studioNote1330({kind:'hold',t:82,x:1,w:3,d:1}),holdTicks:[.25,.5]});return ev;};
test('a chart survives text, compression, and messy pasting',async()=>{
 const ev=chart(),code=await s.studioToText1330({song:'file:secret-id',title:'曲 <b>',name:'名前',end:90,events:ev,extras:{guides318:[{t:1}]}});
 assert.match(code,/^RHYVIA1\.Z[A-Za-z0-9_-]+\.$/);assert.ok(code.length<JSON.stringify(ev).length/15,String(code.length));
 const back=await s.studioFromText1330('譜面どうぞ！\n'+code.replace(/(.{60})/g,'$1\n ')+'\nよろしく');
 assert.deepEqual(plain(back.events),plain(ev));assert.equal(back.title,'曲 <b>');assert.equal(back.name,'名前');assert.equal(back.song,'');assert.equal(back.end,90);assert.deepEqual(plain(back.extras),{guides318:[{t:1}]});
});
test('cut, altered, foreign, and oversized text is refused with a reason',async()=>{
 const code=await s.studioToText1330({song:'builtin:0',title:'A',end:90,events:chart()});
 await assert.rejects(s.studioFromText1330(code.slice(0,-40)),/途中で切れて/);await assert.rejects(s.studioFromText1330('hello'),/見つかりません/);
 const i=300,bad=code.slice(0,i)+(code[i]==='A'?'B':'A')+code.slice(i+1);await assert.rejects(s.studioFromText1330(bad),/一部が変わって/);
 const bomb=new Uint8Array(await new Response(new Blob([new Uint8Array(2e7)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
 await assert.rejects(s.studioFromText1330('RHYVIA1.Z'+Buffer.from(bomb).toString('base64url')+'.'),/大きすぎ/);
});

test('sound steps stay on the grid, skip silence and weak or off-grid sounds',()=>{
 const m=(t,x=.8)=>({t,s:x}),list=[m(.01),m(.26),m(.5),m(.625),m(1.5,.1),m(3.02),m(3.03),m(15.99)];
 assert.deepEqual(plain(s.studioSounds1330(list,bar,2,16)),[0,.25,.5,3]);
 assert.deepEqual(plain(s.studioSounds1330(list,bar,4,16)),[0,.25,.5,.625,3]);
});

// ---- long notes (1.3.35.0): checked with the game's own note validation
const engine=vm.runInNewContext(['validRibbonPath225','mirrorRibbon225','validHoldTicks238','validTailTrace1335','validPassiveStart1944','validTraceFlick225','validTailGold228','validTraceNote','validTail','packNoteRows','ribbonGeometry225'].map(n=>{const i=html.indexOf('function '+n+'('),j=html.slice(i+9).search(/\n(?:async )?function |\n\/\//);return html.slice(i,i+9+j);}).join('\n')+';({packNoteRows,ribbonGeometry225})');
const note=o=>({t:1,x:2,w:3,d:0,dx:0,dir:0,f:false,gold:false,...o}),playable=n=>{const c=plain(n);assert.deepEqual(plain(engine.packNoteRows([c],60))[0],c);return n;};
test('every bend survives a round trip and the game accepts it',()=>{
 for(let ease=0;ease<5;ease++)for(const [x2,w2] of [[7,3],[0,1],[2,6],[9,3]]){
  const pts=[{t:0,x:2,w:3,ease,path:true,tick:false},{t:.4,x:6,w:2,ease:(ease+2)%5,path:true,tick:true},{t:.7,x:3,w:3,ease:1,path:true,tick:false},{t:1.234,x:x2,w:w2,ease:0,path:true,tick:false}];
  const n=playable(s.studioBuild1335(note({d:1.234}),pts)),back=plain(s.studioPoints1335(n));
  assert.deepEqual(back.map(p=>[p.t,p.x,p.w,p.ease,p.tick]),pts.map((p,i)=>[p.t,p.x,p.w,i===2&&x2===3&&w2===3?0:p.ease,p.tick]));
  for(const u of [0,.13,.5,.77,1]){const g=engine.ribbonGeometry225(plain(n),u),a=s.studioAt1335(n,u);assert.ok(Math.abs(a.x+a.w/2-g.center)<1e-9&&Math.abs(a.w-g.width)<1e-9);}
 }
});
test('two notes join into a long and the same key walks through the bends',()=>{
 const n=playable(s.studioJoin1335([note({t:2,x:7}),note({x:1})]));assert.equal(n.t,1);assert.equal(n.d,1);assert.equal(n.dx,6);assert.ok(!n.ribbonPath);
 const seen=[];let m=n;for(let i=0;i<5;i++){const r=s.studioBend1335(m);m=playable(r.n);seen.push(r.name);}assert.equal(new Set(seen).size,5);assert.deepEqual(plain(m),plain(n));assert.equal(s.studioBend1335(n,-1,-1).name,'まっすぐ');
});
test('a straight long bulges both ways, and stays inside the lanes at the edge',()=>{
 let m=s.studioJoin1335([note({x:5}),note({t:2,x:5})]);const first=plain(m),names=[];for(let i=0;i<3;i++){const r=s.studioBend1335(m);m=playable(r.n);names.push(r.name);}assert.deepEqual(names,['右へふくらむ','左へふくらむ','まっすぐ']);assert.deepEqual(plain(m),first);
 assert.equal(s.studioBend1335(s.studioJoin1335([note({x:0}),note({t:2,x:0})])).name,'右へふくらむ');assert.equal(s.studioBend1335(s.studioJoin1335([note({x:0,w:12}),note({t:2,x:0,w:12})])).n,null);
});
test('joining keeps the kind of each end and turns middle notes into relay points',()=>{
 const n=playable(s.studioJoin1335([note({trace:true}),note({t:1.5,x:6,w:2}),note({t:2,x:3,f:true,dir:-90,gold:true})]));assert.equal(n.passiveStart,true);assert.equal(n.tailFlick,true);assert.equal(n.tailDir,-90);assert.equal(n.tailGold,true);assert.deepEqual(plain(n.holdTicks),[.5]);
 assert.equal(playable(s.studioJoin1335([note({}),note({t:2,trace:true})])).tailTrace,true);
 assert.equal(s.studioJoin1335([note({}),note({x:7})]),null);
 const two=s.studioJoinAll1335([note({x:0}),note({x:8}),note({t:2,x:9}),note({t:2,x:1})]);assert.deepEqual(plain(two.map(n=>[n.x,n.dx])),[[0,1],[8,1]]);assert.equal(s.studioJoinAll1335([note({x:0}),note({x:8}),note({t:2})]),null);
});
test('touching longs join back after a cut',()=>{
 const n=s.studioBuild1335(note({d:2,passiveStart:true,tailFlick:true,tailDir:45}),[{t:0,x:2,w:3,ease:2,path:true},{t:1,x:8,w:2,ease:3,path:true,tick:true},{t:2,x:0,w:4,ease:0,path:true}]);playable(n);
 const [a,b]=s.studioCut1335(n,2);playable(a);playable(b);assert.equal(a.passiveStart,true);assert.ok(!a.tailFlick&&!b.passiveStart);assert.equal(b.tailDir,45);assert.equal(a.d+b.d,2);assert.deepEqual(plain(s.studioJoin1335([a,b])),plain(n));assert.equal(s.studioCut1335(n,1.05),null);
});
test('relay points can be added, moved and dropped by shortening',()=>{
 const n=playable(s.studioDot1335(note({d:2,dx:4}),2));assert.deepEqual(plain(n.holdTicks),[1]);assert.equal(s.studioDot1335(n,2),null);
 const m=playable(s.studioSetPoint1335(n,1,{t:2.5,x:9}));assert.deepEqual(plain(m.holdTicks),[1.5]);
 const c=playable(s.studioSetPoint1335(m,2,{t:2.2}));assert.ok(!c.holdTicks);assert.ok(Math.abs(c.d-1.2)<1e-9);
 const h=playable(s.studioSetPoint1335(m,0,{t:1.5,x:0}));assert.equal(h.t,1.5);assert.deepEqual(plain(h.holdTicks),[1]);
});
test('guides never count as a clash with notes and come back unchanged',()=>{
 const g={t:1,d:2,color:'#78caff',path:[{u:0,x:1,w:3},{u:.5,x:6,w:2},{u:1,x:5,w:3}]},n=s.studioGuideNote1335(g);assert.deepEqual(plain(s.studioGuideRow1335(n,60)),g);assert.equal(s.studioClash1330(n,note({x:1})),false);
 const r=s.studioGuideRow1335(note({d:1,dx:5,guide:'#a8f2be'}),60);assert.equal(r.path.length,13);assert.equal(r.path.at(-1).u,1);assert.equal(r.path.at(-1).x,7);
});
test('a long that narrows stays playable when moved to the edge and mirrored',()=>{
 const n=s.studioSpan1335(note({x:5,w:3,d:1,dx:5,ribbonPath:[{u:0,x:5,w:3},{u:1,x:10,w:2}]}));assert.equal(playable(n).dx,4);
 const m=playable(s.studioSpan1335({...n,x:4,ribbonPath:[{u:0,x:4,w:3},{u:1,x:0,w:5}]}));assert.equal(m.dx,-4);
});
