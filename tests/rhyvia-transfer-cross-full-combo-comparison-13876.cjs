const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(n){const a=html.indexOf('function '+n+'('),b=html.indexOf('\nfunction ',a+1);assert(a>=0&&b>a);return html.slice(a,b);}
const core=['canonicalFinalKey478','crossHoldTrialDelta13875','crossHoldApply13875','crossHoldUndoable13875','crossHoldUndo13875','crossGuideApply13873','crossGuideUndoable13873','crossGuideUndo13873'].map(fn).join('\n');
const stub=`
let rows=[],o=null,p=null,yes=true,busy=false,quickTask407=false,logs=[],messages=[];
const $=()=>({checked:true}),comboRepairOwner13767=()=>o,feedbackLinkCurrent13806=()=>true,crossHoldReviewCurrent13874=()=>p,crossGuideCurrent13873=()=>p,passiveMarked1944=()=>false,confirm=()=>yes,num=k=>k==='duration'?8:0,render=()=>{},comboRepairSet13767=i=>o.issue=i,feedbackLive13800=()=>[],status=(k,v)=>messages.push(v);
const autoCandidates217=list=>({notes:list.filter(x=>x.selected===true&&!x.guideOnly316&&x.type!=='unknown').map(x=>({t:x.time,x:x.x,w:x.w,d:x.d,dx:x.dx||0,dir:0,f:false,gold:x.type==='goldHold'}))});
const setGuideOnly316=(q,on)=>{q.guideOnly316=on;q.selected=false;q.reviewed=false;return q;},validGuideColor317=()=>false,GUIDE_COLORS316=['#aabbcc','#bbffcc','#ffe6bb'],guidesFromRows316=()=>[];
const repairCompareCurrent13813=(issue,before,after)=>{const r={from:issue.from,to:issue.to,before:before.map(q=>[q.type,q.selected,q.guideOnly316]),after:after.map(q=>[q.type,q.selected,q.guideOnly316])};logs.push(r);return r;},repairCompareText13813=()=> ' 同一コンボの前後比較';
function setup(next,plan,issue){rows=next;p=plan;o={issue};yes=true;logs=[];messages=[];return {rows,o,logs,messages};}
function deny(){yes=false;}
return {setup,deny,crossHoldApply13875,crossHoldUndo13875,crossGuideApply13873,crossGuideUndo13873};
`;
const h=new Function(core+'\n'+stub)(),q={time:1,d:5,x:0,w:2,dx:10,type:'unknown',selected:false,reviewed:false},other={time:7,d:0,x:5,w:2,type:'tap',selected:true},i={from:3.4,to:3.6};
let v=h.setup([q,other],{q,kind:'gold',coreMatch:true},i);const original=JSON.stringify(q);assert(h.crossHoldApply13875(i));assert.equal(q.type,'goldHold');assert.deepEqual([v.logs[0].from,v.logs[0].to],[1,6]);assert.equal(v.logs[0].before[0][1],false);assert.equal(v.logs[0].after[0][1],true);assert(v.messages.at(-1).includes('同一コンボ'));assert(h.crossHoldUndo13875());assert.equal(JSON.stringify(q),original);assert.deepEqual([v.logs[1].from,v.logs[1].to],[1,6]);assert.equal(v.logs[1].before[0][1],true);assert.equal(v.logs[1].after[0][1],false);
v=h.setup([q,other],{q,kind:'gold',coreMatch:true},i);h.deny();assert(!h.crossHoldApply13875(i));assert.equal(v.logs.length,0);
const a={time:1,d:2.4,x:10,w:2,type:'unknown',selected:false,reviewed:false},b={time:3.46,d:2.54,x:5,w:2,type:'unknown',selected:false,reviewed:false};v=h.setup([a,b,other],{a,b,kind:'green'},i);assert(h.crossGuideApply13873(i));assert.equal(a.guideOnly316,true);assert.equal(b.guideOnly316,true);assert.deepEqual([v.logs[0].from,v.logs[0].to],[1,6]);assert(h.crossGuideUndo13873());assert.equal(a.guideOnly316,undefined);assert.equal(b.guideOnly316,undefined);assert.deepEqual([v.logs[1].from,v.logs[1].to],[1,6]);console.log('Full interval before/after existing numeric/score comparison at hold and guide apply/undo; cancellation has no comparison or mutation PASS');
