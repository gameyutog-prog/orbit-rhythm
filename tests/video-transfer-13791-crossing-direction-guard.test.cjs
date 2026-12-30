const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_SOURCE||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(name){const p=html.indexOf('function '+name+'('),q=html.indexOf('\nfunction ',p+10);assert(p>=0&&q>p);return html.slice(p,q).split('\nif(typeof module')[0].split('\n//')[0];}
const a=html.indexOf('// Same-hue cross-section evidence.'),b=html.indexOf('// 13784: direct bright cap observation',a);assert(a>=0&&b>a);
const {M,A,S}=new Function(['guideFingerprint316','guideShape316','validRibbonPath225'].map(fn).join('\n')+'\n'+html.slice(a,b)+';return {M:crossColorModes13787,A:crossColorAlternative13787,S:guideFingerprint316};')();
const dark=[35,142,100],bright=[35,182,123],boundary=(time,flip=false)=>({time,edges:[{left:{rgb:flip?bright:dark},right:{rgb:flip?dark:bright},contrast:flip?-27:27,frames:4}]});
const both=Array.from({length:6},(_,i)=>boundary(4+i*.03,i>=3)),one=Array.from({length:6},(_,i)=>boundary(4+i*.03,false)),m=M(both),flat=M(one);assert.deepEqual(m.signs,[3,3]);assert.deepEqual(flat.signs,[0,6]);
const q={time:4,d:.22,x:2,w:5,dx:0,type:'unknown',selected:false,guideSweep316:true,ribbonPath:[{u:0,x:2,w:5},{u:1,x:2,w:5}]};
const layers=Array.from({length:12},(_,i)=>{const time=4+i*.02;return {time,frames:4,pts:[time-.30,time-.24,time-.18,time-.12],sides:[[{x:4-Math.floor(i/3)*.25,w:2}],[]],notGroundTruth:true,noConnection:true};});
const v={from:4.07,to:4.15,rival:S(q),planned:12,measured:12,modes:m,layers};
assert(A(q,v,8));assert.equal(A(q,{...v,modes:flat},8),null);assert.equal(A(q,{...v,modes:{...m,signs:[1,5]}},8),null);assert.equal(A(q,{...v,modes:{...m,signs:[3,2]}},8),null);assert.equal(A(q,{...v,modes:{...m,signs:undefined}},8),null);
assert(A(q,{...v,modes:{...m,signs:[2,4]}},8));assert.equal(q.selected,false);assert.equal(q.x,2);
console.log('10 opposite-edge geometry safeguards PASS');