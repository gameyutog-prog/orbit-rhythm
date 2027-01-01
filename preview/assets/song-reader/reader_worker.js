/* RHYVIA song reader: what is sung and drummed, and when. Runs in the browser only; the song never leaves the device.
 * Open-Unmix takes the voice out, Ciada's networks say which sound is heard, Magenta's drum network finds the hits.
 * Licences and changes: NOTICE.txt beside this file. */
'use strict';
const ROOT=new URL('./',self.location.href),ORT=new URL('../beat-this/',self.location.href);
importScripts(new URL('ort.wasm.min.js',ORT).href);
ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=ORT.href;
const say=(message,value)=>self.postMessage({type:'progress',message,value});
const BYTES={voice:9061618,drums:2725775,speech:9779692,listen:2397040,pairs:1127091,letters:1916807};
let tables=null,ready=null;const sessions={};

/* ---- files ---- */
async function bytes(url,size){
 let r;try{r=await fetch(url);}catch{throw Error('聴き取り用のデータを読み込めません。通信を確認してください。');}
 if(!r.ok)throw Error('聴き取り用のデータを読み込めません（'+r.status+'）。');
 const b=await r.arrayBuffer();if(size&&b.byteLength!==size)throw Error('聴き取り用のデータが途中で切れています。もう一度押してください。');return new Uint8Array(b);
}
async function runtime(){
 return ready??=(async()=>{
  const m=JSON.parse(new TextDecoder().decode(await bytes(new URL('asset_manifest.json',ORT)))).runtime,p=await Promise.all(m.parts.map(x=>bytes(new URL(x.name,ORT),x.size)));
  ort.env.wasm.wasmBinary=new Uint8Array(await new Response(new Blob(p).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  tables=JSON.parse(new TextDecoder().decode(await bytes(new URL('tables.json',ROOT))));
 })().catch(e=>{ready=null;throw e;});
}
/* The networks are kept on the device, so they are downloaded once. */
async function kept(name){
 const url=new URL(name+'.onnx',ROOT).href,store=await (self.caches?.open('rhyvia-song-reader-1')??Promise.resolve(null)).catch(()=>null);
 try{const r=await store?.match(url);if(r){const b=new Uint8Array(await r.arrayBuffer());if(b.length===BYTES[name])return b;}}catch{}
 const b=await bytes(url,BYTES[name]);try{await store?.put(url,new Response(b.slice()));}catch{}return b;
}
async function net(name){await runtime();return sessions[name]??=await ort.InferenceSession.create(await kept(name),{executionProviders:['wasm']});}
const drop=async name=>{const s=sessions[name];delete sessions[name];await s?.release?.();};
const F=(a,d)=>new ort.Tensor('float32',a,d),I64=(a,d)=>new ort.Tensor('int64',BigInt64Array.from(a,BigInt),d);

/* ---- numbers ---- */
class FFT{
 constructor(n){this.n=n;this.c=new Float64Array(n/2);this.s=new Float64Array(n/2);for(let i=0;i<n/2;i++){this.c[i]=Math.cos(2*Math.PI*i/n);this.s[i]=Math.sin(2*Math.PI*i/n);}this.r=new Uint32Array(n);const b=Math.log2(n);for(let i=0;i<n;i++){let v=0;for(let k=0;k<b;k++)v|=(i>>k&1)<<(b-1-k);this.r[i]=v;}}
 run(re,im,back){
  const n=this.n,{c,s,r}=this;for(let i=0;i<n;i++){const j=r[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
  for(let m=2;m<=n;m<<=1){const h=m>>1,q=n/m;for(let i=0;i<n;i+=m)for(let k=0,w=0;k<h;k++,w+=q){const a=i+k,b=a+h,x=c[w],y=back?s[w]:-s[w],u=re[b]*x-im[b]*y,v=re[b]*y+im[b]*x;re[b]=re[a]-u;im[b]=im[a]-v;re[a]+=u;im[a]+=v;}}
 }
}
const hann=(n,periodic)=>Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(periodic?n:n-1)));
/* The value at p percent, between neighbours, as numpy gives it. */
function percentile(a,p){if(!a.length)return 0;const s=Float32Array.from(a).sort(),x=(s.length-1)*p/100,i=Math.floor(x);return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(x-i);}
/* 44.1 kHz -> 16 kHz (x 160/441) with a windowed sinc. */
function to16k(x){
 const up=160,down=441,half=28,taps=[],cut=.94*up/down;for(let p=0;p<up;p++){const f=p/up,a=new Float64Array(2*half);let sum=0;for(let i=0;i<2*half;i++){const d=i-half+1-f,z=Math.PI*d*cut;a[i]=(d?Math.sin(z)/z:1)*(.5+.5*Math.cos(Math.PI*d/half));if(Math.abs(d)>half)a[i]=0;sum+=a[i];}for(let i=0;i<2*half;i++)a[i]/=sum;taps.push(a);}
 const n=Math.ceil(x.length*up/down),y=new Float32Array(n);for(let i=0;i<n;i++){const q=i*down,b=Math.floor(q/up),a=taps[q%up];let v=0;for(let k=0,j=b-half+1;k<2*half;k++,j++)if(j>=0&&j<x.length)v+=a[k]*x[j];y[i]=v;}return y;
}

/* ---- the voice out of the mix: Open-Unmix (UMX-HQ), its estimate used as a mask ---- */
async function separate(L,R){
 const N=4096,H=1024,B=2049,n=L.length,T=Math.floor(n/H)+1,w=hann(N,true),fft=new FFT(N),out=new Float32Array(n),norm=new Float32Array(N),s=await net('voice'),name=s.inputNames[0],STEP=512,CTX=48;
 for(let k=0;k<N;k++)for(let j=-3;j<=3;j++){const q=k+j*H;if(q>=0&&q<N)norm[k]+=w[q]*w[q];}
 const re=new Float64Array(N),im=new Float64Array(N);
 const spectrum=t=>{const a=t*H-N/2;for(let i=0;i<N;i++){const j=a+i,v=j>=0&&j<n?w[i]:0;re[i]=v?v*L[j]:0;im[i]=v?v*R[j]:0;}fft.run(re,im);};
 for(let a=0;a<T;a+=STEP){
  const b=Math.min(T,a+STEP),s0=Math.max(0,a-CTX),s1=Math.min(T,b+CTX),W=s1-s0,mag=new Float32Array(2*B*W),sl=new Float32Array((b-a)*B*2),sr=new Float32Array((b-a)*B*2);
  for(let t=s0;t<s1;t++){
   spectrum(t);
   for(let k=0;k<B;k++){const m=(N-k)%N,lr=(re[k]+re[m])/2,li=(im[k]-im[m])/2,rr=(im[k]+im[m])/2,ri=(re[m]-re[k])/2;mag[k*W+t-s0]=Math.hypot(lr,li);mag[(B+k)*W+t-s0]=Math.hypot(rr,ri);if(t>=a&&t<b){const q=((t-a)*B+k)*2;sl[q]=lr;sl[q+1]=li;sr[q]=rr;sr[q+1]=ri;}}
  }
  const o=await s.run({[name]:F(mag,[1,2,B,W])}),est=o[s.outputNames[0]].data;
  for(let t=a;t<b;t++){
   for(let k=0;k<B;k++){const i=k*W+t-s0,j=(B+k)*W+t-s0,g=Math.min(1,Math.max(0,est[i]/Math.max(mag[i],1e-8))),h=Math.min(1,Math.max(0,est[j]/Math.max(mag[j],1e-8))),q=((t-a)*B+k)*2,x=(sl[q]*g+sr[q]*h)/2,y=(sl[q+1]*g+sr[q+1]*h)/2;re[k]=x;im[k]=y;if(k&&k<N/2){re[N-k]=x;im[N-k]=-y;}}
   fft.run(re,im,true);const p=t*H-N/2;for(let i=0;i<N;i++){const j=p+i;if(j>=0&&j<n)out[j]+=re[i]/N*w[i]/norm[i];}
  }
  say('歌声を取り出しています',.05+.4*b/T);
 }
 return out;
}

/* ---- drums: Magenta's E-GMD onset network, heard without the voice ---- */
function melBank(sr,N,n,lo,hi,slaney){
 const f=x=>2595*Math.log10(1+x/700),g=m=>700*(10**(m/2595)-1),p=Array.from({length:n+2},(_,i)=>g(f(lo)+(f(hi)-f(lo))*i/(n+1))),rows=[];
 for(let b=0;b<n;b++){const a=Math.max(0,Math.floor(p[b]*N/sr)),e=Math.min(N/2,Math.ceil(p[b+2]*N/sr)),w=new Float32Array(e-a+1);for(let k=a;k<=e;k++){const q=k*sr/N;w[k-a]=Math.max(0,Math.min((q-p[b])/(p[b+1]-p[b]),(p[b+2]-q)/(p[b+2]-p[b+1])))*(slaney?2/(p[b+2]-p[b]):1);}rows.push([a,w]);}return rows;
}
const HITS=[['kick',[0],.4],['snare',[1],.3],['hat',[3],.3],['cymbal',[4,5,6],.5],['tom',[2],.5]];
async function drums(y){
 const N=2048,H=512,T=Math.floor(y.length/H)+1,w=hann(N,true),fft=new FFT(N),bank=melBank(44100,N,250,30,22050,true),db=new Float32Array(T*250),re=new Float64Array(N),im=new Float64Array(N),P=new Float32Array(N/2+1);let top=-100;
 for(let t=0;t<T;t+=2){ // two frames in one transform
  for(let i=0;i<N;i++){const j=t*H-N/2+i,k=j+H;re[i]=j>=0&&j<y.length?y[j]*w[i]:0;im[i]=k>=0&&k<y.length?y[k]*w[i]:0;}fft.run(re,im);
  for(let z=0;z<2&&t+z<T;z++){for(let k=0;k<=N/2;k++){const m=(N-k)%N,a=z?(im[k]+im[m])/2:(re[k]+re[m])/2,b=z?(re[m]-re[k])/2:(im[k]-im[m])/2;P[k]=a*a+b*b;}
   for(let b=0;b<250;b++){const [a,c]=bank[b];let v=0;for(let i=0;i<c.length;i++)v+=c[i]*P[a+i];const d=10*Math.log10(Math.max(v,1e-10));db[(t+z)*250+b]=d;if(d>top)top=d;}}
 }
 for(let i=0;i<db.length;i++)if(db[i]<top-80)db[i]=top-80;
 const s=await net('drums'),hit=new Float32Array(T*8),STEP=1500,CTX=80;
 for(let a=0;a<T;a+=STEP){const b=Math.min(T,a+STEP),c=Math.max(0,a-CTX),d=Math.min(T,b+CTX),r=(await s.run({mel:F(db.slice(c*250,d*250),[1,d-c,250])})).hits.data;hit.set(r.subarray((a-c)*8,(b-c)*8),a*8);say('ドラムを聴いています',.48+.07*b/T);}
 const out=[],dt=H/44100;for(const [kind,cols,th] of HITS){const v=new Float32Array(T);for(let t=0;t<T;t++)for(const c of cols)v[t]=Math.max(v[t],hit[t*8+c]);let last=-1;for(let t=0;t<T;t++)if(v[t]>=th&&v[t]>=(v[t-1]||0)&&v[t]>(v[t+1]||0)&&t*dt-last>.04){last=t*dt;out.push({t:+(t*dt+.005).toFixed(3),k:kind,s:+v[t].toFixed(2)});}}
 await drop('drums');return out.sort((a,b)=>a.t-b.t);
}

/* ---- where the song moves to another key: only when everything after sits some semitones away ---- */
const MAJOR=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MINOR=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
function keyChanges(y){
 const sr=22050,N=8192,H=4410,n=y.length>>1,T=1+Math.floor((n-N)/H);if(T<100)return [];
 const w=hann(N),fft=new FFT(N),re=new Float64Array(N),im=new Float64Array(N),lo=Math.ceil(90*N/sr),hi=Math.floor(2000*N/sr),peaks=[];let cx=0,cy=0;
 for(let t=0;t<T;t++){
  for(let i=0;i<N;i++){const j=(t*H+i)*2;re[i]=(y[j]+y[j+1])/2*w[i];im[i]=0;}fft.run(re,im);const m=k=>Math.hypot(re[k],im[k]),row=[];
  for(let k=lo;k<hi;k++){const a=m(k-1),b=m(k),c=m(k+1);if(b>a&&b>=c){const l=Math.log(a+1e-9),x=Math.log(b+1e-9),r=Math.log(c+1e-9),o=Math.max(-.5,Math.min(.5,.5*(l-r)/(l-2*x+r+1e-9))),p=69+12*Math.log2((k+o)*sr/N/440),v=Math.sqrt(b);row.push([p,v]);cx+=v*Math.cos(2*Math.PI*p);cy+=v*Math.sin(2*Math.PI*p);}}peaks.push(row);
 }
 const tune=Math.atan2(cy,cx)/2/Math.PI,S=[new Float64Array(12)],C=[];for(const row of peaks){const c=new Float64Array(12);let sum=1e-9;for(const [p,v] of row){c[((Math.round(p-tune)%12)+12)%12]+=v;sum+=v;}const q=S.at(-1).slice();for(let i=0;i<12;i++){c[i]/=sum;q[i]+=c[i];}C.push(c);S.push(q);}
 const unit=a=>{const m=a.reduce((x,v)=>x+v,0)/12,b=a.map(v=>v-m),z=Math.hypot(...b)||1;return b.map(v=>v/z);},turn=(a,s)=>a.map((_,i)=>a[(i-s+120)%12]),dot=(a,b)=>a.reduce((x,v,i)=>x+v*b[i],0),maj=Array.from({length:12},(_,i)=>unit(turn(MAJOR,i))),min=Array.from({length:12},(_,i)=>unit(turn(MINOR,i+9)));
 const fit=a=>maj.map((p,i)=>Math.max(dot(a,p),dot(a,min[i]))),best=a=>a.indexOf(Math.max(...a)),part=(a,b)=>unit(Array.from(S[b],(v,i)=>v-S[a][i])),dt=H/sr,W=Math.round(24/dt),R=[];
 for(let t=Math.round(10/dt);t<T-Math.round(10/dt);t+=5){const a=part(Math.max(0,t-W),t),b=part(t,Math.min(T,t+W)),pa=fit(a),pb=fit(b),ka=best(pa),kb=best(pb),s=(kb-ka+12)%12;if(!s||s===5||s===7)continue;const g=dot(turn(a,s),b)-dot(a,b);if(g>-.2)R.push([g+Math.min(pa[ka]-pa[kb],pb[kb]-pb[ka]),t,s,ka,kb]);}
 const out=[];for(const r of R.sort((a,b)=>b[0]-a[0]))if(out.every(o=>Math.abs(o[1]-r[1])>W*.8))out.push(r);
 return out.map(([,t,s,ka,kb])=>{const a=Math.max(0,t-60),b=Math.min(T,t+60);let v=0,low=Infinity,at=t;for(let i=a;i<b;i++){for(let k=0;k<12;k++)v+=C[i][k]*(maj[kb][k]+min[kb][k]-maj[ka][k]-min[ka][k]);if(v<low){low=v;at=i+1;}}return {t:+(at*dt+N/sr/4).toFixed(2),by:s<=6?s:s-12};}).sort((a,b)=>a.t-b.t);
}

/* ---- Ciada's ear: 16 kHz audio -> what sound every 20 ms is, and its inner layers ---- */
function logMel(x,hop,bands,lo,hi,width,power,lead){
 const N=512,n=lead+x.length,steps=Math.floor((n+(hop>>1))/hop),first=(hop>>1)-(width>>1),win=hann(width).map(v=>v**power),scale=f=>1127*Math.log(1+f/700),p=Array.from({length:bands+2},(_,i)=>scale(lo)+(scale(hi)-scale(lo))*i/(bands+1)),W=[];
 for(let b=0;b<bands;b++){const r=[];for(let k=0;k<256;k++){const q=scale(k*16000/N);if(q>p[b]&&q<p[b+2])r.push(k,q<=p[b+1]?(q-p[b])/(p[b+1]-p[b]):(p[b+2]-q)/(p[b+2]-p[b+1]));}W.push(r);}
 const fft=new FFT(N),re=new Float64Array(N),im=new Float64Array(N),f=[new Float64Array(width),new Float64Array(width)],out=new Float32Array(steps*bands),EPS=1.1920929e-7,P=new Float64Array(257);
 const at=i=>{let j=((i%(2*n))+2*n)%(2*n);j=Math.min(j,2*n-1-j)-lead;return j<0?0:x[j];};
 for(let t=0;t<steps;t+=2){
  re.fill(0);im.fill(0);
  for(let z=0;z<2&&t+z<steps;z++){const a=(t+z)*hop+first,g=f[z];let m=0;for(let i=0;i<width;i++){const j=a+i-lead,v=j>=0&&j<x.length?x[j]:at(a+i);g[i]=v;m+=v;}m/=width;const d=z?im:re;let prev=(g[0]-m);for(let i=0;i<width;i++){const v=g[i]-m;d[i]=(v-.97*prev)*win[i];prev=v;}}
  fft.run(re,im);
  for(let z=0;z<2&&t+z<steps;z++){for(let k=0;k<257;k++){const m=(N-k)%N,a=z?(im[k]+im[m])/2:(re[k]+re[m])/2,b=z?(re[m]-re[k])/2:(im[k]-im[m])/2;P[k]=a*a+b*b;}for(let b=0;b<bands;b++){const r=W[b];let v=0;for(let i=0;i<r.length;i+=2)v+=P[r[i]]*r[i+1];out[(t+z)*bands+b]=Math.log(Math.max(v,EPS));}}
 }
 return {a:out,steps};
}
/* Mel bands brought to the loudness of the singing, silence left out. */
function level(m,steps,lp,rows){
 const B=40,loud=new Float32Array(steps),sm=new Float32Array(steps),on=new Uint8Array(steps);for(let t=0;t<steps;t++){let v=0;for(let b=0;b<B;b++)v+=m[t*B+b];loud[t]=v/B;}
 for(let t=0;t<steps;t++){let v=0;for(let k=-2;k<=2;k++)v+=loud[Math.max(0,Math.min(steps-1,t+k))];sm[t]=v/5;}
 const lo=percentile(sm,5),hi=percentile(sm,99),th=Math.min(lo+1.5,(lo+hi)/2);for(let t=0;t<steps;t++)on[t]=sm[t]>th;
 for(let r=0;r<rows;r++)if(1-Math.exp(lp[r*127])>.2)for(let k=5;k<9;k++)if(r*4+k<steps)on[r*4+k]=1;
 const c=new Uint32Array(steps+1);for(let t=0;t<steps;t++)c[t+1]=c[t]+on[t];const live=[];for(let t=0;t<steps;t++)if(c[Math.min(t+61,steps)]>c[Math.max(t-60,0)])live.push(t);const use=live.length?live:Array.from({length:steps},(_,i)=>i);
 let top=-1e9;for(const v of m)if(v>top)top=v;top-=18;for(let i=0;i<m.length;i++)if(m[i]<top)m[i]=top;
 for(let b=0;b<B;b++){const v=percentile(use.map(t=>m[t*B+b]),90);for(let t=0;t<steps;t++)m[t*B+b]-=v;}
 if(use.length>1600){const pts=[];for(let t=0;t<steps+400;t+=400){let a=low(use,t-800),b=low(use,t+800);if(b-a<800){a=Math.max(0,Math.min(low(use,t)-400,use.length-800));b=a+800;}let x=0;const part=use.slice(a,b);for(let k=0;k<B;k++)x+=percentile(part.map(q=>m[q*B+k]),90);x/=B;pts.push(Math.sign(x)*Math.max(0,Math.abs(x)-1));}
  for(let t=0;t<steps;t++){const i=Math.floor(t/400),f=t/400-i,v=pts[i]+((pts[i+1]??pts[i])-pts[i])*f;for(let b=0;b<B;b++)m[t*B+b]-=v;}}
 for(let i=0;i<m.length;i++)m[i]=m[i]/3+1;
}
const low=(a,v)=>{let l=0,h=a.length;while(l<h){const m=(l+h)>>1;a[m]<v?l=m+1:h=m;}return l;};
async function hear(x){
 const n=160,hiss=Float32Array.from({length:16007},(_,i)=>{const v=Math.sin((i+1)*12.9898)*43758.5453;return ((v-Math.floor(v))*2-1)*.00097;});for(let a=0;a+n<=x.length;a+=n){let p=0;for(let i=a;i<a+n;i++)p+=x[i]*x[i];if(p/n<1e-9)for(let i=a;i<a+n;i++)x[i]+=hiss[i%hiss.length];}
 const pw=[];for(let a=0;a+400<=x.length;a+=400){let p=0;for(let b=a;b<a+400;b+=40){let m=0;for(let i=b;i<b+40;i++)m+=x[i];m/=40;for(let i=b;i<b+40;i++)p+=(x[i]-m)**2;}pw.push(p/400);}
 const lv=10*Math.log10(Math.max(percentile(pw,90),percentile(pw,99)/10,1e-20)),gain=10**(Math.min(Math.max(-18-lv,0),100)/20);for(let i=0;i<x.length;i++)x[i]*=gain;
 const s=await net('speech'),WIN=160000,CTX=32000,rows=Math.floor(x.length/320)+1,lp=new Float32Array(rows*127).fill(-20),ly=new Int8Array(rows*704);for(let r=0;r<rows;r++)lp[r*127]=0;let got=0;
 for(let a=0;a<x.length;){
  const last=a+WIN>=x.length||x.length-(a+WIN)<CTX,c=Math.max(0,a-CTX),seg=x.subarray(c,last?x.length:a+WIN+CTX),fb=logMel(seg,160,80,20,7600,400,.85,0);if(fb.steps<9)break;
  const o=await s.run({x:F(fb.a,[1,fb.steps,80]),x_lens:I64([fb.steps],[1])}),k=(a-c)/320,r=a/320,total=o.log_probs.dims[1],count=Math.min(last?total-k:WIN/320,rows-r);
  lp.set(o.log_probs.data.subarray(k*127,(k+count)*127),r*127);const e=o.layers.data;for(let i=0;i<count*704;i++)ly[r*704+i]=e[k*704+i];got=r+count;say('歌声を聞き取っています',.56+.34*Math.min(1,(a+WIN)/x.length));if(last)break;a+=WIN;
 }
 await drop('speech');const m=logMel(x,80,40,60,7600,320,1,40);level(m.a,m.steps,lp,got);return {lp,ly,rows:got,mel:m.a,steps:m.steps};
}

/* ---- sounds as the networks see them ---- */
const SAME={'ɡ':'g','ɚ':'ə˞','ɝ':'ɜ˞'},MARKS=['ː','ʰ','ʼ','ʷ','ʲ','ˠ','ˤ','̃','̩','̥','̚','˞','̪'];let idOf=null;
function unitsOf(ipa){idOf??=new Map(tables.tokens.map((t,i)=>[t,i]));return [...ipa].map(c=>SAME[c]||c).join('').split('').map(c=>idOf.get(c)).filter(i=>i!==undefined&&tables.table[i][0]===0&&tables.table[i].at(-2)===0);}
function describe(ipa){const k=23,f=new Float32Array(85);if(ipa===null){f[84]=1;return f;}const u=unitsOf(ipa);if(!u.length){f[83]=1;return f;}const t=tables.table;f.set(t[u[0]],0);f.set(t[u.at(-1)],k);for(let i=0;i<k;i++)f[2*k+i]=u.reduce((a,q)=>a+t[q][i],0)/u.length;MARKS.forEach((m,i)=>{f[3*k+i]=ipa.includes(m)?1:0;});f[82]=u.length>1?1:0;return f;}

/* ---- kana and English to sounds ---- */
const KANA={};{const rows={'':'アイウエオ',k:'カキクケコ',ɡ:'ガギグゲゴ',s:'サ_スセソ',z:'ザ_ズゼゾ',t:'タ__テト',d:'ダ__デド',n:'ナニヌネノ',h:'ハヒ_ヘホ',b:'バビブベボ',p:'パピプペポ',m:'マミムメモ',j:'ヤ_ユ_ヨ',r:'ラリルレロ',w:'ワ____'};
 for(const [c,r] of Object.entries(rows))[...r].forEach((k,i)=>{if(k!=='_')KANA[k]=(c?[c]:[]).concat('aiueo'[i]);});
 Object.assign(KANA,{シ:['ʃ','i'],ジ:['dʒ','i'],チ:['tʃ','i'],ヂ:['dʒ','i'],ツ:['ts','u'],ヅ:['z','u'],フ:['f','u'],ヲ:['o'],ヴ:['v','u'],ヰ:['i'],ヱ:['e'],イェ:['j','e'],ティ:['t','i'],ディ:['d','i'],トゥ:['t','u'],ドゥ:['d','u'],テュ:['t','j','u'],デュ:['d','j','u'],ン:['N'],ッ:['Q']});
 for(const [b,c] of Object.entries({キ:['k','j'],ギ:['ɡ','j'],ニ:['ɲ'],ヒ:['h','j'],ビ:['b','j'],ピ:['p','j'],ミ:['m','j'],リ:['r','j'],シ:['ʃ'],ジ:['dʒ'],チ:['tʃ'],ヂ:['dʒ']}))for(const [s,v] of Object.entries({ャ:'a',ュ:'u',ョ:'o',ェ:'e'}))KANA[b+s]=[...c,v];
 for(const [b,c] of Object.entries({ウ:'w',ヴ:'v',フ:'f',ツ:'ts',ク:'kw',グ:'ɡw'}))for(const [s,v] of Object.entries({ァ:'a',ィ:'i',ェ:'e',ォ:'o',ヮ:'a'}))KANA[b+s]=[...(c.length>1&&c!=='ts'?[...c]:[c]),v];
 for(const [s,v] of Object.entries({ァ:'a',ィ:'i',ゥ:'u',ェ:'e',ォ:'o',ャ:'a',ュ:'u',ョ:'o',ヮ:'a'}))KANA[s]=[v];}
const toKata=s=>s.normalize('NFKC').replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
function moras(kata){const o=[];for(const c of kata)if(/[ャュョァィゥェォヮ]/.test(c)&&o.length&&KANA[o.at(-1)+c])o[o.length-1]+=c;else if(/[ァ-ヺー]/.test(c))o.push(c);return o;}
/* One entry per kana: {k: shown, v: vowel, s: sounds}. ー and っ belong to the kana before. */
function readKana(shown,said){
 const a=moras(toKata(shown)),b=moras(toKata(said||shown)),same=a.length===b.length,out=[];
 b.forEach((m,i)=>{
  let s=KANA[m]||KANA[m[0]],prev=out.at(-1);const k=(same?a[i]:m).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
  if(m==='ー'||s?.[0]==='Q'||m==='ッ'){if(prev){prev.k+=k;if(m==='ー')prev.long=true;}return;}
  if(!s)return;
  if(s[0]==='N'){const n=KANA[b[i+1]]?.[0]||'';s=[/^[pbm]$/.test(n)?'m':/^(t|d|n|ts|tʃ|dʒ|z|r|ɲ)$/.test(n)?'n':'ŋ'];out.push({k,v:'n',s});return;}
  out.push({k,v:s.at(-1),s:[...s]});
 });return out;
}
const VOWEL=/[aeiouæɑɒɔəɚɛɜɝɪʊʌ]/;
async function english(words){
 const s=await net('letters'),L=tables.letters,out=[];
 for(const w of words){
  const c=[...w.toLowerCase().replace(/’/g,"'").replace(/^'+|'+$/g,'')].filter(x=>x in L.letters);if(!c.length){out.push([]);continue;}
  const known=tables.english[c.join('')];let sounds=[];
  if(known)sounds=known.split(' ');else{const row=[L.letters['<b>'],...c.map(x=>L.letters[x]),L.letters['<b>']],r=(await s.run({letters:I64(row,[1,row.length]),language:I64([0],[1]),length:new ort.Tensor('int32',Int32Array.of(row.length),[1]),first:I64([1],[1]),last:I64([1+c.length],[1])})).log_probs,q=r.data,K=r.dims[2],quiet=L.outputs.findIndex(o=>!o.length);
   for(let i=0;i<c.length;i++){const p=Array.from(q.subarray(i*K,(i+1)*K));let b=p.indexOf(Math.max(...p));if(b===quiet&&Math.exp(p[b])<L.keep_line){p[b]=-1e9;b=p.indexOf(Math.max(...p));}sounds.push(...L.outputs[b]);}}
  // one entry per syllable: every vowel takes the sounds before it, the last takes the rest
  const syl=[];let cur=[];for(let i=0;i<sounds.length;i++){const x=sounds[i],glide=VOWEL.test(x)&&VOWEL.test(sounds[i-1]||'')&&/[ɪʊ]/.test(x)&&syl.length&&!cur.length;if(glide){syl.at(-1).s.push(x);continue;}cur.push(x);if(VOWEL.test(x)){syl.push({k:'',v:{i:'i',ɪ:'i',u:'u',ʊ:'u',o:'o',ɔ:'o',ɒ:'o',e:'e',ɛ:'e',æ:'a',ɑ:'a',a:'a',ʌ:'a',ə:'a',ɚ:'a'}[x[0]]||'a',s:cur});cur=[];}}
  if(cur.length){if(syl.length)syl.at(-1).tail=cur;else syl.push({k:'',v:'',s:cur});}if(syl.length)syl[0].k=w;for(let i=1;i<syl.length;i++)syl[i].k='・';out.push(syl);
 }return out;
}
let tokenizer=null;
async function japanese(){
 return tokenizer??=new Promise((ok,no)=>{say('漢字の辞書を読み込んでいます',.1);try{importScripts(new URL('kuromoji.js',ROOT).href);}catch{return no(Error('漢字の辞書を読み込めません。ひらがなで入れると使えます。'));}
  (self.kuromoji||kuromoji).builder({dicPath:'dict/'}).build((e,t)=>e?no(Error('漢字の辞書を読み込めません。ひらがなで入れると使えます。')):ok(t));}).catch(e=>{tokenizer=null;throw e;});
}
/* Lyrics as written -> lines of words of kana. */
async function readLyrics(text){
 const lines=[];for(const raw of String(text).normalize('NFKC').replace(/([㐀-鿿々〆ヶ]+)[(《]([ぁ-ゖァ-ヺー]+)[)》]/g,' $2').split(/\r?\n/)){const line=raw.trim();if(!line||/^[\[(【].{0,24}[\])】]$/.test(line))continue;
  const words=[];for(const part of line.split(/[\s、。,.!?！？「」『』…・~〜♪☆★"()（）]+/).filter(Boolean))for(const run of part.match(/[A-Za-z'’]+|[^A-Za-z'’]+/g)||[]){
   if(/[A-Za-z]/.test(run)){const [w]=await english([run]);if(w?.length)words.push(w);continue;}
   if(/[㐀-鿿々〆ヶ\d]/.test(run)){const t=await japanese();let w=[];for(const k of t.tokenize(run)){const r=k.reading&&k.reading!=='*'?k.reading:/^[ぁ-ヺー]+$/.test(k.surface_form)?k.surface_form:'';if(!r)continue;
      const m=readKana(r,k.pronunciation&&k.pronunciation!=='*'?k.pronunciation:r);if(w.length&&!/^(助詞|助動詞)/.test(k.pos)&&k.pos_detail_1!=='接尾'&&k.pos_detail_1!=='非自立'){words.push(w);w=[];}w.push(...m);}if(w.length)words.push(w);}
   else{const m=readKana(run);if(m.length)words.push(m);}}
  if(words.length)lines.push({text:line,words});}
 return lines;
}

/* ---- lining the lyrics up ---- */
let heard=null;
/* First pass: the best single way through all lines, 20 ms at a time. Between lines anything may be heard.
 * pins: {line: seconds} given by the person; the line's first sound is held there. */
function rough(lines,pins){
 const {lp,rows}=heard,S=[],K=127;lines.forEach((l,i)=>{S.push({t:-2,line:i});l.forEach((s,k)=>{if(k)S.push({t:-1});S.push({t:k,u:s,line:i,k});});});S.push({t:-2,line:lines.length});
 const J=S.length,best=new Float32Array(rows);for(let r=0;r<rows;r++){let m=-1e9;for(let k=0;k<K;k++)m=Math.max(m,lp[r*K+k]);best[r]=m;}
 const first=new Int32Array(J),lastRow=new Int32Array(J).fill(rows),held=Object.entries(pins||{}).map(([i,t])=>[+i,Math.max(0,Math.round((t-.025)/.02))]).sort((a,b)=>a[0]-b[0]);
 for(const [line,row] of held)S.forEach((s,j)=>{const l=s.line??S[j-1]?.line;if(l===undefined)return;if(l<line||l===line&&s.t===-2)lastRow[j]=Math.min(lastRow[j],row+6);if(l>line||l===line&&s.t!==-2)first[j]=Math.max(first[j],row-6);});
 const NEG=-1e9,how=new Uint8Array(rows*J);let x=new Float64Array(J).fill(NEG),y=new Float64Array(J);const same=S.map((s,j)=>j>1&&s.t>=0&&S[j-2]?.t>=0&&s.u!==S[j-2].u),units=S.map(s=>s.t>=0?unitsOf(s.u):null);
 const obs=(r,j)=>{const s=S[j],b=best[r];if(s.t===-2)return Math.max(lp[r*K]-b,-2.2);if(s.t===-1)return Math.max(lp[r*K]-b,-7);let v=-7;for(const u of units[j])v=Math.max(v,lp[r*K+u]-b);return v;};
 x[0]=first[0]>0?NEG:obs(0,0);if(first[1]<=0)x[1]=obs(0,1);
 for(let r=1;r<rows;r++){const h=r*J;for(let j=0;j<J;j++){let v=x[j],c=0;if(j){const a=x[j-1]+(S[j].t===-2?-3:0);if(a>v){v=a;c=1;}if(same[j]&&x[j-2]>v){v=x[j-2];c=2;}}how[h+j]=c;y[j]=v<=NEG/2||r<first[j]||r>lastRow[j]?NEG:v+obs(r,j);}[x,y]=[y,x];}
 let j=x[J-1]>=x[J-2]?J-1:J-2;if(x[j]<=NEG/2)return null;const at=new Int32Array(J*2).fill(-1);let fit=0,cnt=0;
 for(let r=rows-1;r>=0;r--){at[2*j]=r;if(at[2*j+1]<0)at[2*j+1]=r;if(S[j].t>=0){fit+=obs(r,j);cnt++;}j-=how[r*J+j];}
 const out=lines.map(l=>l.map(()=>null)),score=lines.map(()=>[0,0]);S.forEach((s,j)=>{if(s.t>=0&&at[2*j]>=0){out[s.line][s.k]=[at[2*j],at[2*j+1]];for(let r=at[2*j];r<=at[2*j+1];r++){score[s.line][0]+=obs(r,j);score[s.line][1]++;}}});
 return {at:out,score:score.map(a=>a[1]?a[0]/a[1]:-9)};
}
/* Second pass: the exact place of every change of sound in a line, 5 ms at a time. */
async function exact(sounds,word,at){
 const {lp,ly,rows,mel,steps}=heard,f=at.filter(Boolean);if(!f.length)return sounds.map(()=>null);
 const a=Math.max(0,f[0][0]*4-33),b=Math.min(steps,f.at(-1)[1]*4+87),mid=(a+b)/2,half=Math.max((b-a)/2+200,1500),c=Math.max(0,Math.floor(mid-half)),d=Math.min(steps,Math.ceil(mid+half)),T=d-c,n=sounds.length;
 const r0=Math.max(0,Math.floor((c*.005-.035)/.02)),r1=Math.min(rows,Math.ceil((d*.005-.035)/.02)+2),F0=r1-r0,enc=new Float32Array(F0*704),pr=new Float32Array(F0*127),I=[],Jx=[],w=new Float32Array(T);
 for(let i=0;i<enc.length;i++)enc[i]=ly[r0*704+i]/32;for(let i=0;i<pr.length;i++)pr[i]=Math.max(lp[r0*127+i],-60);
 for(let t=0;t<T;t++){const g=Math.max(0,Math.min(rows-1,((c+t)*.005-.035)/.02)),i=Math.min(F0-1,Math.max(0,Math.floor(g)-r0));I.push(i);Jx.push(Math.min(i+1,F0-1));w[t]=g-Math.floor(g);}
 const L=await net('listen'),P=await net('pairs'),o=await L.run({mel:F(mel.slice(c*40,d*40),[T,40]),enc:F(enc,[F0,704]),lp:F(pr,[F0,127]),i:I64(I,[T]),j:I64(Jx,[T]),w:F(w,[T])}),M=b-a,cut=x=>{const y=new Float32Array(128*M);for(let k=0;k<128;k++)y.set(x.data.subarray(k*T+a-c,k*T+b-c),k*M);return F(y,[128,M]);};
 const ph=new Float32Array((n+2)*85);ph.set(describe(null),0);sounds.forEach((s,i)=>ph.set(describe(s),(i+1)*85));ph.set(describe(null),(n+1)*85);
 const q=await P.run({b0:cut(o.b0),b1:cut(o.b1),ph:F(ph,[n+2,85]),ws:F(Float32Array.from(sounds,(_,i)=>i?0:1),[n])}),pp=q.pp.data,ps=q.ps.data,sp=q.sp.data,es=o.es.data.subarray(a-c,b-c);
 const J=2*n+1,NEG=-1e9,beg=sounds.map((_,i)=>!i||word[i]!==word[i-1]),how=new Uint8Array(M*J);let x=new Float64Array(J).fill(NEG),y=new Float64Array(J);x[0]=x[1]=0;
 for(let t=1;t<M;t++){for(let j=0;j<J;j++){const i=j>>1,gap=!(j&1);let v=x[j],h=0;if(j){let e=NEG;if(gap){if(i===n||beg[i])e=x[j-1]+ps[i*M+t];}else if(beg[i])e=x[j-1]+sp[i*M+t];if(e>v){v=e;h=1;}if(!gap&&i){e=x[j-2]+pp[i*M+t];if(e>v){v=e;h=2;}}}how[t*J+j]=h;y[j]=gap?v+es[t]:v;}[x,y]=[y,x];}
 let j=x[J-1]>=x[J-2]?J-1:J-2;const res=sounds.map(()=>null);for(let t=M-1;t>=0;t--){if(j&1){const i=j>>1;res[i]=[(a+t)*.005,res[i]?res[i][1]:(a+t+1)*.005];}j-=how[t*J+j];}return res;
}
async function align(lines,pins){
 const flat=lines.map(l=>{const s=[],w=[],own=[];l.words.forEach((q,wi)=>q.forEach((m,mi)=>{[...m.s,...(m.tail||[])].forEach((x,k)=>{s.push(x);w.push(wi);own.push([wi,mi,k===m.s.findIndex(z=>VOWEL.test(z[0]))||m.s.length===1]);});}));return {s,w,own};});
 const r=rough(flat.map(f=>f.s),pins);if(!r)throw Error('歌詞が曲より長いか、指定した行の順番が合っていません。');const out=[];
 for(let i=0;i<lines.length;i++){
  const f=flat[i],e=await exact(f.s,f.w,r.at[i]),kana=[];let wi=-1,mi=-1,cur=null;
  f.own.forEach(([a,b,v],k)=>{if(a!==wi||b!==mi){wi=a;mi=b;const m=lines[i].words[a][b];cur={k:m.k,v:m.v,w:a,t:null,on:null,e:null};kana.push(cur);}const q=e[k];if(!q)return;cur.t??=q[0];if(v)cur.on=q[0];cur.e=q[1];});
  for(const k of kana){if(k.t===null)continue;k.t=+k.t.toFixed(3);k.on=+(k.on??k.t).toFixed(3);k.e=+k.e.toFixed(3);}
  out.push({text:lines[i].text,fit:+r.score[i].toFixed(2),pin:pins?.[i]!==undefined,kana:kana.filter(k=>k.t!==null)});say('歌詞を合わせています',(i+1)/lines.length);
 }return out;
}

/* ---- without lyrics: the vowels that are heard ---- */
const GROUP={a:'aɐɑʌæ',i:'iɪ',u:'uɯʊʉ',e:'eɛ',o:'oɔɒ'};
function vowels(voice){
 const {lp,rows}=heard,ids=Object.values(GROUP).map(g=>[...g].map(c=>tables.tokens.indexOf(c)).filter(i=>i>=0)),p=new Float32Array(rows*5),best=new Int8Array(rows).fill(-1);
 for(let r=0;r<rows;r++){let m=.35;for(let g=0;g<5;g++){let v=0;for(const i of ids[g])v+=Math.exp(lp[r*127+i]);p[r*5+g]=v;if(v>m){m=v;best[r]=g;}}}
 const out=[];for(let r=0;r<rows;r++)if(best[r]>=0){let e=r,s=0;while(e+1<rows&&best[e+1]===best[r])e++;for(let i=r;i<=e;i++)s=Math.max(s,p[i*5+best[i]]);out.push({t:+(r*.02+.025).toFixed(3),v:'aiueo'[best[r]],s:+s.toFixed(2)});r=e;}
 // a vowel lasts while the voice does, up to the next one
 for(let i=0;i<out.length;i++){const a=out[i],stop=Math.min(out[i+1]?.t??1e9,a.t+8),k=Math.round(a.t*50);let m=0,e=k;for(let j=k;j<k+8;j++)m=Math.max(m,voice[j]||0);while(e/50<stop&&(voice[e]||0)>m*.25)e++;a.e=+Math.max(a.t+.05,Math.min(stop,e/50)).toFixed(3);}
 return out;
}
const energy=(x,sr)=>{const h=Math.round(sr/50),n=Math.ceil(x.length/h),o=new Float32Array(n);for(let i=0;i<n;i++){let v=0;const e=Math.min(x.length,(i+1)*h);for(let j=i*h;j<e;j++)v+=x[j]*x[j];o[i]=Math.sqrt(v/h);}return o;};
/* How high the voice sings, every 20 ms, in tenths of a semitone (0 = no clear note). Own autocorrelation, 75-900 Hz. */
function melody(x,ev){
 const N=2048,w=1024,win=hann(w),fft=new FFT(N),re=new Float64Array(N),im=new Float64Array(N),n=Math.floor(x.length/320),raw=new Float32Array(n),out=new Array(n).fill(0),r0=new Float64Array(w/2);
 win.fill(0);for(let i=0;i<w;i++)win[i]=.5-.5*Math.cos(2*Math.PI*(i+.5)/w);im.fill(0);re.fill(0);re.set(win);fft.run(re,im);for(let k=0;k<N;k++){re[k]=re[k]*re[k]+im[k]*im[k];im[k]=0;}fft.run(re,im);for(let i=0;i<w/2;i++)r0[i]=re[i]/re[0];
 const top=percentile(ev,95);
 for(let t=0;t<n;t++){if((ev[t]||0)<top*.06)continue;re.fill(0);im.fill(0);const a=t*320+160-w/2;let m=0;for(let i=0;i<w;i++)m+=x[a+i]||0;m/=w;for(let i=0;i<w;i++)re[i]=((x[a+i]||0)-m)*win[i];
  fft.run(re,im);for(let k=0;k<N;k++){re[k]=re[k]*re[k]+im[k]*im[k];im[k]=0;}fft.run(re,im);const z=re[0];if(z<=1e-9)continue;let best=0,at=0;
  for(let l=17;l<214;l++){const v=re[l]/z/r0[l];if(v>=re[l-1]/z/r0[l-1]&&v>=re[l+1]/z/r0[l+1]){const q=v-.0006*l;if(q>best){best=q;at=l;}}}
  if(best>.55){const f=l=>re[l]/z/r0[l],p=f(at-1),q=f(at),s=f(at+1),d=p-2*q+s,l=at+(d?(p-s)/2/d:0);raw[t]=69+12*Math.log2(16000/l/440);}}
 // the middle of five frames, so single wrong octaves go
 for(let t=0;t<n;t++){if(!raw[t])continue;const q=[];for(let k=-2;k<=2;k++)if(raw[t+k])q.push(raw[t+k]);q.sort((a,b)=>a-b);out[t]=Math.round(q[q.length>>1]*10);}
 return out;
}
/* Stretches where something goes on: [{t,e}] with gaps shorter than `gap` closed and short ones left out. */
function stretches(ts,gap,least,count){const out=[];for(const t of ts){const l=out.at(-1);if(l&&t-l.e<gap){l.e=t;l.n++;}else out.push({t,e:t,n:1});}return out.filter(s=>s.e-s.t>=least&&s.n>=count).map(s=>({t:s.t,e:+s.e.toFixed(2)}));}

self.onmessage=async e=>{
 const m=e.data;try{
  if(m.type==='listen'){
   heard=null;const {L,R}=m;say('聴き取りの準備（初回だけ約28MB）',.01);await runtime();let v=await separate(L,R);await drop('voice');
   const mix=L,rest=R;for(let i=0;i<L.length;i++){const a=(L[i]+R[i])/2;L[i]=a;R[i]=a-v[i];}
   const hits=await drums(rest),key=keyChanges(mix),ev=energy(v,44100),em=energy(mix,44100),x=to16k(v);v=null;const mel=melody(x,ev);heard=await hear(x);
   let top=0;for(const q of em)top=Math.max(top,q);const vs=vowels(ev).filter(a=>{const k=Math.round(a.t*50);let p=0,q=0;for(let j=k;j<k+6;j++){p+=ev[j]||0;q+=em[j]||0;}return p>q*.18&&p/6>top*.01;});
   const beat=hits.filter(h=>h.k!=='cymbal'),loud=[];for(let i=0;i<em.length;i+=10){let p=0;for(let j=i;j<i+10;j++)p+=(em[j]||0)**2;loud.push(Math.round(Math.sqrt(p/10)*1e4));}self.postMessage({type:'heard',melody:mel,loud,duration:L.length/44100,drums:hits,vowels:vs,key,voice:stretches(vs.map(a=>a.t),4,1.5,4),beat:stretches(beat.map(h=>h.t),3,3,8)});
  }else if(m.type==='lyrics'){
   if(!heard)throw Error('先に曲を聴き取ってください。');const lines=await readLyrics(m.text);if(!lines.length)throw Error('歌詞が入っていません。');
   if(lines.reduce((n,l)=>n+l.words.flat().length,0)>3000)throw Error('歌詞が長すぎます（3000字まで）。');self.postMessage({type:'aligned',lines:await align(lines,m.pins)});
  }else if(m.type==='read')self.postMessage({type:'read',lines:await readLyrics(m.text)});
 }catch(err){const t=String(err?.message||err);self.postMessage({type:'error',message:/[ぁ-ん]/.test(t)?t:/memory|alloc|range/i.test(t)?'メモリが足りず、聴き取れませんでした。ほかのタブを閉じて、もう一度押してください。':'聴き取れませんでした。通信を確かめて、もう一度押してください。',detail:t});}
};
