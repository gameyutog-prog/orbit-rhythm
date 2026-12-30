const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_SOURCE||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
function fn(name){const p=html.indexOf('function '+name+'('),q=html.indexOf('\nfunction ',p+10);assert(p>=0&&q>p);return html.slice(p,q).split('\nif(typeof module')[0].split('\n//')[0];}
const start=html.indexOf('// Same-hue cross-section evidence.'),end=html.indexOf('// 13784: direct bright cap observation',start);assert(start>=0&&end>start);
const {M,P,J,C,F,R,S}=new Function(['guideFingerprint316','guideShape316','validRibbonPath225'].map(fn).join('\n')+'\n'+html.slice(start,end)+';return {M:fixedColorMapFor13788,P:crossColorPlan13786,J:crossColorAttach13788,C:crossColorCollect13788,F:crossColorFinish13788,R:crossColorReview13786,S:guideFingerprint316};')();
const as={time:3,d:1,x:2,w:2,type:'hold'},bs={time:4.15,d:1,x:6,w:2,type:'hold'},rival={time:3,d:2,x:5,w:2,type:'unknown',hue317:3},pair={a:as,b:bs,rival,from:4,to:4.15,kind:'green',selected:true},rows=[as,bs,rival],scopes=[{start:0,end:8}],map=M(scopes,3.519,8);
assert.equal(map(as),map(bs));assert.equal(map(rival).clock(2),2);assert.equal(map(as).clock(-.1),null);assert.equal(M([{start:0,end:8},{start:2,end:6}],3.519,8)(as),null);assert.equal(M(scopes,0,8)(as),null);
const plan=P([pair],map,8);assert.equal(plan.targets.length,1);
const jobs=new Map(),target=t=>{const index=Math.round(t*60);return {index,time:index/60,seek:index/60+.003};};
J(plan,jobs,target);const count=jobs.size;J(plan,jobs,target);assert.equal(jobs.size,count);assert([...jobs.values()].every(j=>new Set(j.colors.map(x=>x.i+':'+x.k)).size===j.colors.length));
const W=576,H=400,B=W*H*4,bg=new Uint8Array(B),frame=new Uint8Array(B);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;bg.set([12,18,30,255],p);const cell=W*(-7.68015491/1036+.14421598*720/1036*y/H),lane=6+(x-W/2)/cell;frame.set(lane>=3.5&&lane<6?[35,182,123,255]:lane>=6&&lane<8.5?[35,142,100,255]:[12,18,30,255],p);}
for(const j of jobs.values()){C(plan,j,j.f.time+.001,frame,bg,W,H);C(plan,j,j.f.time,frame,bg,W,H);C(plan,j,j.f.time,frame,bg,W,H);}
assert(plan.targets[0].sections.every(s=>s.observations.length<=4&&s.observations.every(v=>Math.abs(v.pts*60-Math.round(v.pts*60))<1e-8)));
const before=rows.map(S),bad=F(plan,'bad');assert.equal(bad.planned,0);assert.equal(as.crossColor13786,undefined);
const out=F(plan,'fixed');assert(out.sections>=8&&out.layers>=8);assert.equal(out.alternatives,0);assert.deepEqual(rows.map(S),before);assert.equal(R(as,rows,8)[0].clock,'fixed');assert.equal(R(as,[as,bs,rival,{...rival}],8).length,0);
console.log('16 fixed/shared exact-frame runner guards PASS');