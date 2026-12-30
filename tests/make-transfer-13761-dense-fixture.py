from PIL import Image, ImageDraw
import subprocess,math
W,H=432,300
F=60; D=8
p=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(F),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','17','-g','60','-pix_fmt','yuv420p','-movflags','+faststart','-y','dense-test.mp4'],stdin=subprocess.PIPE)
bg=Image.new('RGB',(W,H),(12,18,30)); d=ImageDraw.Draw(bg)
for lane in range(13):
 d.line((W*(.449+.102*lane/12),H*.150,W*(.125+.750*lane/12),H*.709),fill=(76,81,104),width=1)
d.line((W*.125,H*.709,W*.875,H*.709),fill=(225,176,244),width=3)
notes=[(1.3,0,3,5.3)]+[(1.85+i*.22,4+(i%2)*3,2,.16) for i in range(19)]+[(1.5+i*.28,9,2,0) for i in range(17)]
def y(t,hit):return .057+(.709-.057)*math.exp(3.519*(t-hit))
def box(q,l,w):
 scale=.102+(.750-.102)*(q-.150)/(.709-.150)
 return (W*(.5+scale*(l/12-.5)),H*q,W*(.5+scale*((l+w)/12-.5)),H*q)
for i in range(F*D):
 t=i/F; im=bg.copy();g=ImageDraw.Draw(im)
 for hit,l,w,hold in notes:
  if hold:
   b=max(.15,y(t,hit+hold));a=min(.709,y(t,hit))
   if a>b and b<.709 and a>.15:
    x1,z1,x2,_=box(a,l,w);x3,z2,x4,_=box(b,l,w)
    g.polygon([(x1,z1),(x2,z1),(x4,z2),(x3,z2)],fill=(196,155,28) if l==0 else (30,170,109))
  for h in (hit,hit+hold) if hold else (hit,):
   q=y(t,h)
   if .15<=q<=.709:
    x1,yy,x2,_=box(q,l,w); thick=max(2,round((q-.12)*11))
    g.rectangle((x1,yy-thick,x2,yy),fill=(255,240,110) if l==0 else (123,255,189) if hold else (246,248,255))
 p.stdin.write(im.tobytes())
p.stdin.close();assert p.wait()==0
