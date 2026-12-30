const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.env.RHYVIA_TEST_HTML||path.join(__dirname,'../preview/chart-video-transfer-rhyvia-v1300.html'),'utf8');
const a=html.indexOf('function audioPulseEnvelope13807('),b=html.indexOf('\nlet audioRhythmState13807',a),c=html.indexOf('function audioRhythmFromBuffer13807('),d=html.indexOf('\nfunction renderAudioRhythm13807',c);assert(a>=0&&b>a&&c>=0&&d>c);
const {audioPulseEnvelope13807:e,audioRhythmWindows13807:w,audioRhythmFromBuffer13807:fromBuffer}=new Function(html.slice(a,b)+'\n'+html.slice(c,d)+';return {audioPulseEnvelope13807,audioRhythmWindows13807,audioRhythmFromBuffer13807};')();
const sr=16000,clicks=(seconds,events,noise=.001)=>{let seed=112;const v=new Float32Array(seconds*sr);for(let i=0;i<v.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;v[i]=(seed/2**32-.5)*noise;}for(const [n,t] of events.entries()){const a=Math.round(t*sr);for(let i=0;i<Math.min(sr*.028,v.length-a);i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;v[a+i]+=(seed/2**32-.5)*(.7+n%3*.07)*Math.exp(-i/(sr*.006));}}return v;};
const seq=(a,d,n)=>Array.from({length:n},(_,i)=>a+d*i),run=v=>w(e([v],sr,0,v.length),3);
let x=run(clicks(12,seq(.5,.5,23)));assert(x.windows.every(m=>m.candidates.some(c=>Math.abs(c.bpm-120)<3)));assert(x.windows.some(m=>m.candidates.some(c=>Math.abs(c.bpm-60)<2)));assert(x.windows.every(m=>m.notGroundTruth));
let y=run(clicks(20,[...seq(.4,.5,19),...seq(10.4,1/3,28)]));assert(y.windows[0].candidates.some(c=>Math.abs(c.bpm-120)<3));assert(y.windows.at(-1).candidates.some(c=>Math.abs(c.bpm-180)<5));assert(y.windows.some(m=>m.pulseSpacingChange));
assert(run(new Float32Array(12*sr)).windows.every(m=>m.candidates.length===0));assert(run(clicks(12,[2.1])).windows.every(m=>m.candidates.length===0));assert(run(clicks(16,[],.3)).windows.every(m=>m.candidates.length===0));
let half=run(clicks(12,seq(.5,1,11)));assert(half.windows.some(m=>m.candidates.some(c=>Math.abs(c.bpm-60)<2)));
let invalid=new Float32Array(12*sr);invalid[123]=NaN;assert.equal(e([invalid],sr,0,invalid.length),null);
let sine=new Float32Array(10*sr);for(let i=0;i<sine.length;i++)sine[i]=.2*Math.sin(2*Math.PI*440*i/sr);assert(run(sine).windows.every(m=>!m.candidates.length));
let seed2=827;const rnd=()=>((seed2=(Math.imul(seed2,1664525)+1013904223)>>>0)/2**32);for(let j=0;j<100;j++){let v=new Float32Array(10*sr),t=.3;while(t<9.8){let at=Math.floor(t*sr);for(let i=0;i<300&&at+i<v.length;i++)v[at+i]+=(rnd()-.5)*Math.exp(-i/100)*.8;t+=.12+rnd()*.8;}assert(run(v).windows.every(m=>!m.candidates.length));}
let audio=clicks(12,seq(.5,.5,23)),mock={sampleRate:sr,length:audio.length,numberOfChannels:1,getChannelData:()=>audio},z=fromBuffer(mock,2,{from:4,to:12});assert(Math.abs(z.sourceStart-4)<.001&&Math.abs(z.sourceEnd-12)<.02&&!z.partial);let partial=fromBuffer(mock,2,{from:0,to:20});assert(partial.partial&&Math.abs(partial.sourceStart-2)<.001&&Math.abs(partial.sourceEnd-14)<.02);assert.equal(fromBuffer(mock,2,{from:20,to:21}),null);
let long=clicks(180,seq(.5,.5,359)),out=w(e([long],sr,0,long.length),0);assert(out.windows.length<=30&&out.windows.every(m=>m.candidates.some(c=>Math.abs(c.bpm-120)<3)));
assert(html.includes('BPMや譜面を自動設定する機能ではありません。'));assert(html.includes("rememberAudioRhythm13807(buffer,0,range,source523,version)"));assert(html.includes('if(p.hidden){target.replaceChildren()'));
console.log('audio reference: constant, variable pulse spacing, harmonics, 100 irregular negatives, silence, scope, partial crop and bounds PASS');

