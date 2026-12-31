const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
let a=html.indexOf('function scoreCoverage276'),b=html.indexOf("if(typeof module==='object')Object.assign(module.exports,{sourceSampling275",a),c=html.indexOf('function numericBandChangeReview13865'),d=html.indexOf('function comboNumericBandIssues13865',c);assert(a>=0&&b>a&&c>=0&&d>c);
const {numericBandChangeReview13865}=new Function(html.slice(a,b)+'\n'+html.slice(c,d)+`
function comboEventEvidence13790(){return e=>e.testQuality||'strict';}function comboMismatch13765(){return {missing:[]};}function comboCadence13780(){return [];}function cadenceConflict13780(c){return c.includes('conflict');}return {numericBandChangeReview13865};`)();
const rows=[{time:1,d:4,type:'hold',selected:true},{time:2.8,d:.4,type:'unknown',selected:false},{time:3.9,d:.7,type:'goldHold',selected:true},{time:6,d:1,type:'hold',selected:false},{time:7,d:1,type:'hold',guideOnly316:true}];
const ev=(to,delta=1,testQuality='strict',from=to-.016,segment=0)=>({from,to,delta,segment,testQuality});
const data={events:[ev(1.02),ev(1.4),ev(2,'1'),ev(2.2,1,'weak'),ev(2.4,1,'strict',2.30),ev(2.6),ev(2.6,2),ev(3,2,'corroborated'),ev(4.2),ev(5),ev(6.4),ev(7.4)]};
let r=numericBandChangeReview13865(data,rows,[],120,{ticks:2},{},{missing:[]},[]);
assert.deepEqual(r.map(g=>[g.end,g.delta,g.band13865,g.quality]),[[1.4,1,'inside-one','strict'],[3,2,'ambiguous','corroborated'],[4.2,1,'inside-multiple','strict']]);
r=numericBandChangeReview13865(data,rows,[],120,{ticks:2},{},{missing:[{from:3-.016,time:3,delta:2}]},[]);assert(!r.some(g=>g.end===3));
r=numericBandChangeReview13865(data,rows,[],120,{ticks:2},{},{missing:[{from:3-.016,time:3,delta:2}]},['conflict']);assert(r.some(g=>g.end===3));
assert(r.every(g=>g.notGroundTruth));assert.equal(numericBandChangeReview13865(data,rows.filter(q=>!q.d),[],120,{ticks:2},{},{missing:[]},[]).length,0);
console.log('Strict/corroborated OCR band observation separate from omission; weak/duplicate/long intervals/near edge/guide rejected PASS');
