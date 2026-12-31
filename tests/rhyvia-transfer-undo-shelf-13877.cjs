const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(n){const a=html.indexOf('function '+n+'('),b=html.indexOf('\nfunction ',a+1);assert(a>=0&&b>a);return html.slice(a,b);}
const {comboUndoShelfState13877}=new Function(['crossHoldUndoable13875','crossGuideUndoable13873','interiorSearchBatchUndoable13844','blockedUndoCount13872','comboUndoShelfState13877'].map(fn).join('\n')+';return {comboUndoShelfState13877};')();
const hold={time:1,selected:true,reviewed:false},a={time:1,guideOnly316:true},b={time:4,guideOnly316:true},cap={time:3,selected:false,reviewed:false};
const list=[hold,a,b,cap],o={issue:null,crossHoldUndo13875:{q:hold,rows:list,after:JSON.stringify(hold)},crossGuideUndo13873:{rows:list,targets:[a,b],after:[JSON.stringify(a),JSON.stringify(b)]},blockedTrialUndo13870:{list,added:[{q:cap,signature:JSON.stringify(cap)}]}};
assert.deepEqual(comboUndoShelfState13877(o,list).map(x=>x.kind),['hold','guide','cap']);o.issue={kind:'other'};assert.equal(comboUndoShelfState13877(o,list).length,3);
hold.reviewed=true;assert.deepEqual(comboUndoShelfState13877(o,list).map(x=>x.kind),['guide','cap']);a.guideOnly316=false;assert.deepEqual(comboUndoShelfState13877(o,list).map(x=>x.kind),['cap']);cap.selected=true;assert.equal(comboUndoShelfState13877(o,list).length,0);assert.equal(comboUndoShelfState13877(null,list).length,0);
assert(html.includes('comboUndoShelfRender13877(o);'));console.log('Independent warning selection, visible history only for intact same-row exact undo guards PASS');
