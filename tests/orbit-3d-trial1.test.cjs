// Plays preview/orbit-3d-trial1.html with real key and touch events. Run: node tests/orbit-3d-trial1.test.cjs
const {chromium}=require('playwright'),path=require('path'),assert=require('assert')
const url='file://'+path.join(__dirname,'../preview/orbit-3d-trial1.html'),shots=process.env.SHOTS
const jobs={
 async keys(b){ // EXPERT with the keyboard, including long notes
  const p=await open(b,960,540);await p.click('#songs button:nth-child(2)');await p.click('#levels button:nth-child(3)');await p.click('#go')
  await p.waitForFunction(()=>__orbit3d.state==='play')
  await p.evaluate(()=>{let o=__orbit3d,code=['KeyD','KeyF','KeyJ','KeyK'],ev=(t,c)=>window.dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true}))
   for(const n of o.notes){let c=code[Math.floor((n.x+n.w/2)/3)];setTimeout(()=>ev('keydown',c),(n.t-o.time())*1000);setTimeout(()=>ev('keyup',c),(n.t+(n.d?n.d+.03:.04)-o.time())*1000)}})
  if(shots){await p.waitForTimeout(16000);await p.screenshot({path:shots+'/keys.png'})}
  await p.waitForFunction(()=>__orbit3d.state==='result',null,{timeout:55000})
  const r=await p.evaluate(()=>({c:__orbit3d.count,n:__orbit3d.notes.length,best:JSON.parse(localStorage['orbit3d.v1']).best}));if(shots)await p.screenshot({path:shots+'/result.png'})
  assert.equal(r.c.reduce((a,v)=>a+v),r.n,'every note judged once');assert(r.c[3]<=r.n*.03,'misses '+r.c);assert(r.best['1-2']>0);return r
 },
 async fail(b){ // nobody plays: the life runs out, and a retry starts clean
  const p=await open(b,480,300);await p.click('#go');await p.waitForFunction(()=>__orbit3d.state==='result',null,{timeout:30000})
  assert.match(await p.textContent('#card'),/FAILED/);await p.click('[data-do=retry]');await p.waitForFunction(()=>__orbit3d.state==='play')
  const r=await p.evaluate(()=>({c:__orbit3d.count,hp:__orbit3d.hp}));assert.deepEqual(r,{c:[0,0,0,0],hp:100});return r
 },
 async pause(b){ // song time stands still while paused
  const p=await open(b,480,300);await p.click('#go');await p.waitForFunction(()=>__orbit3d.state==='play'&&__orbit3d.time()>.5)
  await p.keyboard.press('Escape');const a=await p.evaluate(()=>__orbit3d.time());await p.waitForTimeout(1500);const c=await p.evaluate(()=>__orbit3d.time());assert.equal(a,c)
  await p.click('[data-do=resume]');await p.waitForFunction(()=>__orbit3d.state==='play');const d=await p.evaluate(()=>__orbit3d.time());assert(Math.abs(d-a)<.4,'jump '+(d-a));return {jump:d-a}
 },
 async touch(b){ // taps, slides and flicks with pointer events on a phone-sized page
  const p=await open(b,390,844);if(shots)await p.screenshot({path:shots+'/phone.png'});await p.click('#go');await p.waitForFunction(()=>__orbit3d.state==='play')
  await p.evaluate(()=>{let o=__orbit3d,c=document.getElementById('c'),id=9,ev=(t,i,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:i,pointerType:'touch',clientX:x,clientY:y,bubbles:true}))
   for(const n of o.notes){let i=++id,x0=n.x+n.w/2,at=(f,t)=>setTimeout(f,(t-o.time())*1000)
    at(()=>ev('pointerdown',i,o.lane(x0),700),n.t-(n.f?.01:0))
    if(n.f)at(()=>ev('pointermove',i,o.lane(x0),660),n.t+.005)
    if(n.d)for(let u=0;u<=1;u+=.05)at(()=>ev('pointermove',i,o.lane(x0+n.dx*(.5-.5*Math.cos(Math.PI*u))),700),n.t+u*n.d)
    at(()=>ev('pointerup',i,o.lane(x0),660),n.t+(n.d?n.d+.06:.05))}})
  await p.waitForFunction(()=>__orbit3d.time()>17,null,{timeout:40000});if(shots)await p.screenshot({path:shots+'/touch.png'})
  const r=await p.evaluate(()=>({c:__orbit3d.count,kinds:__orbit3d.notes.filter(n=>n.s===2).reduce((a,n)=>(a[(n.f?'flick':n.d?'hold':'tap')+(n.q===3?' miss':' ok')]=(a[(n.f?'flick':n.d?'hold':'tap')+(n.q===3?' miss':' ok')]||0)+1,a),{})}))
  assert(r.kinds['flick ok']&&r.kinds['hold ok']);assert(r.c[3]<=2,JSON.stringify(r));return r
 }
}
const errors=[];async function open(b,width,height){const p=await b.newPage({viewport:{width,height}});p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>m.type()==='error'&&errors.push(m.text()));await p.goto(url);await p.waitForTimeout(600);return p}
;(async()=>{let bad=0;await Promise.all(Object.entries(jobs).map(async([k,f])=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});try{console.log('ok  ',k,JSON.stringify(await f(b)))}catch(e){bad++;console.log('FAIL',k,e.message)}await b.close()}))
if(errors.length){bad++;console.log(errors)}process.exitCode=bad?1:0})()
