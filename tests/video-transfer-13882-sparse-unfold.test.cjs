const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8').replace(/\r\n/g,'\n');
const source=s=>s.slice(s.indexOf('function observedPart232('),s.indexOf("if(typeof module==='object')module.exports={UV225"));
const remove=[
 ['if(i%L===0&&(total[i/L]<6||rowColors13882&&!(rowColors13882[i/L]&4))){i+=L-1;continue;}',''],
 ['if(total[t]<6||rowColors13882&&!(rowColors13882[t]&2))continue;',''],
 ['if(total[t]<6||rowColors13882&&!(rowColors13882[t]&1))continue;',''],
 ['if(total[t]<8||threshold>0&&!rowColors13882[t])continue;','if(total[t]<8)continue;'],
 ['if(threshold>0&&i%lanes===0&&(total[i/lanes]<3||!rowColors13882[i/lanes])){i+=lanes-1;continue;}',''],
 ['if(i%lanes===0&&(total[i/lanes]<3||!(rowColors13882[i/lanes]&1))){i+=lanes-1;continue;}','']
];
let oracle=source(html);
for(const [a,b] of remove){assert(oracle.includes(a),a);oracle=oracle.replace(a,b);}
const baseline=process.env.RHYVIA_BASE_HTML?source(fs.readFileSync(process.env.RHYVIA_BASE_HTML,'utf8')):oracle;
function factory(s){const expose='return {push,finish};';assert(s.includes(expose));const injection=`return {push,finish,arrays:()=>({acc,total,bright,luma,T,lanes,origin,bins, ...(typeof rowColors13882==='undefined'?{}:{rowColors13882})})};`;
 return new Function(s.replace(expose,injection)+';return createUnfold225;')();}
const old=factory(baseline),next=factory(source(html)),W=432,H=300,bg=new Uint8ClampedArray(W*H*4);
const fn=n=>{const a=html.indexOf('function '+n+'(');return html.slice(a,html.indexOf('\n}',a)+2);};
const sampler=new Function(html.match(/const UV225=.*?;\n/)[0]+['visualScene225','hueBin317','variablePixelSampler13764'].map(fn).join('\n')+';return variablePixelSampler13764;')();
function make(f,end){return f(W,H,bg,0,end);}
function add(a,t,x,w,c,count){for(let i=x;i<x+w;i++){a.acc[(t*a.lanes+i)*4+c]=count;a.bright[t*a.lanes+i]=c===2?count:0;a.luma[t*a.lanes+i]=count*220;}if(a.rowColors13882)a.rowColors13882[t]|=1<<c;}
function fixture(f,end,kind){const o=make(f,end),a=o.arrays();a.total.fill(12);
 if(kind==='empty')return o;
 for(let t=40;t<a.T-70;t+=kind==='dense'?11:127){let c=(t>>2)%4,x=8*((t>>4)%8),w=8+(t%3)*4;for(let k=0;k<3;k++)add(a,t+k,x,w,c,12);}
 if(kind!=='dense'){for(let t=100;t<170;t++)add(a,t,16+Math.floor((t-100)/14),16,2,12);for(let t=100;t<103;t++)add(a,t,16,16,0,7);for(let t=167;t<170;t++)add(a,t,20,16,0,7);}
 return o;}
test('complete unfold finish output equals legacy for empty, sparse, dense, and long color-crossing accumulation',()=>{
 for(const [end,kind] of [[12,'empty'],[12,'sparse'],[8,'dense'],[95,'sparse']]){const a=fixture(old,end,kind),b=fixture(next,end,kind);assert.deepEqual(b.finish(),a.finish(),kind);}
});
test('actual push builds exact color flags, including false scene and multiple colors in a time row',()=>{
 for(let i=3;i<bg.length;i+=4)bg[i]=255;const a=make(old,4),b=make(next,4),c=make(next,4),sample=sampler(W,H,bg);
 for(let n=0;n<100;n++){const p=bg.slice(),colors=[[230,235,245],[235,200,50],[80,230,125],[230,105,200]];if(n%7!==0)for(let c=0;c<4;c++){let y=70+(n+c*17)%80;for(let yy=y;yy<y+3;yy++)for(let x=180+c*9;x<192+c*9;x++){const j=(yy*W+x)*4;for(let k=0;k<3;k++)p[j+k]=colors[c][k];}}
 const ok=a.push(n/60,p);assert.equal(b.push(n/60,p),ok);assert.equal(c.push(n/60,p,null,sample(p)),ok);}
 const ar=b.arrays();for(let t=0;t<ar.T;t++){let mask=0;for(let x=0;x<ar.lanes;x++)for(let c=0;c<4;c++)if(ar.acc[(t*ar.lanes+x)*4+c])mask|=1<<c;assert.equal(ar.rowColors13882[t],mask);}
 assert.deepEqual(c.arrays(),b.arrays());const expected=a.finish();assert.deepEqual(b.finish(),expected);assert.deepEqual(c.finish(),expected);
});
test('finish stage benchmark (numeric; same output; timings informational)',{timeout:30000},()=>{
 const results=[];for(let run=0;run<3;run++)for(const [label,f] of (run%2?[['new',next],['old',old]]:[['old',old],['new',next]])){const o=fixture(f,180,'sparse'),start=performance.now(),r=o.finish();results.push({label,ms:Math.round(performance.now()-start),rows:r.rows.length,regions:r.regions});}
 assert(results.every(r=>r.rows===results[0].rows&&r.regions===results[0].regions));console.log('180s numerical accumulation finish',JSON.stringify(results));
});
