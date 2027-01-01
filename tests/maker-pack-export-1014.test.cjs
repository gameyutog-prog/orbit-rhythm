const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_MAIN||path.join(__dirname,'../preview/rhyvia-cyber-v1300.html'),'utf8');
const fn=n=>{const a=html.indexOf('function '+n+'(');assert(a>=0,n);const b=html.indexOf('\nfunction ',a+1),c=html.indexOf('\nasync function ',a+1);return html.slice(a,Math.min(...[b,c].filter(x=>x>0)));};
const line=n=>{const a=html.indexOf('function '+n+'(');assert(a>=0,n);return html.slice(a,html.indexOf('\n',a));};
const store=rows=>{const m=Object.entries(rows);return {length:m.length,key:i=>m[i][0],getItem:k=>rows[k]??null};};
const load=rows=>new Function('localStorage',['validTraceNote','validPassiveStart1944','validTraceFlick225','validTail','validTailGold228','validTailTrace1335','studioOnly1335'].map(line).join('\n')+'\nconst validRibbonPath225=()=>true,validHoldTicks238=()=>true,mirrorRibbon225=()=>({});\n'+['packNoteRows','completeTakeNotes1014','packTakes','readSavedTakes'].map(fn).join('\n')+'\nreturn {packTakes,readSavedTakes};')(store(rows));
const note={t:.5,x:3,d:0,f:false,dir:0},row=(events,extra={})=>({song:'file:a',created:1,events,end:3,saved:true,...extra});
test('a chart recorded by playing is exported with the width used in play',()=>{
 const o={visual:0,invalid:0},r=load({'orbit.take.1':JSON.stringify(row([note,{t:1,x:0,d:.5,f:false,dir:0},{t:2,x:9,d:0,f:true,dir:180}]))}).readSavedTakes('a',o);
 assert.equal(r.length,1);assert.deepEqual(r[0].events[0],{t:.5,x:3,w:3,d:0,dx:0,dir:0,f:false,gold:false});assert.equal(r[0].events[2].dir,180);assert.deepEqual(o,{visual:0,invalid:0});
});
test('complete notes are unchanged and malformed values are still rejected',()=>{
 const {packTakes}=load({}),full={t:.5,x:1,w:5,d:1,dx:2,dir:0,f:false,gold:true};
 assert.deepEqual(packTakes('a',[row([full])])[0].events[0],full);
 for(const bad of [{w:null},{w:0},{w:2.5},{dx:'1'},{gold:1},{x:11}])assert.throws(()=>packTakes('a',[row([{...note,...bad}])]));
});
test('left-out charts are counted without stopping the rest',()=>{
 const o={visual:0,invalid:0},r=load({'orbit.take.1':JSON.stringify(row([note])),'orbit.take.2':JSON.stringify(row([note],{visualPublic1326:'x'})),'orbit.take.3':JSON.stringify(row([{...note,x:99}])),'orbit.take.4':JSON.stringify({...row([note]),song:'file:b'})}).readSavedTakes('a',o);
 assert.equal(r.length,1);assert.deepEqual(o,{visual:1,invalid:1});
});
test('charts that the transfer format cannot carry are counted, not changed',()=>{
 const long={t:.5,x:3,w:3,d:1,dx:0,dir:0,f:false,gold:false},o={visual:0,invalid:0},r=load({'orbit.take.1':JSON.stringify(row([{...long,passiveStart:true}])),'orbit.take.2':JSON.stringify(row([{...long,tailTrace:true}])),'orbit.take.3':JSON.stringify(row([long],{guides318:[{}]})),'orbit.take.4':JSON.stringify(row([long]))}).readSavedTakes('a',o);
 assert.equal(r.length,1);assert.deepEqual(o,{visual:3,invalid:0});
});
