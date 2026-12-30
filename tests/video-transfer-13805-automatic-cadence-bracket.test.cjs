const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function comboStableReads13789('),b=html.indexOf('\nfunction comboGroupRange13778',a),c=html.indexOf('function overlapFeasibility13797('),d=html.indexOf('\n// Necessary phase',c),e=html.indexOf('function createComboTimeline13765('),f=html.indexOf('\n// Conservative maximum count',e),g=html.indexOf('function comboCadence13780('),h=html.indexOf('\n// 13781:',g);
assert(a>=0&&b>a&&c>=0&&d>c&&e>=0&&f>e&&g>=0&&h>g);
const {comboAutoCadenceOverlap13805:hint,comboCadence13780:cad,createComboTimeline13765:timeline,bracketCountEnvelope13805:envelope}=new Function(html.slice(a,b)+'\n'+html.slice(c,d)+'\n'+html.slice(e,f)+'\n'+html.slice(g,h)+';return {comboAutoCadenceOverlap13805,comboCadence13780,createComboTimeline13765,bracketCountEnvelope13805};')();
const q=(time,d,x,type)=>({time,d,x,w:2,type,selected:type!=='unknown'}),rows=[q(.8,2.7,4,'hold'),q(3.9,4,1,'unknown'),q(5.2,2.7,8,'goldHold'),q(8.25,2.7,4,'hold')],scope=[{start:0,end:12}],opt={ticks:2,timingTolerance:2/60};
const ticks=(q,p)=>[q.time,...Array.from({length:Math.ceil(q.d/p)-1},(_,i)=>q.time+(i+1)*p),q.time+q.d],events=[...ticks(rows[0],.25),...ticks(rows[2],.25),...ticks(rows[3],.25)];
const mk=(events,{reset=null,missing=null}={})=>{const t=timeline({confidence:.81,gap:.1});for(let k=0;k<720;k++){const time=k/60;if(missing&&time>=missing[0]&&time<missing[1])t.push(time,null);else t.push(time,{value:10+events.filter(x=>x<=time+1e-8&&(!reset||time<reset||x>=reset)).length,confidence:.96});}return t.finish();};
const data=mk(events),c1=cad(data,rows,scope,0,2);assert.equal(c1.length,2);const x=hint(data,rows,scope,c1,opt);
assert.equal(x.checked,1);assert.deepEqual(x.out[0].patterns,[[false,true]]);assert(Math.abs(x.out[0].hint13805.assumedBpm-120)<.5);assert(x.out[0].windows.every(w=>w.periodMin13805<.25&&w.periodMax13805>.25));assert(hint(data,rows,scope,[c1[0]],opt).checked===0);
const bad=mk([...ticks(rows[0],.25),...ticks(rows[2],.25),...ticks(rows[3],1/6)]);assert.equal(hint(bad,rows,scope,cad(bad,rows,scope,0,2),opt).checked,0);
const reset=mk(events,{reset:6});assert.equal(hint(reset,rows,scope,cad(reset,rows,scope,0,2),opt).checked,0);
const gap=mk(events,{missing:[4.7,5.0]});assert.equal(hint(gap,rows,scope,cad(gap,rows,scope,0,2),opt).checked,0);
assert.equal(hint(data,rows,[{start:0,end:4.3},{start:4.5,end:12}],c1,opt).checked,0);
assert.equal(hint({...data,sampling13775:{mode:'adaptive',sampled:300,full:720}},rows,scope,c1,opt).checked,0);
assert.equal(hint(data,rows,scope,[c1[0],{...c1[1],period:.18}],opt).checked,0);
const snap=JSON.stringify([data,rows]);hint(data,rows,scope,c1,opt);assert.equal(JSON.stringify([data,rows]),snap);
let cases=0;for(let i=0;i<=200;i++)for(let j=0;j<20;j++){const min=.246,max=.254,p=min+(max-min)*i/200,d=.75+j*.083,phase=p*j/20,count=Math.floor((d+phase)/p)-Math.floor(phase/p),r=envelope(d,{min,max},.025);assert(count>=r.min&&count<=r.max);cases++;}
assert(html.includes('BPMの自動設定・譜面変更なし'));assert(html.includes("String($('comboBpm13765').value).trim()===''"));assert(html.includes('v.reference13805.signature!==comboOverlapIssueKey13797'));
console.log('automatic independent bracket comparator + '+cases+' possible tick-count bounds PASS');

