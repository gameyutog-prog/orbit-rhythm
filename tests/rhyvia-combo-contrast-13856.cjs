const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function range(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error(a);return html.slice(i,j);}
const core=process.env.RHYVIA_TEST_CORE?html:[range('function comboGlyphMemo13856','\nfunction comboROISeedsContrast13856'),range('function createComboTimeline13765','\n// Conservative maximum count')].join('\n');
const f=new Function(core+'\nfunction comboGlyphs13765(_,W,H,roi,t){return [t]} function comboRead13765(g,templates){return templates[g[0]]??null} return {comboThresholdRead13856,createComboTimeline13765};')();
const settings=templates=>({threshold:150,dark:false,templates}),v=(value,confidence=.91)=>({value,confidence});
const read=(templates,p=null)=>f.comboThresholdRead13856(null,1,1,[0,0,1,1],settings(templates),p);
assert.equal(read({90:v(95)}),null);assert.equal(read({90:v(95),105:v(95)}).value,95);assert.equal(read({90:v(95),105:v(95,.87)}),null);assert.equal(read({90:v(95),105:v(96),120:v(95)}),null);assert.equal(read({90:v(95),105:v(95)},v(94,.86)),null);assert.equal(read({90:v(95),105:v(95)},v(94,.95)).value,94);assert.equal(read({90:v(95),105:v(95)},v(95,.86)).contrastAgreement13856,2);assert.equal(f.comboThresholdRead13856(null,1,1,[0,0,1,1],{...settings({90:v(95),105:v(95)}),dark:true},null),null);
const t=f.createComboTimeline13765({gap:.1,confidence:.81});t.push(0,null);t.push(.02,{...v(90),contrastAgreement13856:2});t.push(.04,{...v(90),contrastAgreement13856:2});t.push(.06,v(91));t.push(.08,v(91));const d=t.finish();assert.equal(d.contrastFrames13856,2);assert.equal(d.events.length,1);assert.equal(d.events[0].delta,1);assert.equal(d.unknown,1);
console.log('contrast helper requires multiple agreeing thresholds; conflicts and dark paths conservative; timeline count separate PASS');
