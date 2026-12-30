const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_SOURCE||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(name,marker){const p=html.indexOf('function '+name+'('),q=html.indexOf(marker,p+10);assert(p>=0&&q>p);return html.slice(p,q);}
const audit=new Function(fn('comboStableReads13789','\nfunction comboGroupRange13778')+'\n'+fn('comboRibbonWindows13767','\n// 13768')+';return comboRibbonWindows13767;')();
const events=Array.from({length:9},(_,i)=>4+i*.25),rows=[{time:1,d:2,type:'unknown',selected:false,guideOnly316:true},{time:4,d:2,type:'hold',selected:true}],scope=[{start:0,end:8}];
const data=confidence=>({readings:Array.from({length:480},(_,i)=>{const time=i/60;return {time,value:30+events.filter(x=>x<=time).length,confidence,segment:0};})});
let r=audit(data(.86),rows,scope,120);assert.equal(r.length,2);assert.deepEqual(r.map(v=>v.kind),['flat','ticks']);assert(r.every(v=>v.quality==='corroborated'));
r=audit(data(.95),rows,scope,120);assert.equal(r.length,2);assert(r.every(v=>v.quality===undefined));
assert.equal(audit(data(.84),rows,scope,120).length,0);assert.equal(audit(data(.86),rows,scope,0).length,0);
assert.equal(audit(data(.86),[...rows,{time:1,d:2,type:'unknown',selected:false}],scope,120).filter(x=>x.kind==='flat').length,0);
assert.equal(audit(data(.86),[...rows,{time:4,d:2,type:'unknown',selected:false}],scope,120).filter(x=>x.kind==='ticks').length,0);
const gap=data(.86);gap.readings=gap.readings.filter(r=>r.time<1.6||r.time>1.9);assert.equal(audit(gap,rows,scope,120).filter(x=>x.kind==='flat').length,0);
const reset=data(.86);for(const r of reset.readings)if(r.time>4.8)r.segment=1;assert.equal(audit(reset,rows,scope,120).filter(x=>x.kind==='ticks').length,0);
assert.equal(audit(data(.86),rows,scope,240).filter(v=>v.kind==='ticks').length,0);
assert.equal(audit(data(.86),rows,[{start:1.8,end:8}],120).filter(v=>v.kind==='flat').length,0);
const snap=JSON.stringify(rows);for(let i=0;i<100;i++)audit(data(.86),rows,scope,120);assert.equal(JSON.stringify(rows),snap);
console.log('13 isolated guide/hold and corroboration guards +100 immutable repeats PASS');