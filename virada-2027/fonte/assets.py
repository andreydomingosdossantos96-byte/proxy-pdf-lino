import sys,numpy as np,struct
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, zoom
S=sys.argv[1]; F=S+'/fonts/'
from fontTools.ttLib import TTFont
import os
if not os.path.exists(F+'pjs800.ttf'):
    for w in (600,800):
        f=TTFont(f'{S}/npm/node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-{w}-normal.woff2'); f.flavor=None; f.save(F+f'pjs{w}.ttf')
out=open(S+'/assets.bin','wb'); names=[]
def put(name,a,meta):
    # name[16], w,h int32, meta 4 floats, float32 data
    a=a.astype('<f4'); out.write(struct.pack('<16sii4f',name.encode(),a.shape[1],a.shape[0],*meta)); out.write(a.tobytes()); names.append((name,a.shape,meta))
def raster(text,font,cap,pad,track=0,xs=1.0,ss=4):
    """returns SDF in cap-height units, centred; cap = cap height px in the output"""
    f0=ImageFont.truetype(F+font,1000); b=f0.getbbox('H'); ch=b[3]-b[1]
    f=ImageFont.truetype(F+font,1000*cap*ss/ch); b=f.getbbox('H'); top=b[1]; capss=b[3]-b[1]
    x=0; xsn=[]
    if track==0: w=f.getlength(text)
    else:
        for c in text: xsn.append(x); x+=f.getlength(c)+track*capss
        w=x-track*capss
    P=int(pad*cap*ss); im=Image.new('L',(int(w)+2*P,capss+2*P),0); d=ImageDraw.Draw(im)
    if track==0: d.text((P,P-top),text,font=f,fill=255)
    else:
        for c,xx in zip(text,xsn): d.text((P+xx,P-top),c,font=f,fill=255)
    if xs!=1: im=im.resize((int(im.width*xs),im.height),Image.LANCZOS)
    W=im.width//ss*ss; H=im.height//ss*ss; m=np.asarray(im)[:H,:W]>127
    s=np.where(m,edt(m)-.5,-(edt(~m)-.5))
    s=s.reshape(H//ss,ss,W//ss,ss).mean((1,3))/capss
    return s,W/capss,H/capss
def glyph(name,text,font,cap,pad,**k):
    s,w,h=raster(text,font,cap,pad,**k); put(name,s,(w,h,w-2*pad*k.get('xs',1),0)); return s,w,h
# big numerals 10..1 (heavy) + blurred pyramids for the light field
for n in range(1,11):
    s,w,h=glyph(f'big{n}',str(n),'pjs800.ttf',900,.12,xs=1.10)
    # blur pyramid: square canvas 12 cap-heights wide at low res
    R=640; ext=7.0; yy,xx=np.mgrid[0:R,0:R]; X=((xx+.5)/R-.5)*ext; Y=((yy+.5)/R-.5)*ext
    from scipy.ndimage import map_coordinates
    u=(X/w+.5)*s.shape[1]-.5; v=(Y/h+.5)*s.shape[0]-.5
    sd=map_coordinates(s,[v,u],order=1,mode='constant',cval=-1)
    px=ext/R; cov=np.clip(sd/px+.5,0,1)
    for l,sig in enumerate((0.012,.03,.07,.16,.34)):
        put(f'bl{n}_{l}',gf(cov,sig/px),(ext,ext,sig,0))
# rolling digits 60..11
adv=[]
f=ImageFont.truetype(F+'pjs600.ttf',1000)
for d in '0123456789': glyph(f'dig{d}',d,'pjs600.ttf',620,.12,xs=1.14)
# celebration rows and hero
glyph('feliz','FELIZ','rob1000w.ttf',420,.14,track=.02)
glyph('y2027','2027','rob1000w.ttf',420,.14,track=.02)
glyph('hero','2027','rob1000w.ttf',900,.12,track=.02)
glyph('herof','FELIZ','rob1000w.ttf',500,.12,track=.02)
# captions
for n,t,tr in (('faltam','FALTAM',.55),('segundos','SEGUNDOS PARA 2027',.55),('c2026','2026',.18),('c2027','2027',.18),('msg','QUE VENHA O MELHOR ANO DAS NOSSAS VIDAS',.42)):
    glyph(n,t,'mona600w.ttf',90,.3,track=tr)
out.close()
for n in names:
    if not n[0].startswith('bl'): print(n)
