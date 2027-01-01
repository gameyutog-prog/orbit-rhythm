// The song reader: reading lyrics, rhymes, and how a chart is improved with what was heard.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page=process.env.ORBIT_GAME_FILE||path.join(__dirname,'../preview/rhyvia-cyber-v1300.html'),dir=path.join(path.dirname(page),'assets/song-reader');
const js=fs.readFileSync(page,'utf8').split('<script id="rhStudioScript1330">')[1].split('</script>')[0];
const s=vm.runInNewContext(js.slice(js.indexOf('function studioGrid1330'),js.indexOf('const STUDIO_KINDS1330'))+js.slice(js.indexOf('function songRhymes1336'),js.indexOf('/* One reading per song'))+js.slice(js.indexOf('function songNotes1336'),js.indexOf('const SONG_RHYME1336'))+';({studioClash1330,studioGrid1330,songRhymes1336,songSung1336,songRefine1336,songNotes1336})');
const worker=fs.readFileSync(path.join(dir,'reader_worker.js'),'utf8'),w=vm.runInNewContext(worker+';({readKana,readLyrics,moras,keyChanges,to16k,FFT,BYTES})',{self:{location:{href:'http://x/a/reader_worker.js'}},URL,importScripts(){},ort:{env:{wasm:{}}},TextDecoder,Promise,Float32Array,Float64Array,Uint32Array,Math});
const plain=v=>JSON.parse(JSON.stringify(v)),beats=Array.from({length:81},(_,i)=>({t:i*.5,down:i%4===0,meter:4}));
test('every network file is complete',()=>{for(const [n,size] of Object.entries(plain(w.BYTES)))assert.equal(fs.statSync(path.join(dir,n+'.onnx')).size,size,n);});
test('kana become sounds with their vowels, and ー and っ stay with the kana before',()=>{
 const r=plain(w.readKana('きょうはずっとラーメン','きょうわずっとラーメン'));
 assert.deepEqual(r.map(k=>k.k),['きょ','う','は','ずっ','と','らー','め','ん']);assert.deepEqual(r.map(k=>k.v).join(''),'ouauoaen');assert.deepEqual(r[2].s,['w','a']);assert.deepEqual(r[0].s,['k','j','o']);
});
test('lyrics keep their lines, leave out labels, and accept a reading in brackets',async()=>{
 const r=plain(await w.readLyrics('[サビ]\nあいうえお かき\n\n明日(あす)《えみ》へ'.replace('《えみ》','')));
 assert.equal(r.length,2);assert.deepEqual(r[0].words.map(a=>a.map(k=>k.k).join('')),['あいうえお','かき']);assert.equal(r[1].words.flat().map(k=>k.k).join(''),'あすへ');
});
test('lines that end alike are marked as rhymes, repeated words are not',()=>{
 const L=t=>({kana:plain(w.readKana(t)).map(k=>({...k,w:0}))});
 assert.deepEqual(plain(s.songRhymes1336([L('ひかり'),L('かなり'),L('そら')])),{0:'A',1:'A'});assert.deepEqual(plain(s.songRhymes1336([L('ひかり'),L('ひかり')])),{});
});
test('a held voice turns a tap into a long, and nothing heard changes nothing',()=>{
 const n=(t,x,o={})=>({t,x,w:3,d:0,dx:0,dir:0,f:false,gold:false,s:0,...o}),notes=[n(1,0),n(2,3),n(2.5,0),n(3,6),n(4,3)];
 const r=plain(s.songRefine1336(notes,{vowels:[{t:2.01,e:3.52,v:'a'}],drums:[]},beats,20).notes),h=r.find(k=>k.t===2);
 assert.ok(Math.abs(h.d-1.5)<.03);assert.ok(r.filter(k=>k.t>2&&k.t<3.5).every(k=>k.x>=6));
 assert.deepEqual(plain(s.songRefine1336(notes,{vowels:[],drums:[]},beats,20).notes),notes);
});
test('improved charts never overlap, run past the song, or grow more than an eighth',()=>{
 let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let z=0;z<300;z++){
  const notes=[];for(let t=.5;t<37;t+=[.25,.5,.125,1][Math.floor(rnd()*4)]){const d=rnd()<.15?.5+rnd():0,o={t,x:Math.floor(rnd()*10),w:3,d,dx:0,dir:0,f:!d&&rnd()<.1,gold:rnd()<.1,s:0};if(!notes.some(k=>s.studioClash1330(k,o)))notes.push(o);}
  const vowels=[],drums=[];for(let t=rnd();t<39;t+=.1+rnd()*.8)vowels.push({t,e:t+.05+rnd()*1.6,v:'a'});for(let t=rnd();t<39;t+=.15+rnd()*.5)drums.push({t,k:['kick','snare','hat','cymbal'][Math.floor(rnd()*4)],s:rnd()});
  const r=s.songRefine1336(notes,{vowels,drums,change:[{t:12,by:2}]},beats,39);assert.ok(r.notes.length<=Math.ceil(notes.length*1.12)+1);
  r.notes.forEach((a,i)=>{assert.ok(a.t+a.d<=39&&a.t>=0&&a.x>=0&&a.x+a.w<=12);for(const b of r.notes.slice(i+1))assert.ok(!s.studioClash1330(a,b),z+' '+JSON.stringify([a,b]));});
  const g=s.studioGrid1330(beats,39,.5);for(const kind of ['voice','drum']){const m=s.songNotes1336({vowels,drums},kind,g,4,2,30,39);m.forEach((a,i)=>{assert.ok(a.t>=1.99&&a.t<30);for(const b of m.slice(i+1))assert.ok(!s.studioClash1330(a,b),kind);});}
 }
});
test('a move to another key is found, and a steady key gives none',()=>{
 const make=up=>{const sr=44100,y=new Float32Array(sr*60),f=(m)=>440*2**((m-69)/12);for(let b=0;b<60;b++){const c=[[60,64,67],[65,69,72],[67,71,74],[60,64,67]][b%4];for(const m of c){const q=f(m+(b>=32?up:0));for(let i=0;i<sr;i++)y[b*sr+i]+=.2*Math.sin(2*Math.PI*q*i/sr)*Math.min(1,(sr-i)/2000,i/300);}}return y;};
 const k=plain(w.keyChanges(make(2)));assert.equal(k.length,1);assert.equal(k[0].by,2);assert.ok(Math.abs(k[0].t-32)<1.5);assert.deepEqual(plain(w.keyChanges(make(0))),[]);
});
