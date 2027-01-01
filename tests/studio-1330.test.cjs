// Pure helpers of the chart studio (beat grid, snapping, live input, mirror).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(process.env.ORBIT_GAME_FILE||path.join(__dirname,'../preview/rhyvia-cyber-v1300.html'),'utf8');
const js=html.split('<script id="rhStudioScript1330">')[1].split('</script>')[0];
const s=vm.runInNewContext(js.slice(js.indexOf('function studioGrid1330'),js.indexOf('const STUDIO_KINDS1330'))+';({studioGrid1330,studioSnap1330,studioToBeat1330,studioToTime1330,studioBarRange1330,studioNote1330,studioMirror1330,studioQuantize1330,studioKind1330})');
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
