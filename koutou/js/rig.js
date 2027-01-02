'use strict';
/* 闘士の見た目。骨は「手・足をどこへ置くか」で動かす(IK)。姿勢の座標は 前=+z / 上=+y / 右手=-x、単位はm。 */
THREE.ColorManagement.enabled=false;
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hex=h=>new THREE.Color(h);
const SKINS={
  kai:{hair:['#2a130d','#6b2c17','#c9622a','#ffc27a'],top:['#5a1c0e','#c2430f','#f06d16','#ffa24a'],pants:['#0d0e16','#1e2030','#343850','#565c7e'],shoes:['#3b3b46','#c9c6c0','#f4f1ea','#ffffff'],iris:['#3a0f00','#b23a00','#ff8a1f','#ffe08a'],brow:'#4a2114',line:'#1c0d0c',skin:'#fff',aura:'#ff7a1e',aura2:'#ffe27a',sash:'#f4efe4',gaunt:'#23253a'},
  shion:{hair:['#4a4f74','#8d95bd','#d5dcf2','#ffffff'],top:['#0c0a18','#1d1836','#372c63','#6a58a8'],pants:['#0a0910','#171522','#2a2740','#4b466e'],shoes:['#08080c','#15141c','#2a2836','#565268'],iris:['#14003a','#5a1fd0','#a66bff','#ecd9ff'],brow:'#8b90b4',line:'#15122a',skin:'#f3ecf6',aura:'#8a4bff',aura2:'#dcc2ff',sash:'#7a3cff',gaunt:'#d9dcef'}};
const LIGHT={dir:{value:V3(.52,.8,-.1).normalize()},tint:{value:hex('#ffffff')},shade:{value:hex('#8c86b8')},rim:{value:hex('#cfe0ff')},rimK:{value:.55},bo:{value:0}};
const SKIN_V=`#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
varying vec3 vN,vV;varying vec2 vU;uniform float ink,plan;uniform vec3 dir;
void main(){vU=uv;
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vec3 n=normalize(mat3(modelMatrix)*objectNormal);
if(plan>.5){w.xyz-=dir*(w.y/dir.y);w.y=.018;}
if(ink>0.){float d=distance(cameraPosition,w.xyz);w.xyz+=n*ink*clamp(d*.32,.8,4.);}
vN=n;vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
const SKIN_F=`varying vec3 vN,vV;varying vec2 vU;uniform sampler2D map;uniform vec3 dir,tint,shade,rim,glow,flashC;uniform float rimK,flash,ink,plan,cut,unlit,spec,bo;uniform vec3 inkC;
void main(){if(plan>.5){gl_FragColor=vec4(0.,0.,0.,.42);return;}vec4 t=texture2D(map,vU);if(t.a<cut)discard;
if(ink>0.){gl_FragColor=vec4(mix(mix(inkC,vec3(0.),bo),flashC,flash),1.);return;}
vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(vV);float l=dot(n,dir)*.5+.5;float k=smoothstep(.50,.56,l+ (1.-unlit)*0.);k=max(k,unlit);
vec3 c=t.rgb*mix(shade,vec3(1.),k)*tint;c+=t.rgb*spec*smoothstep(.80,.86,dot(n,normalize(dir+v)))*.5;
float f=pow(1.-max(dot(n,v),0.),3.);c+=rim*smoothstep(.34,.5,f)*rimK*(1.-unlit)*(.35+.65*l);c+=glow;c=mix(c,flashC,flash);
if(bo>.5)c=vec3(step(.52,l+f*.25+(unlit>.5?.1:0.)));gl_FragColor=vec4(c,t.a);}`;
function skinMat(map,o={}){return new THREE.ShaderMaterial({vertexShader:SKIN_V,fragmentShader:SKIN_F,side:o.side??THREE.DoubleSide,transparent:!!o.alpha,depthWrite:!o.alpha&&!o.plan,polygonOffset:!!o.back,polygonOffsetFactor:o.back||0,polygonOffsetUnits:o.back||0,uniforms:{map:{value:map},dir:LIGHT.dir,tint:LIGHT.tint,shade:LIGHT.shade,rim:LIGHT.rim,rimK:LIGHT.rimK,bo:LIGHT.bo,glow:{value:o.glow||hex('#000')},flash:o.flash||{value:0},flashC:o.flashC||{value:hex('#fff')},ink:{value:o.ink||0},inkC:{value:hex(o.inkC||'#140d16')},plan:{value:o.plan?1:0},cut:{value:o.cut??.5},unlit:{value:o.unlit||0},spec:{value:o.spec||0}}})}
function ramp(img,stops){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height),a=d.data,l=new Uint8Array(768),q=stops.map(hex),n=q.length-1;for(let i=0;i<256;i++){const t=i/255*n,k=Math.min(n-1,t|0),f=t-k;for(let j=0;j<3;j++)l[i*3+j]=255*(q[k].toArray()[j]*(1-f)+q[k+1].toArray()[j]*f)}for(let i=0;i<a.length;i+=4){const g=a[i]*3;a[i]=l[g];a[i+1]=l[g+1];a[i+2]=l[g+2]}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const RIG={src:null,tex:{},async load(){const s=atob(window.FIGHTER_GLB),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);window.FIGHTER_GLB=null;const g=await new THREE.GLTFLoader().parseAsync(a.buffer,'');this.src=g.scene;g.scene.traverse(m=>{if(m.isMesh){m.name=m.material.name;this.tex[m.name]=m.material.map;m.material.map.colorSpace=THREE.NoColorSpace;
  if(m.name==='face'){const p=m.geometry.attributes.position,N=m.geometry.attributes.normal,v=V3(),q=V3();for(let i=0;i<p.count;i++){v.set(p.getX(i)*.9,(p.getY(i)-1.62)*.5,p.getZ(i)+.01).normalize();q.fromBufferAttribute(N,i).lerp(v,.88).normalize();N.setXYZ(i,q.x,q.y,q.z)}}}})}};

/* 姿勢。書いていない項目は BASE から取る */
const BASE={hp:[0,-.07,0],hr:[0,-.55,0],cr:[.08,-.1,0],hd:[0,0,0],lh:[.17,1.3,.42],rh:[-.14,1.22,.27],le:[.7,-1,-.2],re:[-.7,-1,-.3],lf:[.13,0,.26],rf:[-.15,0,-.24],lk:[.25,0,1],rk:[-.45,0,1],lt:[0,.15,0],rt:[0,-.75,0],gl:1,gr:1};
const PKEYS=Object.keys(BASE);
const P=o=>{const r={};for(const k of PKEYS)r[k]=o[k]!==undefined?o[k]:BASE[k];return r};
const mixPose=(a,b,t,o)=>{for(const k of PKEYS){const p=a[k],q=b[k];if(typeof p==='number')o[k]=p+(q-p)*t;else{const r=o[k];for(let i=0;i<3;i++)r[i]=p[i]+(q[i]-p[i])*t}}return o};
const clonePose=p=>{const r={};for(const k of PKEYS)r[k]=typeof p[k]==='number'?p[k]:p[k].slice();return r};

const _q=()=>new THREE.Quaternion(),_e=new THREE.Euler();
const qe=(x,y,z)=>{const q=_q().setFromEuler(_e.set(x,y,z,'YXZ'));q.x=-q.x;q.z=-q.z;return q}; // ゲーム向き→モデル向き
const mv=a=>V3(-a[0],a[1],-a[2]);
const _m=new THREE.Matrix4(),_m2=new THREE.Matrix4();
function aim(d0,n0,d,n){_m.makeBasis(d0,n0,V3().crossVectors(d0,n0));_m2.makeBasis(d,n,V3().crossVectors(d,n));return _q().setFromRotationMatrix(_m2.multiply(_m.transpose()))}
class Body{
  constructor(skin){const K=this.skin=SKINS[skin],g=this.g=new THREE.Group(),r=this.r=new THREE.Group(),b=this.b=THREE.cloneSkinned(RIG.src);g.add(r);r.add(b);b.rotation.y=Math.PI;this.B={};this.flash={value:0};this.flashC={value:hex('#fff')};this.hairG={value:hex('#000')};this.eyeG=hex('#000');
    const ms=[];b.traverse(n=>{if(n.isBone||/^(J_|Hair|Root)/.test(n.name))this.B[n.name.replace('J_Bip_','')]=n;if(n.isMesh)ms.push(n)});const T={};for(const k of ['hair','top','pants','shoes','iris'])T[k]=ramp(RIG.tex[k].image,K[k]);for(const k of ['brow','lash','line'])T[k]=ramp(RIG.tex[k].image,[k==='brow'?K.brow:K.line,k==='brow'?K.brow:K.line]);
    const F={flash:this.flash,flashC:this.flashC},shadow=skinMat(null,{plan:1});shadow.transparent=true;shadow.stencilWrite=true;shadow.stencilFunc=THREE.EqualStencilFunc??514;shadow.stencilRef=0;shadow.stencilZPass=THREE.IncrementStencilOp??7682;
    this.face=[];for(const m of ms){const n=m.name,al=['iris','brow','lash','line'].includes(n);m.material=skinMat(T[n]||RIG.tex[n],{...F,alpha:al&&n!=='iris',cut:n==='iris'?.5:al?.02:['skin','top','pants','hair'].includes(n)?.5:0,unlit:al||n==='white'||n==='mouth'?1:0,spec:n==='hair'?.35:n==='shoes'?.2:0,glow:n==='hair'?this.hairG.value:n==='iris'?this.eyeG:undefined,back:n==='skin'?2:0});m.frustumCulled=false;m.renderOrder=al?(n==='iris'?1:n==='brow'?3:2):0;if(m.morphTargetInfluences)this.face.push(m);
      const add=(mat,ro)=>{const k=new THREE.SkinnedMesh(m.geometry,mat);k.bind(m.skeleton,m.bindMatrix);k.frustumCulled=false;k.renderOrder=ro;if(m.morphTargetInfluences)k.morphTargetInfluences=m.morphTargetInfluences;m.parent.add(k);return k};
      if(!al&&n!=='white'&&n!=='mouth'){add(skinMat(T[n]||RIG.tex[n],{...F,ink:n==='face'?.0022:.0034,side:THREE.BackSide,cut:.5,inkC:n==='skin'||n==='face'?'#6b2f2a':'#140d16'}),0)}
      if(['hair','skin','top','pants','shoes','face'].includes(n))add(shadow,-1)}
    const q=this.B;this.len={};for(const s of ['L_','R_']){this.len[s+'a']=q[s+'LowerArm'].position.length();this.len[s+'f']=q[s+'Hand'].position.length();this.len[s+'t']=q[s+'LowerLeg'].position.length();this.len[s+'s']=q[s+'Foot'].position.length()}
    this.hipRest=q.C_Hips.position.clone();this.hairB=Object.keys(q).filter(k=>/^HairJoint/.test(k)||/Hood/.test(k)&&!/end/.test(k)).map((k,i)=>({b:q[k],i,hood:/Hood/.test(k)}));this.cur=clonePose(BASE);this.lag={x:0,z:0,vx:0,vz:0,p:V3(),y:0,up:0};this.pos={lh:V3(),rh:V3(),lf:V3(),rf:V3(),ch:V3(),hd:V3()};
  }
  limb(sh,parentQ,p0,L1,L2,target,pole,rest,nrm,up,low){const d=target.clone().sub(p0);let L=d.length();const mx=(L1+L2)*.998;if(L>mx){d.multiplyScalar(mx/L);L=mx}if(L<.08){L=.08}d.normalize();const n=V3().crossVectors(d,pole).normalize();if(n.lengthSq()<.5)n.copy(nrm);const c=clamp((L1*L1+L*L-L2*L2)/(2*L1*L),-1,1),s=Math.sqrt(1-c*c),side=V3().crossVectors(n,d),u=d.clone().multiplyScalar(c).addScaledVector(side,s),el=p0.clone().addScaledVector(u,L1),v=p0.clone().addScaledVector(d,L).sub(el).normalize();
    const q1=aim(rest,nrm,u,n),q2=aim(rest,nrm,v,n);up.quaternion.copy(parentQ.clone().invert().multiply(q1));low.quaternion.copy(q1.clone().invert().multiply(q2));return{q:q2,end:el.addScaledVector(v,L2)}}
  /* p: 姿勢, dt: 髪などの揺れの時間 */
  pose(p,dt,t,o={}){const B=this.B,c=p,hip=this.hipRest.clone().add(mv(c.hp)),hq=qe(...c.hr);B.C_Hips.position.copy(hip).sub(V3().setFromMatrixPosition(_m.identity()));B.C_Hips.quaternion.copy(hq);const s3=qe(c.cr[0]/3,c.cr[1]/3,c.cr[2]/3);let pos=hip.clone(),q=hq.clone();const step=(n,l)=>{pos.add(B[n].position.clone().applyQuaternion(q));q.multiply(l);B[n].quaternion.copy(l)};step('C_Spine',s3);step('C_Chest',s3);step('C_UpperChest',s3);const cq=q.clone(),cp=pos.clone();this.pos.ch.copy(cp);
    const np=cp.clone().add(B.C_Neck.position.clone().applyQuaternion(cq)),want=qe(...c.hd),rel=cq.clone().invert().multiply(want),half=_q().slerp(rel,.45);B.C_Neck.quaternion.copy(half);B.C_Head.quaternion.copy(half.clone().invert().multiply(rel));
    for(const [s,h,e,w,x] of [['L_','lh','le','gl',-1],['R_','rh','re','gr',1]]){const shp=cp.clone().add(B[s+'Shoulder'].position.clone().applyQuaternion(cq)),tg=mv(c[h]),sd=tg.clone().sub(shp).normalize(),sq=_q().setFromUnitVectors(V3(x,0,0),V3(x,0,0).applyQuaternion(cq).lerp(sd,.16).normalize());const sw=sq.multiply(cq);B[s+'Shoulder'].quaternion.copy(cq.clone().invert().multiply(sw));const ap=shp.add(B[s+'UpperArm'].position.clone().applyQuaternion(sw));const r=this.limb(0,sw,ap,this.len[s+'a'],this.len[s+'f'],tg,mv(c[e]),V3(x,0,0),V3(0,-x,0),B[s+'UpperArm'],B[s+'LowerArm']);this.pos[h].copy(r.end);
      B[s+'Hand'].quaternion.identity();const g=c[w];for(const f of ['Index','Middle','Ring','Little'])for(const k of [1,2,3])B[s+f+k].quaternion.setFromEuler(_e.set(0,0,-x*(.12+g*(k===1?1.25:1.45)),'XYZ'));B[s+'Thumb1'].quaternion.setFromEuler(_e.set(0,-x*.6*g,-x*.65*g));B[s+'Thumb2'].quaternion.setFromEuler(_e.set(0,-x*.8*g,0))}
    for(const [s,f,k,tt] of [['L_','lf','lk','lt'],['R_','rf','rk','rt']]){const lp=hip.clone().add(B[s+'UpperLeg'].position.clone().applyQuaternion(hq)),a=c[f],tg=mv([a[0],a[1]+.121,a[2]]);const r=this.limb(0,hq,lp,this.len[s+'t'],this.len[s+'s'],tg,mv(c[k]),V3(0,-1,0),V3(1,0,0),B[s+'UpperLeg'],B[s+'LowerLeg']);this.pos[f].copy(r.end);B[s+'Foot'].quaternion.copy(r.q.clone().invert().multiply(qe(...c[tt])))}
    this.pos.hd.copy(np).y+=.16;
    /* 髪 */
    const L=this.lag,gp=this.g.position,yaw=this.g.rotation.y,h=Math.max(dt,.008),dx=(gp.x-L.p.x)/h,dz=(gp.z-L.p.z)/h,dy=(gp.y-L.p.y)/h;L.p.copy(gp);const fw=clamp((dx*Math.sin(yaw)+dz*Math.cos(yaw))*.05,-.7,.7),sd=clamp((dx*Math.cos(yaw)-dz*Math.sin(yaw))*.05,-.6,.6);for(let i=0;i<2;i++){L.vx+=((fw-L.x)*130-L.vx*13)*h/2;L.vz+=((sd-L.z)*130-L.vz*13)*h/2;L.x+=L.vx*h/2;L.z+=L.vz*h/2}L.up=damp(L.up,(o.up||0)+clamp(-dy*.03,-.25,.5),7,dt);
    for(const l of this.hairB){const r=Math.sin(t*(2+L.up*9)+l.i*1.7)*(.02+L.up*.09),u=L.up;const px=l.b.position.x,pz=l.b.position.z,m=Math.hypot(px,pz)||1;const k=l.hood?.7:1;l.b.quaternion.copy(qe((L.x+r)*k-(pz/m)*-u*.75*k,0,(L.z+r*.6)*k+(px/m)*u*.75*k))}
    /* 顔 */
    const f=this.fc=this.fc||{};const w=o.face||{},bl=(t+ (this.skin===SKINS.kai?1.3:0))%3.9;for(const k of ['angry','blink','wide','talk','grin','teeth','brow'])f[k]=damp(f[k]||0,k==='blink'?Math.max(w.blink||0,bl<.14?1:0):w[k]||0,k==='blink'?45:16,Math.max(dt,.001));for(const m of this.face)for(const k in f)m.morphTargetInfluences[m.morphTargetDictionary[k]]=f[k]}
  /* 手足や胸の位置をワールド座標で */
  at(k,o=V3()){this.g.updateMatrixWorld(true);return this.b.localToWorld(o.copy(this.pos[k]))}
}
