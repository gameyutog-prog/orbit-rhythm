'use strict';
/* 描画。すべて形とシェーダーだけで作る(画像素材なし)。 */
THREE.ColorManagement.enabled=false;
const col=h=>new THREE.Color(h),GOLD=col('#ffd23f'),RED=col('#ff3a2e'),WHITE=col('#ffffff');
const G={t:0,pal:null,shake:0,flash:0,chroma:0,cam:{x:0,z:0,zoom:1,cine:0,cx:0,cz:0,yaw:0}};
const WORLDS=[
 {hi:'#3aa39b',mid:'#12605f',lo:'#062c30',body:'#d8ece4',shade:'#2b6d6b',rim:'#8ff0dc',pat:0},
 {hi:'#a594e6',mid:'#4b3f9c',lo:'#1b1546',body:'#efe9ff',shade:'#5a4cae',rim:'#cbbcff',pat:1},
 {hi:'#a5c777',mid:'#3d6e42',lo:'#12301f',body:'#f2f4dc',shade:'#3f6d45',rim:'#d5f59a',pat:2},
 {hi:'#6fa4ff',mid:'#1f45b8',lo:'#091b58',body:'#e6efff',shade:'#2b52c4',rim:'#a6caff',pat:3},
 {hi:'#e3e8ea',mid:'#8a979e',lo:'#39444b',body:'#22292e',shade:'#0c1013',rim:'#ffffff',pat:4},
 {hi:'#55555c',mid:'#1a1a1e',lo:'#050506',body:'#ffffff',shade:'#77777f',rim:'#ffffff',pat:5}];
const fogU={fogC:{value:col('#000')},hot:{value:0},T:{value:0}};
const CEL_V=`varying vec3 vN,vV;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);vD=distance(cameraPosition,w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
const CEL_F=`uniform vec3 base,shade,rim,fogC;uniform float flash,glow,fogk;varying vec3 vN,vV;varying float vD;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float l=dot(n,normalize(vec3(.45,.8,.5)));vec3 c=mix(shade,base,smoothstep(.12,.17,l));c=mix(c,base*1.12,smoothstep(.72,.75,l)*.6);float f=pow(1.-max(dot(n,normalize(vV)),0.),2.6);c+=rim*smoothstep(.35,.5,f)*.55;c=mix(c,fogC,clamp((vD-26.)/60.,0.,.9)*fogk);c=mix(c,vec3(1.),flash);gl_FragColor=vec4(c*(1.+glow),1.);}`;
function cel(base,shade,rim,o={}){return new THREE.ShaderMaterial({vertexShader:CEL_V,fragmentShader:CEL_F,side:o.ds?THREE.DoubleSide:THREE.FrontSide,uniforms:{base:{value:col(base)},shade:{value:col(shade)},rim:{value:col(rim||'#000')},flash:{value:0},glow:{value:o.glow||0},fogk:{value:o.fog??1},fogC:fogU.fogC}})}
const INK=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{c:{value:col('#06080a')}},vertexShader:`void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xyz+=n*.045*(-p.z/16.);gl_Position=projectionMatrix*p;}`,fragmentShader:`uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}`});
const flat=g=>{g=g.index?g.toNonIndexed():g;g.computeVertexNormals();return g};
function part(parent,geo,mat,x=0,y=0,z=0,o={}){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(o.r)m.rotation.set(...o.r);if(o.s)m.scale.set(...o.s);if(o.ink!==0){const k=new THREE.Mesh(geo,INK);k.userData.ink=1;m.add(k)}parent.add(m);return m}
const box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),cyl=(a,b,h,n=16)=>new THREE.CylinderGeometry(a,b,h,n),sph=(r,n=20)=>new THREE.SphereGeometry(r,n,n*.7|0),tor=(r,t,n=48)=>new THREE.TorusGeometry(r,t,8,n),grp=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p&&p.add(g);return g};

/* --- 地面の予兆: 扇・線・輪を1枚の板で描く --- */
const TEL_F=`varying vec2 p;uniform float kind,prog,a0,r0,r1,w,len,fade,snap;uniform vec3 c;uniform float T;
void main(){float d=1e3,f=0.;float R=length(p);
if(kind<.5){float a=abs(atan(p.x,p.y));float da=(a-a0)*R;d=max(max(R-r1,r0-R),da);f=R/r1;}
else if(kind<1.5){d=max(abs(p.x)-w,max(-p.y,p.y-len));f=abs(p.x)/w;}
else{d=max(R-r1,r0-R);f=r0>.05?(R-r0)/(r1-r0):R/r1;}
if(d>.0)discard;float e=smoothstep(-.11,-.05,d);float fill=step(f,prog);float st=step(.5,fract((p.x+p.y)*1.1-T*.8));
float a=.14+.10*st+fill*.34;a=mix(a,1.,e);vec3 k=mix(c,vec3(1.),snap);gl_FragColor=vec4(k*(1.+snap),max(a*fade,snap*.9));}`;
const telGeo=new THREE.PlaneGeometry(1,1);telGeo.rotateX(-Math.PI/2);
function telMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{kind:{value:0},prog:{value:0},a0:{value:1},r0:{value:0},r1:{value:1},w:{value:1},len:{value:1},fade:{value:1},snap:{value:0},c:{value:col('#fff')},T:fogU.T,sz:{value:1}},vertexShader:`varying vec2 p;uniform float sz;void main(){p=vec2(position.x,position.z)*sz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*sz,0.,position.z*sz,1.);}`,fragmentShader:TEL_F})}
const telPool=[];
function telGet(kind,c,o){let m=telPool.pop();if(!m){m=new THREE.Mesh(telGeo,telMat());m.frustumCulled=false}const u=m.material.uniforms;u.kind.value=kind;u.c.value.copy(c);u.prog.value=0;u.fade.value=1;u.snap.value=0;u.a0.value=o.half||4;u.r0.value=o.r0||0;u.r1.value=o.r||1;u.w.value=o.w||1;u.len.value=o.len||1;u.sz.value=2*(kind===1?Math.max(o.len,o.w):(o.r||1))+.4;m.position.set(o.x,.03+Math.random()*.02,o.z);m.rotation.y=o.a||0;m.renderOrder=2;GFX.scene.add(m);return m}
function telPut(m){GFX.scene.remove(m);telPool.push(m)}

/* --- 斬撃の軌跡 --- */
const slashes=[];
function slashFx(x,z,a,r,c,o={}){let s=slashes.find(s=>s.t>=s.d);if(!s){const g=new THREE.RingGeometry(.35,1,40,1,0,TAU);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},half:{value:1},dir:{value:1},c:{value:col('#fff')}},vertexShader:`varying vec2 p;void main(){p=vec2(position.x,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 p;uniform float k,half,dir;uniform vec3 c;void main(){float a=atan(p.x,p.y)*dir/half;float R=length(p);if(abs(a)>1.)discard;float h=k*2.6-1.;float tr=smoothstep(h-1.3,h,a)*step(a,h);float th=smoothstep(.45+.35*abs(a),.97,R);gl_FragColor=vec4(mix(c,vec3(1.),th*tr),tr*th*(1.-k*.7));}`}));m.renderOrder=5;m.frustumCulled=false;s={m};slashes.push(s);GFX.scene.add(m)}
  const u=s.m.material.uniforms;u.half.value=o.half||1.5;u.dir.value=o.dir||1;u.c.value.copy(c);s.m.position.set(x,o.y||1,z);s.m.rotation.set(0,a,0);s.m.rotateZ(o.tilt||0);s.m.scale.setScalar(r);s.t=0;s.d=o.d||.22;s.m.visible=true}

/* --- 火花・破片・弾 (インスタンス) --- */
const PN=420,BN=420,parts=[];let pi_=0;
const tmpO=new THREE.Object3D();
function sparks(x,y,z,n,c,o={}){if(SV.set.low)n=n*.5|0;for(let i=0;i<n;i++){const a=o.a!=null?o.a+rnd(-.7,.7):rnd(TAU),v=rnd(.35,1)*(o.v||9),p=parts[pi_=(pi_+1)%PN];Object.assign(p,{x,y,z,vx:Math.sin(a)*v,vz:Math.cos(a)*v,vy:rnd(-.1,.8)*(o.v||9)*.7,t:0,d:rnd(.25,.6)*(o.d||1),s:rnd(.5,1)*(o.s||1),g:o.g??14});p.c.copy(Math.random()<.35?WHITE:c)}}
const GHOSTS=[];
const GFX={
  init(cv){const r=this.r=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});r.outputColorSpace=THREE.LinearSRGBColorSpace;r.autoClear=false;
    this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(42,1,.1,300);
    /* 空 */
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(140,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{hi:{value:col('#fff')},mid:{value:col('#888')},lo:{value:col('#000')},pat:{value:0},T:fogU.T,hot:fogU.hot},vertexShader:`varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 p;uniform vec3 hi,mid,lo;uniform float pat,T,hot;void main(){float h=p.y;vec3 c=mix(mid,hi,smoothstep(-.02,.22,h));c=mix(c,mid,smoothstep(.2,.8,h));c=mix(c,lo,smoothstep(-.05,-.5,h));float a=atan(p.x,p.z);float s=0.;
      if(pat<.5)s=step(.93,fract(a*9.549))*step(h,.35+.1*sin(floor(a*9.549)*7.));else if(pat<1.5)s=step(.5,fract((a+h*2.)*6.))*.5;else if(pat<2.5)s=step(.965,fract(h*14.+sin(a*3.)*1.2+T*.03));else if(pat<3.5)s=step(.9,fract(a*19.1+T*.04))*step(.1,h)*step(h,.4);else if(pat<4.5)s=step(.5,fract(h*9.-T*.02))*.35;else s=smoothstep(.02,.0,abs(length(vec2(a*.9,h-.32))-.24))*(.7+hot);
      gl_FragColor=vec4(mix(c,hi*1.15,s*.45),1.);}`}));this.scene.add(this.sky);
    /* 床 */
    const fg=new THREE.CircleGeometry(60,64);fg.rotateX(-Math.PI/2);
    this.floor=new THREE.Mesh(fg,new THREE.ShaderMaterial({uniforms:{hi:{value:col('#fff')},mid:{value:col('#888')},lo:{value:col('#000')},pat:{value:0},T:fogU.T,hot:fogU.hot,R:{value:13},pp:{value:new THREE.Vector2()},bp:{value:new THREE.Vector2()},inv:{value:0}},vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p;uniform vec3 hi,mid,lo;uniform float pat,T,hot,R,inv;uniform vec2 pp,bp;
      float ln(float d,float w){return 1.-smoothstep(w,w+.035,abs(d));}
      void main(){float r=length(p),a=atan(p.x,p.y);vec3 c=mix(mid*.82,lo,smoothstep(5.,26.,r));float g=0.;
      if(pat<.5){vec2 q=vec2(p.x,p.y+step(.5,fract(p.x/4.))*1.);g=max(ln(mod(p.x+1.,2.)-1.,.02),ln(mod(q.y+1.5,3.)-1.5,.02));}
      else if(pat<1.5){g=step(.0,p.x)*.55;g=max(g,ln(r-6.,.03));g=max(g,ln(r-3.,.03));}
      else if(pat<2.5){for(int i=0;i<3;i++){float k=float(i)*1.0472+.2;g=max(g,ln(mod(dot(p,vec2(cos(k),sin(k)))+1.5,3.)-1.5,.015));}g=max(g,ln(r-4.,.03));}
      else if(pat<3.5){float m=mod(a+.2618,.5236)-.2618;g=ln(m*r,.05)*step(10.3,r)*step(r,12.);float m2=mod(a+.05236,.10472)-.05236;g=max(g,ln(m2*r,.015)*step(11.4,r)*step(r,12.));g=max(g,ln(r-9.,.02));g=max(g,ln(r-4.5,.02));}
      else if(pat<4.5){g=.35*step(.5,fract(r*.5-T*.05));}
      else{g=max(ln(r-5.,.05),max(ln(r-9.,.02),ln(r-2.,.02)));}
      c=mix(c,hi,g*.32*(1.-smoothstep(10.,20.,r)*.6));
      c+=hi*hot*.35*exp(-length(p-pp)*.5);
      float e=ln(r-R,.06);c=mix(c,vec3(1.),e*.85);if(r>R)c*=.55;
      c*=1.-.45*exp(-dot(p-pp,p-pp)*5.)-.35*exp(-dot(p-bp,p-bp)*.7);
      c=mix(c,1.-c,inv);gl_FragColor=vec4(c,1.);}`}));this.scene.add(this.floor);
    this.set=grp(this.scene);
    /* 粒子 */
    const pm=new THREE.MeshBasicMaterial({color:'#fff'});this.pm=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.09,0),pm,PN);this.pm.frustumCulled=false;this.scene.add(this.pm);for(let i=0;i<PN;i++){parts.push({t:1,d:0,c:col('#fff')});this.pm.setColorAt(i,WHITE)}
    this.bm=new THREE.InstancedMesh(sph(1,12),pm.clone(),BN);this.bh=new THREE.InstancedMesh(sph(1,12),new THREE.MeshBasicMaterial({color:'#0a0608',side:THREE.BackSide}),BN);for(const m of [this.bm,this.bh]){m.frustumCulled=false;this.scene.add(m);for(let i=0;i<BN;i++)m.setColorAt(i,WHITE)}this.bm.count=this.bh.count=0;
    for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(.5,1.6,10),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthWrite:false}));m.userData.t=1;this.scene.add(m);GHOSTS.push(m)}
    /* 仕上げ */
    const V=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.qs=new THREE.Scene();this.qs.add(this.q);this.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const sm=(f,u)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
    this.mB=sm(`varying vec2 u;uniform sampler2D t;void main(){vec3 c=texture2D(t,u).rgb;float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b));float k=smoothstep(.93,1.,m)*max(smoothstep(.25,.6,m-n),smoothstep(.97,1.,n));gl_FragColor=vec4(c*k,1.);}`,{t:{value:null}});
    this.mG=sm(`varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
    this.mF=sm(`varying vec2 u;uniform sampler2D t,b;uniform float ch,fl,T,hot,gray;void main(){vec2 d=(u-.5);float r=dot(d,d);vec2 o=d*ch*r*.12;vec3 c=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b);c+=texture2D(b,u).rgb*.75;c*=1.-r*.75;float g=fract(sin(dot(u*vec2(1291.,733.)+T,vec2(12.9898,78.233)))*43758.5453);c+=(g-.5)*.035;c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),gray);c=mix(c,vec3(1.),fl);gl_FragColor=vec4(c,1.);}`,{t:{value:null},b:{value:null},ch:{value:0},fl:{value:0},T:fogU.T,hot:fogU.hot,gray:{value:0}});
    this.size();addEventListener('resize',()=>this.size())},
  size(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,SV.set.low?1:1.75);this.r.setPixelRatio(d);this.r.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();const W=w*d|0,H=h*d|0;for(const k of ['a','b1','b2'])this[k]?.dispose();
    this.a=new THREE.WebGLRenderTarget(W,H,{samples:SV.set.low?0:4});const o={depthBuffer:false};this.b1=new THREE.WebGLRenderTarget(W>>2,H>>2,o);this.b2=new THREE.WebGLRenderTarget(W>>2,H>>2,o)},
  world(i){const w=G.pal=WORLDS[i];G.wi=i;for(const m of [this.sky,this.floor]){const u=m.material.uniforms;u.hi.value.set(w.hi);u.mid.value.set(w.mid);u.lo.value.set(w.lo);u.pat.value=w.pat}fogU.fogC.value.set(w.mid);this.floor.material.uniforms.inv.value=0;
    while(this.set.children.length)this.set.remove(this.set.children[0]);const m=cel(w.mid,w.lo,w.hi),s=this.set;const B=(g,x,y,z,o)=>part(s,g,m,x,y,z,{ink:0,...o});
    if(i===0){for(let k=0;k<14;k++){const a=k/14*TAU;B(box(3.2,18+k%3*6,3.2),Math.sin(a)*27,4,Math.cos(a)*27,{r:[0,a,0]})}B(box(20,3,4),0,15,-27);B(box(26,2,5),0,19,-27)}
    if(i===1)for(let k=0;k<16;k++){const a=k/16*TAU,o=k%2;B(flat(new THREE.ConeGeometry(2.2,o?22:13,4)),Math.sin(a)*26,o?3:12,Math.cos(a)*26,{r:[o?0:Math.PI,a,0]})}
    if(i===2){for(let k=0;k<9;k++){const a=k/9*TAU+.2;B(cyl(1.1,1.1,26,12),Math.sin(a)*26,4,Math.cos(a)*26);for(const y of [0,8,15])B(cyl(2.6,2.6,.7,16),Math.sin(a)*26,y,Math.cos(a)*26);const b=(k+2)/9*TAU+.2;const L=new THREE.Vector3(Math.sin(a)*26,14,Math.cos(a)*26),M=new THREE.Vector3(Math.sin(b)*26,6,Math.cos(b)*26),c=B(cyl(.05,.05,L.distanceTo(M),4),(L.x+M.x)/2,10,(L.z+M.z)/2);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),M.sub(L).normalize())}}
    if(i===3)for(let k=0;k<6;k++){const g=B(tor(5+k%3*3,.45,40),Math.sin(k*1.05)*30,4+k%3*4,Math.cos(k*1.05)*30,{r:[k*.3,k*1.05,0]});g.userData.sp=(k%2?1:-1)*(.1+.05*k);for(let j=0;j<12;j++){const a=j/12*TAU,R=5+k%3*3;part(g,box(.6,1.4,.6),m,Math.cos(a)*(R+.6),Math.sin(a)*(R+.6),0,{ink:0,r:[0,0,a-Math.PI/2]})}}
    if(i===4)for(let k=0;k<22;k++){const a=k/22*TAU+rnd(.1);B(box(rnd(1.5,4),rnd(8,24),.25),Math.sin(a)*rnd(20,30),rnd(0,7),Math.cos(a)*rnd(22,30),{r:[rnd(-.2,.2),a+rnd(-.4,.4),rnd(-.25,.25)]})}
    if(i===5)for(let k=0;k<5;k++){const g=B(tor(19+k*5,.14,90),0,1+k*3.5,0,{r:[Math.PI/2+k*.07,k*.1,0]});g.userData.sp=.04*(k%2?1:-1)}},
  camSet(dt,px,pz,bx,bz){const c=G.cam,asp=innerWidth/innerHeight;let tx=lerp(px,bx,.38),tz=lerp(pz,bz,.38);const d=dist(px,pz,bx,bz);let z=clamp(.84+d*.028,.9,1.28)*(asp<1?clamp(1.05/asp**.62,1,1.75):1);if(c.cine>0){tx=c.cx;tz=c.cz;z=.52*(asp<1?1.5:1)}const k=c.cine>0?7:5;c.x=damp(c.x,tx,k,dt);c.z=damp(c.z,tz,k,dt);c.zoom=damp(c.zoom,z,c.cine>0?6:3,dt);const sh=G.shake*SV.set.shake,sx=rnd(-1,1)*sh*.35,sy=rnd(-1,1)*sh*.35;const hgt=c.cine>0?8.5:13.6,bk=c.cine>0?12.5:11.6;
    this.camera.position.set(c.x+sx+Math.sin(c.yaw)*bk*c.zoom,hgt*c.zoom+sy,c.z+Math.cos(c.yaw)*bk*c.zoom+sx);this.camera.lookAt(c.x+sx,.9+sy,c.z-.4);G.shake=Math.max(0,G.shake-dt*2.6)},
  fx(dt){for(let i=0;i<PN;i++){const p=parts[i];if(p.t<p.d){p.t+=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.05){p.y=.05;p.vy*=-.4;p.vx*=.7;p.vz*=.7}const k=Math.max(0,1-p.t/p.d)*p.s;tmpO.position.set(p.x,p.y,p.z);tmpO.scale.set(k*.7,k*.7,k*(1+Math.hypot(p.vx,p.vz)*.22));tmpO.rotation.set(0,Math.atan2(p.vx,p.vz),0);this.pm.setColorAt(i,p.c)}else tmpO.scale.setScalar(0);tmpO.updateMatrix();this.pm.setMatrixAt(i,tmpO.matrix)}this.pm.instanceMatrix.needsUpdate=true;this.pm.instanceColor.needsUpdate=true;
    for(const s of slashes)if(s.t<s.d){s.t+=dt;s.m.material.uniforms.k.value=clamp(s.t/s.d)}else s.m.visible=false;
    for(const g of GHOSTS){g.userData.t+=dt*3.2;g.material.opacity=Math.max(0,.4*(1-g.userData.t))}
    for(const o of this.set.children)if(o.userData.sp)o.rotation.z+=o.userData.sp*dt;G.flash=Math.max(0,G.flash-dt*4);G.chroma=damp(G.chroma,.25,5,dt)},
  bullets(list){let n=0;for(const b of list){if(n>=BN)break;tmpO.rotation.set(0,0,0);tmpO.position.set(b.x,.9,b.z);const s=b.r*(1+.12*Math.sin(G.t*18+n));tmpO.scale.setScalar(s);tmpO.updateMatrix();this.bm.setMatrixAt(n,tmpO.matrix);this.bm.setColorAt(n,b.own?WHITE:b.gold?GOLD:RED);tmpO.scale.setScalar(s*1.35);tmpO.updateMatrix();this.bh.setMatrixAt(n,tmpO.matrix);n++}this.bm.count=this.bh.count=n;this.bm.instanceMatrix.needsUpdate=this.bh.instanceMatrix.needsUpdate=true;this.bm.instanceColor.needsUpdate=true},
  pass(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.qs,this.qc)},
  render(){const r=this.r;fogU.T.value=G.t%1000;r.setRenderTarget(this.a);r.clear();r.render(this.scene,this.camera);
    this.mB.uniforms.t.value=this.a.texture;this.pass(this.mB,this.b1);for(let i=0;i<(SV.set.low?1:2);i++){const s=1+i*1.3;this.mG.uniforms.t.value=this.b1.texture;this.mG.uniforms.d.value.set(s/this.b1.width,0);this.pass(this.mG,this.b2);this.mG.uniforms.t.value=this.b2.texture;this.mG.uniforms.d.value.set(0,s/this.b1.height);this.pass(this.mG,this.b1)}
    const u=this.mF.uniforms;u.t.value=this.a.texture;u.b.value=this.b1.texture;u.ch.value=G.chroma;u.fl.value=G.flash*.75;u.gray.value=G.gray||0;this.pass(this.mF,null)},
  project(x,y,z){const v=new THREE.Vector3(x,y,z).project(this.camera);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}
};

/* --- 剣士 (プレイヤーとウツシで共用) --- */
class Scarf{constructor(c,n=13,w=.17){this.n=n;this.w=w;this.p=Array.from({length:n},()=>new THREE.Vector3(0,1.4,0));this.v=this.p.map(()=>new THREE.Vector3());const g=new THREE.BufferGeometry();this.a=new Float32Array(n*6);g.setAttribute('position',new THREE.BufferAttribute(this.a,3));const ix=[];for(let i=0;i<n-1;i++){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}g.setIndex(ix);this.m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));this.m.frustumCulled=false}
  upd(x,y,z,dt,ph){const p=this.p;p[0].set(x,y,z);for(let i=1;i<this.n;i++){const q=p[i],o=p[i-1];q.y+=(-1.1+Math.sin(G.t*6+i*.7+ph)*1.3)*dt;q.x+=Math.sin(G.t*3+i*.5+ph)*.7*dt;q.z+=.5*dt;const dx=q.x-o.x,dy=q.y-o.y,dz=q.z-o.z,l=Math.hypot(dx,dy,dz)||1,L=.17;if(l>L){q.x=o.x+dx/l*L;q.y=o.y+dy/l*L;q.z=o.z+dz/l*L}if(q.y<.15)q.y=.15}
    for(let i=0;i<this.n;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(this.n-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,w=this.w*(1-i/this.n*.55)*.5,q=p[i],k=i*6;this.a[k]=q.x-dz/l*w;this.a[k+1]=q.y+w*.7;this.a[k+2]=q.z+dx/l*w;this.a[k+3]=q.x+dz/l*w;this.a[k+4]=q.y-w*.7;this.a[k+5]=q.z-dx/l*w}this.m.geometry.attributes.position.needsUpdate=true}}
function makeFighter(c){const root=grp(GFX.scene),g=grp(root),mats=[];const M=(...a)=>{const m=cel(...a);mats.push(m);return m};const coat=M(c.coat,c.coatS,c.rim,{ds:1,fog:0}),dark=M(c.dark,c.darkS,c.rim,{fog:0}),skin=M(c.face,c.faceS,'#000',{fog:0}),blade=new THREE.MeshBasicMaterial({color:c.blade});
  const legs=[grp(g,-.14,.62,0),grp(g,.14,.62,0)];for(const l of legs){part(l,cyl(.1,.075,.6,8),dark,0,-.3,0);part(l,box(.15,.1,.28),dark,0,-.58,.06)}
  const bod=grp(g,0,.62,0);const pr=[[.44,-.18],[.4,0],[.3,.28],[.24,.5],[.27,.72],[.12,.86]].map(p=>new THREE.Vector2(...p));part(bod,flat(new THREE.LatheGeometry(pr,9)),coat);part(bod,cyl(.265,.285,.09,10),dark,0,.42,0);
  const head=grp(bod,0,1.02,0);part(head,sph(.23,16),skin,0,0,.02);const hair=flat(new THREE.IcosahedronGeometry(.285,1));part(head,hair,dark,0,.07,-.05);for(const [x,y,z,r] of [[-.17,.12,.17,.5],[0,.17,.2,.1],[.16,.13,.18,-.45],[.2,.02,-.1,-.8],[-.2,.02,-.1,.8],[0,-.05,-.24,0]])part(head,flat(new THREE.ConeGeometry(.095,.3,4)),dark,x,y,z,{r:[z>0?2.6:3.5,0,r],ink:0});if(c.mask)part(head,cyl(.2,.17,.05,8),M('#fff','#bcc4c8','#fff',{fog:0}),0,0,.19,{r:[Math.PI/2,0,0]});
  const neck=part(bod,tor(.17,.085,14),new THREE.MeshBasicMaterial({color:c.scarf}),0,.84,0,{r:[Math.PI/2,0,0],ink:0});
  const arm=grp(bod,.26,.66,0),sw=grp(arm,.06,-.3,.12);part(arm,cyl(.085,.07,.42,8),coat,.03,-.17,.04,{r:[-.25,0,.1]});const arm2=grp(bod,-.26,.66,0);part(arm2,cyl(.085,.07,.42,8),coat,-.03,-.17,.02,{r:[-.1,0,-.12]});
  part(sw,cyl(.03,.03,.3,6),dark,0,0,-.05,{r:[Math.PI/2,0,0]});part(sw,cyl(.1,.1,.03,8),dark,0,0,.1,{r:[Math.PI/2,0,0]});const bl=new THREE.Mesh(box(.035,.09,c.len||1.35),blade);bl.position.z=.12+(c.len||1.35)/2;sw.add(bl);
  const sc=[new Scarf(c.scarf),new Scarf(c.scarf,10,.14)];for(const s of sc)GFX.scene.add(s.m);
  const f={root,g,mats,legs,bod,arm,sw,head,sc,run:0,lean:0,
    /* s:{x,z,a,vx,vz,atk,ak,par,dash,down} */
    upd(s,dt){const sp=Math.hypot(s.vx,s.vz);root.position.set(s.x,0,s.z);root.rotation.y=s.a;this.run+=sp*dt*1.9;const fwd=(s.vx*Math.sin(s.a)+s.vz*Math.cos(s.a)),side=(s.vx*Math.cos(s.a)-s.vz*Math.sin(s.a)),m=clamp(sp/5);legs[0].rotation.x=Math.sin(this.run)*.85*m;legs[1].rotation.x=-Math.sin(this.run)*.85*m;
      let lx=clamp(fwd*.045,-.3,.3),lz=clamp(-side*.045,-.3,.3);if(s.dash){lx*=2.2;lz*=2.2}g.rotation.x=damp(g.rotation.x,lx,16,dt);g.rotation.z=damp(g.rotation.z,lz,16,dt);let y=Math.abs(Math.sin(this.run))*.06*m+Math.sin(G.t*2.4)*.012,by=0,ax=.5,ay=.3,az=0,sx=.75,sy=.35;
      if(s.atk>=0){const k=ease(clamp(s.ak*1.9)),d=s.atk%2?-1:1;by=lerp(-1.15,1.2,k)*-d;ax=-1.45+(s.atk===2?-.3:0);ay=lerp(1.3,-1.5,k)*d;sx=.1;sy=lerp(.9,-.9,k)*d;if(s.atk===2)y+=Math.sin(clamp(s.ak)*Math.PI)*.35}
      if(s.par){ax=-1.35;ay=-.5;by=.35;sx=-.2;sy=-1.35}
      if(s.hold){ax=-.2;ay=-1.1;by=-.6;sx=.9;sy=-1.5}
      if(s.down){y=-.35;g.rotation.x=lerp(g.rotation.x,.9,.3)}
      const kk=s.atk>=0?1:1-Math.exp(-18*dt);g.position.y=y;bod.rotation.y=lerp(bod.rotation.y,by,kk);arm.rotation.set(lerp(arm.rotation.x,ax,kk),lerp(arm.rotation.y,ay,kk),0);sw.rotation.set(lerp(sw.rotation.x,sx,kk),lerp(sw.rotation.y,sy,kk),0);head.rotation.y=-bod.rotation.y*.8;
      const q=s.a+Math.PI;sc.forEach((c,i)=>c.upd(s.x+Math.sin(q+(i?.5:-.4))*.2,1.42+y,s.z+Math.cos(q+(i?.5:-.4))*.2,dt,i*2))},
    flash(v){for(const m of mats)m.uniforms.flash.value=v},show(v){root.visible=v;for(const s of sc)s.m.visible=v},
    gone(){GFX.scene.remove(root);for(const s of sc)GFX.scene.remove(s.m)}};return f}
