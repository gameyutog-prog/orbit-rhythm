// Whole charts, EASY to MASTER, made from what was heard.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page=process.env.ORBIT_GAME_FILE||path.join(__dirname,'../preview/rhyvia-cyber-v1300.html'),html=fs.readFileSync(page,'utf8'),js=html.split('<script id="rhStudioScript1330">')[1].split('</script>')[0];
const s=vm.runInNewContext(js.slice(js.indexOf('function songRhymes1336'),js.indexOf('/* One reading per song'))+';({songCompose1337,songBeats1337,songStars1337,songTerra1340})'),plain=v=>JSON.parse(JSON.stringify(v));
// 40 s at 120 BPM: kick and snare on the beats, a tune that rises for a bar and falls for a bar, a held note every other bar
const dur=40,beats=Array.from({length:81},(_,i)=>i*.5),drums=beats.slice(0,79).map((t,i)=>({t:t+.004,k:i%2?'snare':'kick',s:.9})),kana=[],mel=new Array(dur*50).fill(0);
for(let b=1;b<19;b++)for(let i=0;i<(b%2?8:5);i++){const t=b*2+i*.25,e=i===4&&!(b%2)?t+1:t+.24,p=60+(b%2?i*2:14-i*2);kana.push({k:'あ',v:'a',w:0,t:t-.03,on:t+.01,e});for(let k=Math.round(t*50);k<e*50;k++)mel[k]=p*10;}
const reading={drums,vowels:[],melody:mel,loud:new Array(200).fill(500),change:[{t:20,by:2}],beats:plain(s.songBeats1337(beats,beats.filter((_,i)=>i%4===0),dur)),lines:[{text:'x',fit:-.2,kana}]};
const charts=[0,1,2,3].map(level=>plain(s.songCompose1337(reading,{level,duration:dur,events:[]})));
test('beats read at 20 ms steps become an even grid',()=>{const r=plain(s.songBeats1337(Array.from({length:60},(_,i)=>Math.round(i*.4615/.02)*.02),null,28));const g=r.slice(1).map((b,i)=>b.t-r[i].t);assert.ok(Math.max(...g)-Math.min(...g)<.015);assert.ok(Math.abs(r[30].t-30*.4615)<.01);});
test('each difficulty has more to do than the one before, and keeps its own pace',()=>{
 const n=charts.map(c=>c.length);assert.ok(n[0]<n[1]&&n[1]<n[2]&&n[2]<n[3],n.join());[.43,.26,.095,.07].forEach((gap,l)=>{const t=[...new Set(charts[l].map(a=>a.t))];for(let i=1;i<t.length;i++)assert.ok(t[i]-t[i-1]>=gap,`${l} ${t[i]}`);});
 assert.ok(charts[0].every(a=>!a.f&&Math.abs(a.t*4-Math.round(a.t*4))<.06),'EASY stays on beats and half beats');});
test('notes are legal: in the field, in order, and never on top of a long note',()=>{for(const c of charts)c.forEach((a,i)=>{assert.ok(Number.isInteger(a.x)&&a.x>=0&&a.x+a.w<=12&&a.x+a.dx>=0&&a.x+a.w+a.dx<=12&&a.t>=0&&a.t+a.d<=dur&&!(a.f&&a.d));if(i)assert.ok(a.t>=c[i-1].t);for(const b of c.slice(i+1)){if(b.t>a.t+a.d+.02)break;assert.ok(b.x>=a.x+a.w+Math.max(0,a.dx)||b.x+b.w<=a.x+Math.min(0,a.dx),`${a.t} ${b.t}`);}});});
test('the tune decides the side: high to the right, low to the left',()=>{const m=charts[3].filter(a=>!a.d&&kana.some(k=>Math.abs(k.on-a.t)<.05)),p=a=>mel[Math.round(a.t*50)+3],mid=m.map(p).sort((a,b)=>a-b)[m.length>>1],mean=f=>{const q=m.filter(f).map(a=>a.x);return q.reduce((x,y)=>x+y,0)/q.length;};assert.ok(mean(a=>p(a)>mid)>mean(a=>p(a)<mid)+1.5);});
test('held voices become long notes and a key change shines',()=>{assert.ok(charts[3].filter(a=>a.d>.6).length>=6);assert.ok(charts[1].filter(a=>a.d>.6).length>=6);assert.ok(charts.every(c=>c.some(a=>a.gold&&Math.abs(a.t-20)<.1)));});
test('no beats, no chart; stars grow with the chart',()=>{assert.deepEqual(plain(s.songCompose1337({...reading,beats:[]},{level:0,duration:dur})),[]);const st=charts.map(c=>s.songStars1337(c,dur));assert.ok(st[0]<=st[1]&&st[1]<=st[2]&&st[2]<=st[3]&&st[0]<st[3]);});
test('the page offers the simple way in, the shared design, and the version before',()=>{for(const x of ['id="uiHomeAdd13165"','id="rhAutoPrep1337"','value="pop"','v133900','v133701','v133600','Masterra（試験中）'])assert.ok(html.includes(x),x);});
test('adding a song opens the simple way, and anyone may put a video behind the notes',()=>{
 const part=(a,b)=>{const i=html.indexOf(a);assert.ok(i>0,a);return html.slice(i,html.indexOf(b,i));};
 assert.match(part('function uiImport(detailed=false){','showModal()'),/openAuto1337\(\{fresh:true\}\)/);
 for(const f of ['async function saveDevVideo(','async function loadDevVideoForSong(','function paintDevVideo('])assert.doesNotMatch(part(f,'\n}\n'),/devUnlocked|experimentalVideo/,f);
 assert.equal(html.split('id="uiHomeAdd13165"').length,2);});
test('MASTER is clearly harder than EXPERT and still two hands can play it',()=>{
 assert.ok(charts[3].length>charts[2].length*1.15,charts.map(c=>c.length).join());assert.ok(s.songStars1337(charts[3],dur)>s.songStars1337(charts[1],dur));
 for(const c of charts.slice(2))for(const a of c)assert.ok(c.filter(b=>b.t<=a.t&&b.t+b.d>=a.t).length<=2,`three fingers at ${a.t}`);});
test('Masterra stops before a big entry and nowhere else, and never touches the chart it was given',()=>{
 const D=120,bt=Array.from({length:241},(_,i)=>({t:i*.5,down:i%4===0})),notes=Array.from({length:470},(_,i)=>({t:+(i*.25+.5).toFixed(3),x:i%2?6:3,w:3,s:0,d:0,dx:0,dir:0,f:false,gold:false})),run=f=>plain(s.songTerra1340({beats:bt,loud:Array.from({length:D*5},(_,i)=>f(i/5)),vowels:[],drums:[]},notes,D)),copy=JSON.stringify(notes);
 const flat=run(()=>500);assert.deepEqual([flat.rests,flat.slow,flat.scroll,flat.notes.length],[[],[],null,notes.length]);
 const big=run(t=>t<40?600+t%3:t<60?200+t%3:900+t%3);assert.equal(JSON.stringify(notes),copy);assert.equal(big.rests.length,1);const q=big.rests[0];assert.ok(Math.abs(q.t+q.d-60)<.01&&q.d>=1.6&&q.d<=2.6,JSON.stringify(q));
 assert.ok(!big.notes.some(n=>n.t>q.t+.05&&n.t<59.95));const back=big.notes.filter(n=>Math.abs(n.t-60)<.01);assert.ok(back.length===2&&back.every(n=>n.gold)&&back[0].x+back[0].w<=back[1].x);
 const at=t=>big.scroll.segments.filter(x=>x.at<=t).at(-1).multiplier;assert.ok(at(59)<1&&at(50)<1&&at(30)===1&&at(100)===1);assert.ok(big.scroll.segments.every(x=>x.multiplier>=.25&&x.multiplier<=4&&Number.isInteger(Math.round(x.at*1000))));});
