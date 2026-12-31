const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(n){const a=html.indexOf('function '+n+'('),b=html.indexOf('\nfunction ',a+1);assert(a>=0&&b>a);return html.slice(a,b);}
const {blockedUndoTail13872,blockedUndoPrevious13872,blockedUndoCount13872,interiorSearchBatchUndoable13844}=new Function(['interiorSearchBatchUndoable13844','blockedUndoTail13872','blockedUndoPrevious13872','blockedUndoCount13872'].map(fn).join('\n')+';return {blockedUndoTail13872,blockedUndoPrevious13872,blockedUndoCount13872,interiorSearchBatchUndoable13844};')();
const original={time:1,selected:true},a={time:2,selected:false,reviewed:false},b={time:3,selected:false,reviewed:false};const one=[original,a],two=[...one,b],mk=(q,list,previous13872=null)=>({list,added:[{q,signature:JSON.stringify(q)}],previous13872});
const u=mk(a,one),v=mk(b,two,blockedUndoTail13872(u,one));assert.equal(blockedUndoCount13872(v),2);assert(interiorSearchBatchUndoable13844(v,two));
const after=[original,a],p=blockedUndoPrevious13872(v,after);assert(p&&p.list===after&&interiorSearchBatchUndoable13844(p,after));assert.equal(blockedUndoPrevious13872(p,[original]),null);
assert.equal(blockedUndoPrevious13872(v,[original,{...a}]),null);assert.equal(blockedUndoPrevious13872(v,[a,original]),null);a.selected=true;assert.equal(blockedUndoPrevious13872(v,after),null);a.selected=false;a.reviewed=true;assert.equal(blockedUndoPrevious13872(v,after),null);a.reviewed=false;assert.equal(blockedUndoTail13872(u,[...one]),null);
let top=u;for(let i=0;i<20;i++)top=mk(a,one,blockedUndoTail13872(top,one));assert.equal(blockedUndoCount13872(top),8);
console.log('Bounded sequential OFF-trial undo with exact references, changed selection/review, invalid order and stale array guards PASS');
