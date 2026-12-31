const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('id="quickUpload409"'),b=html.indexOf('id="parallelOptions13735"',a),c=html.indexOf('id="comboTools13765"'),d=html.indexOf('id="comboROIHintsResults13854"',c);
assert(a>=0&&a<b&&b<c&&c<d);
for(const id of ['quickComboConfirm13857','quickComboScore13857']){
 const tag='id="'+id+'"'; assert.equal(html.split(tag).length,2); assert(html.indexOf(tag)>d); assert(!html.slice(a,b).includes(tag));
}
assert(html.slice(a,b).includes('id="quickComboOpen13857"'));
assert(html.includes("comboCapture13765();comboInspect13765();comboShow13765();if(typeof queueQuick407==='function')queueQuick407();"));
console.log('Visible confirmation controls placement and ROI refresh PASS');
