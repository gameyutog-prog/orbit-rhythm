const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function nearVisibleCapsBatch13862'),b=html.indexOf('function trackVisibleCaps13784',a);assert(a>=0&&b>a);
const {nearVisibleCapsBatch13862,nearVisibleCaps13784}=new Function(html.slice(a,b)+';return {nearVisibleCapsBatch13862,nearVisibleCaps13784};')();
const old=(f,b,w,h)=>['white','green','gold','pink'].flatMap(k=>nearVisibleCaps13784(f,b,w,h,k));let count=0;
function sample(W,H,palettes){
 const f=new Uint8ClampedArray(W*H*4),bg=new Uint8ClampedArray(f.length);
 for(let n=0;n<palettes.length;n++){const [color,lane,w,y]=palettes[n];for(let Y=Math.round(y*H)-2;Y<=Math.round(y*H)+2;Y++){const cell=W*(-7.68015491/1036+.14421598*720/1036*Y/H),x0=Math.round(W/2+(lane-6)*cell),x1=Math.round(W/2+(lane+w-6)*cell)-1;for(let X=x0;X<=x1;X++)f.set([...color,255],(Y*W+X)*4);}}
 const a=old(f,bg,W,H),b=nearVisibleCapsBatch13862(f,bg,W,H);assert.deepEqual(a,b);count+=a.length;return a;
}
const r=sample(576,400,[[[245,248,250],1,2,.48],[[140,245,180],4,2,.49],[[245,225,110],7,2,.50],[[245,130,220],9,2,.51],[[220,252,230],3,2,.60]]);
for(const k of ['white','green','gold','pink'])assert(r.some(q=>q.kind===k));assert(r.some(q=>q.kind==='white'&&q.lane===3&&q.w===2));assert(r.some(q=>q.kind==='green'&&q.lane===3&&q.w===2));
let seed=734681;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24;};
for(let n=0;n<36;n++){const W=240+n*8,H=160+n*6,f=new Uint8ClampedArray(W*H*4),bg=new Uint8ClampedArray(f.length);for(let i=0;i<f.length;i++){f[i]=rand();bg[i]=rand();}assert.deepEqual(nearVisibleCapsBatch13862(f,bg,W,H),old(f,bg,W,H));}
assert.deepEqual(nearVisibleCapsBatch13862(new Uint8ClampedArray(4),new Uint8ClampedArray(4),240,160),[]);assert(/caps:nearVisibleCapsBatch13862\(p\.pixels,reference,W,H(?:,cover)?\)/.test(html));
console.log('All palette overlaps, order and random masks exactly match previous four scans; visible shapes',count);
