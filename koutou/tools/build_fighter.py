"""VRoid の CC0 サンプル(HairSample_Male.vrm)から、ゲーム用の軽い闘士モデル models/fighter.js を作る。
使い方: python3 tools/build_fighter.py HairSample_Male.vrm
服・髪・目は明るさだけを残し、色はゲーム側(rig.js の SKINS)で塗る。"""
import sys,io,json,struct,base64,os
import numpy as np
from PIL import Image
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:]
assert J['extensions']['VRM']['meta']['licenseName']=='CC0'
def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];c=NC[a['type']];r=np.frombuffer(B,CT[a['componentType']],a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0));return r.reshape(-1,c) if c>1 else r
def img(i):
    v=J['bufferViews'][J['images'][i]['bufferView']];o=v.get('byteOffset',0);return Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGBA')
MORPH={'angry':7,'blink':10,'wide':18,'talk':23,'grin':30,'teeth':28,'brow':9}
def take(key,morph=False):
    o={k:[] for k in 'PNUJWF'};M=[];base=0
    for m in J['meshes']:
        for p in m['primitives']:
            if key not in J['materials'][p['material']]['name']:continue
            a=p['attributes'];F=acc(p['indices']).astype(int);u,inv=np.unique(F,return_inverse=True)
            for k,q in zip('PNUJW',('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')):o[k].append(acc(a[q])[u].astype(float))
            o['F'].append(inv.reshape(-1,3)+base);base+=len(u)
            if morph:M.append(np.stack([acc(p['targets'][i]['POSITION'])[u] for i in MORPH.values()],1))
    r={k:np.vstack(v) for k,v in o.items()}
    if morph:r['M']=np.vstack(M)
    return r
def gray(i,size,lo,hi):
    a=np.asarray(img(i).resize(size,Image.LANCZOS)).astype(float);L=np.clip((a[...,:3]@[.3,.59,.11]-lo)/(hi-lo),0,1)*255;o=a.copy();o[...,:3]=L[...,None];return Image.fromarray(o.astype(np.uint8),'RGBA')
parts={'face':('Face_00_SKIN',1),'mouth':('FaceMouth',1),'white':('EyeWhite',1),'iris':('EyeIris',1),'brow':('FaceBrow',1),'lash':('FaceEyelash',1),'line':('FaceEyeline',1),'skin':('Body_00_SKIN',0),'top':('Tops',0),'pants':('Bottoms',0),'shoes':('Shoes',0),'hair':('_HAIR',0)}
T={'face':img(8),'mouth':img(4).resize((256,256)),'white':img(7).resize((512,256)),'iris':gray(5,(1024,512),0,150),'brow':gray(0,(512,128),0,255),'lash':gray(12,(512,128),0,255),'line':gray(13,(512,128),0,255),'skin':img(15).resize((1024,1024),Image.LANCZOS),'top':gray(17,(1024,1024),60,240),'pants':gray(18,(1024,1024),0,75),'shoes':gray(19,(512,512),10,75),'hair':gray(20,(512,1024),10,85)}
ALPHA=('iris','brow','lash','line','hair','skin','top','pants')
SK=J['skins'][0];buf=bytearray();views=[];accs=[];out={'asset':{'version':'2.0','copyright':'CC0 base: pixiv VRoid HairSample_Male'},'scene':0,'images':[],'textures':[],'materials':[],'meshes':[],'extensionsUsed':['EXT_texture_webp']}
def view(d,t=None):
    while len(buf)%4:buf.append(0)
    views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(d),**({'target':t} if t else {})});buf.extend(d);return len(views)-1
def put(a,ct,ty,t=34962,mm=False,norm=False):
    a=np.ascontiguousarray(a.astype(CT[ct]));r={'bufferView':view(a.tobytes(),t),'componentType':ct,'count':len(a),'type':ty}
    if mm:r['min']=a.min(0).tolist();r['max']=a.max(0).tolist()
    if norm:r['normalized']=True
    accs.append(r);return len(accs)-1
par={c:i for i,k in enumerate(J['nodes']) for c in k.get('children',[])};need=set()
for i in SK['joints']:
    while i is not None and i not in need:need.add(i);i=par.get(i)
nodes=[];new={}
def walk(i):
    me=len(nodes);new[i]=me;k=J['nodes'][i];nodes.append({'name':k['name'],'translation':k.get('translation',[0,0,0])});ch=[walk(c) for c in k.get('children',[]) if c in need]
    if ch:nodes[me]['children']=ch
    return me
root=[walk(i) for i in sorted(need) if i not in par];mn=[];tri=0
for name,(key,mo) in parts.items():
    m=take(key,mo)
    if name=='skin': # 服の下の肌は消す(はみ出し防止)
        X=np.abs(m['P'][:,0]);Y=m['P'][:,1];ok=(X>.5)|((Y>1.39)&(X<.115));m['F']=m['F'][ok[m['F']].any(1)]
    im=T[name];bio=io.BytesIO();al=name in ALPHA;(im if al else im.convert('RGB')).save(bio,'WEBP',quality=86,method=6)
    out['images'].append({'bufferView':view(bio.getvalue()),'mimeType':'image/webp'});q=len(out['images'])-1;out['textures'].append({'extensions':{'EXT_texture_webp':{'source':q}}})
    out['materials'].append({'name':name,'alphaMode':'BLEND' if name in('iris','brow','lash','line') else 'OPAQUE','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':1,'baseColorTexture':{'index':q}}})
    w=m['W']/m['W'].sum(1,keepdims=True);k=np.round(w*255);k[np.arange(len(k)),k.argmax(1)]+=255-k.sum(1);N=m['N']/np.maximum(1e-9,np.linalg.norm(m['N'],axis=1,keepdims=True));tri+=len(m['F'])
    p={'attributes':{'POSITION':put(m['P'],5126,'VEC3',mm=True),'NORMAL':put(N,5126,'VEC3'),'TEXCOORD_0':put(m['U'],5126,'VEC2'),'JOINTS_0':put(np.where(k>0,m['J'],0),5121,'VEC4'),'WEIGHTS_0':put(k,5121,'VEC4',norm=True)},'indices':put(m['F'].ravel(),5123 if len(m['P'])<65536 else 5125,'SCALAR',34963),'material':len(out['materials'])-1}
    me={'name':name,'primitives':[p]}
    if 'M' in m:p['targets']=[{'POSITION':put(m['M'][:,i],5126,'VEC3',mm=True)} for i in range(m['M'].shape[1])];me['extras']={'targetNames':list(MORPH)}
    out['meshes'].append(me);mn.append(len(nodes));nodes.append({'name':name,'mesh':len(out['meshes'])-1,'skin':0})
out.update(nodes=nodes,scenes=[{'nodes':root+mn}],skins=[{'joints':[new[i] for i in SK['joints']],'inverseBindMatrices':put(acc(SK['inverseBindMatrices']),5126,'MAT4',None)}],bufferViews=views,accessors=accs)
while len(buf)%4:buf.append(0)
out['buffers']=[{'byteLength':len(buf)}];js=json.dumps(out,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
glb=struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../models/fighter.js'),'w').write('// tools/build_fighter.py が生成。元モデル: VRoid HairSample_Male (pixiv, CC0)\nwindow.FIGHTER_GLB="'+base64.b64encode(glb).decode()+'";\n')
print('triangles',tri,'KB',len(glb)//1024)
for nme in ['C_Hips','C_Spine','C_Neck','C_Head','L_UpperArm','L_LowerArm','L_Hand','L_UpperLeg','L_LowerLeg','L_Foot']:
    i=next(i for i,k in enumerate(J['nodes']) if k['name']=='J_Bip_'+nme);p=np.zeros(3);q=i
    while q is not None:p+=J['nodes'][q].get('translation',[0,0,0]);q=par.get(q)
    print(nme,p.round(3))
print({tuple(np.round(k.get('rotation',[0,0,0,1]),3)) for k in J['nodes']})
