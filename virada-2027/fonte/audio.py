# Trilha da contagem 2027 - tudo sintetizado aqui, menos a voz e a torcida (ElevenLabs)
import sys,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
S=sys.argv[1]; SR=48000; DUR=86.0; N=int(SR*DUR); T0=60.0
rng=np.random.default_rng(2027)
def filt(x,f,k,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),k,output='sos'),x,axis=0)
def rd(f):
    sr,x=wavfile.read(f); x=x.astype(float)/32768; return x if x.ndim>1 else np.stack([x,x],1)
bus={k:np.zeros((N,2)) for k in('bed','hits','voice','crowd','music')}
def put(b,t,x,g=1.0,pan=0.0):
    if x.ndim==1: x=np.stack([x*np.sqrt((1-pan)/2)*1.414,x*np.sqrt((1+pan)/2)*1.414],1)
    i=int(round(t*SR)); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i)
    if n>0: bus[b][i:i+n]+=x[:n]*g
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-t/d)
# ---- reverb (ruido decrescente estereo) ----
def ir(d,hi): n=int(d*SR*1.6); t=np.arange(n)/SR; x=rng.normal(size=(n,2))*np.exp(-t/(d/3.2))[:,None]; x=filt(filt(x,hi,'low'),180,'high'); x[:int(.012*SR)]*=.2; return x/np.sqrt((x**2).sum(0))
hall=ir(2.6,5200); arena=ir(1.5,6500)
def wet(x,h): return np.stack([fftconvolve(x[:,c],h[:,c]) for c in(0,1)],1)
# ---- instrumentos ----
def boom(d=1.6,f0=120,f1=42,noise=.35):
    n=int(d*SR);t=np.arange(n)/SR;f=f1+(f0-f1)*np.exp(-t*22);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/(d*.26)); c=filt(rng.normal(size=n),2600,'low')*np.exp(-t*38)*noise; return np.tanh((x+c)*1.7)*.8
def clap(d=.35): n=int(d*SR);t=np.arange(n)/SR;e=sum(np.where(t>=o,np.exp(-(t-o)*(95 if o<.028 else 20)),0) for o in(0,.011,.021,.03));return filt(rng.normal(size=n),[900,6500],'band')*e*.5
def beep(f,d=.16): n=int(d*SR);t=np.arange(n)/SR;return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t))*env(n,.002,d*.35)
def riser(d,lo=300,hi=9000):
    n=int(d*SR);t=np.arange(n)/n;w=rng.normal(size=(n,2));o=np.zeros((n,2));K=24
    for k in range(K):
        a,b=n*k//K,n*(k+1)//K;p0=max(0,a-2000);c=lo*(hi/lo)**(k/K);seg=filt(w[p0:b],[c*.7,min(c*1.5,22000)],'band',1)[a-p0:];o[a:b]=seg
    return o*(t**2.2)[:,None]*.5
def saw(f,n,det): 
    t=np.arange(n)/SR; o=np.zeros((n,2))
    for i,dd in enumerate(det):
        ph=(f*(1+dd)*t+rng.random())%1; dt=f/SR; s=2*ph-1
        s-=np.where(ph<dt,-(ph/dt-1)**2,0)+np.where(ph>1-dt,((ph-1)/dt+1)**2,0)
        p=(i/(len(det)-1)-.5)*1.5; o[:,0]+=s*np.sqrt((1-p*.9)/2); o[:,1]+=s*np.sqrt((1+p*.9)/2)
    return o/len(det)
m=lambda k:440*2**((k-69)/12)
# ==== 60 -> 11: cama discreta, sem contagem ====
n=int(50*SR); t=np.arange(n)/SR; pad=np.zeros((n,2))
for k,g in((38,.9),(45,.6),(50,.45),(57,.28),(62,.2),(66,.12)):
    for c in(0,1): pad[:,c]+=g*np.sin(2*np.pi*m(k)*(1+(.0011 if c else -.0011))*t+c)*(.75+.25*np.sin(2*np.pi*t*(.05+.013*(k%5))+k+c))
pad=np.tanh(pad*.7)*(np.minimum(t/2.5,1)*(.45+.55*(t/50)**1.5))[:,None]; pad[-int(.35*SR):]*=np.linspace(1,0,int(.35*SR))[:,None]
put('bed',0,pad,.17)
for s in range(30,50):   # pulsacao grave crescente
    put('bed',s,boom(.7,70,40,.05),.10+.20*(s-30)/20)
r=riser(9.6); put('bed',50-9.62,r,.34)
# ==== 10 -> 1: som de contagem, 1 batida por segundo exato ====
for i in range(10):
    k=10-i; t0=50.0+i; g=.80+.022*i
    put('hits',t0,boom(1.5,130+6*i,44),g*.78); put('hits',t0,clap(),.20+.03*i); put('hits',t0,beep(880 if k>3 else 1174.66,.18),.12)
    put('hits',t0-.32,riser(.32,900,7000),.42)                    # vento do numero entrando
    if k<=5: put('hits',t0+.5,boom(.7,95,48,.2),.34+.05*(5-k))
    if k<=3:
        for q in(.25,.75): put('hits',t0+q,boom(.5,95,50,.2),.30)
sn=riser(4.0,500,11000); put('hits',T0-4.04,sn,.62)
for j in range(48):       # rufo final
    x=j/48; tt=57+2.93*x; h=filt(rng.normal(size=int(.09*SR)),[700,7000],'band')*np.exp(-np.arange(int(.09*SR))/SR*45); put('hits',tt,h,.07+.24*x**1.6,(-1)**j*.3)
put('hits',T0,boom(3.6,150,34,.9),1.25); put('hits',T0,filt(rng.normal(size=(int(3*SR),2)),2500,'high')*np.exp(-np.arange(int(3*SR))/SR*1.7)[:,None],.16)
put('hits',T0+19,boom(3.0,140,36,.8),.85)
# ---- voz: cada palavra comeca no segundo exato ----
def words(f):
    x=rd(f);mo=x.mean(1);h=int(.005*SR);e=np.sqrt(np.convolve(mo**2,np.ones(480)/480,'same'))[::h];on=e>.018;seg=[];s=None;last=0
    for i,o in enumerate(on):
        if o:
            s=i if s is None else s; last=i
        elif s is not None and i-last>26: seg.append((s*h,last*h));s=None
    if s is not None:seg.append((s*h,last*h))
    out=[]
    for a,b in seg:
        a=max(0,a-int(.012*SR));b=min(len(mo),b+int(.06*SR));w=mo[a:b].copy();w[:240]*=np.linspace(0,1,240);w[-1200:]*=np.linspace(1,0,1200);out.append(w/np.sqrt((w**2).mean())*.16)
    return out
A,B=words(S+'/audio_src/v1.wav'),words(S+'/audio_src/v2.wav'); assert len(A)==11 and len(B)==11,(len(A),len(B))
def pitch(w,st): # sobe/desce o tom pela velocidade (so para o coro)
    r=2**(st/12);return np.interp(np.arange(0,len(w)-1,r),np.arange(len(w)),w)
def comp(w): return np.tanh(filt(w,95,'high')*3.2)*.42
rep=[]
for i in range(11):
    t0=50.0+i if i<10 else T0+.55
    put('voice',t0,comp(A[i]),1.0)
    g=.10+.022*i                                    # coro da galera: camadas atrasadas, desafinadas e abertas no estereo
    for q in range(16):
        w=pitch((A,B)[q%2][i],rng.uniform(-3.2,5.5)); put('crowd',t0+rng.uniform(.015,.13),filt(w,[250,5200],'band'),g*rng.uniform(.5,1),rng.uniform(-.95,.95))
    rep.append((round(t0,2),round(len(A[i])/SR,2)))
print('voz (inicio, duracao):',rep)
# ==== FELIZ 2027 ====
cr=rd(S+'/audio_src/crowd.wav'); cr=cr/np.sqrt((cr**2).mean())*.12; L=len(cr); f=int(2.5*SR); fi=np.sqrt(np.linspace(0,1,f))[:,None]
c1=cr.copy(); c1[-f:]*=fi[::-1]; put('crowd',T0+.02,c1,1.15); c2=cr.copy()[:,::-1]; c2[:f]*=fi; put('crowd',T0+15.046-2.5,c2,1.05)
for tt,p in((.45,-.6),(.9,.6),(1.4,0),(1.85,-.7),(2.3,.7),(2.8,-.3),(3.3,.4),(19.55,.6),(19.8,-.6),(20.35,0),(20.8,.7),(21.15,-.7),(21.7,.3),(22.15,-.4),(22.65,.6),(23.15,-.6),(23.65,.1)):
    put('crowd',T0+tt,boom(1.0,85,38,.9),.26,p); nn=int(.9*SR);tk=np.arange(nn)/SR; put('crowd',T0+tt+.12,filt(rng.normal(size=nn)*(rng.random(nn)>.985),3200,'high')*np.exp(-tk*3.5),.55,p)
bpm=126;bt=60/bpm;st=T0+1.0;bars=12;prog=[(50,(62,66,69,74)),(57,(61,64,69,73)),(59,(62,66,71,74)),(55,(62,67,71,74))]
M=np.zeros((N,2));bass=np.zeros((N,2));kick=[]
for b in range(bars):
    root,ch=prog[b%4];t0=st+b*4*bt
    if t0>DUR-.2:break
    n=int(4*bt*SR);x=np.zeros((n,2))
    for k in ch: x+=saw(m(k),n,(-.007,-.003,0,.004,.008))
    e=np.minimum(np.arange(n)/SR/.01,1);e[-400:]*=np.linspace(1,0,400);x*=e[:,None]; i=int(t0*SR);j=min(N,i+n);M[i:j]+=x[:j-i]*.30
    y=saw(m(root-12),n,(-.002,0,.002))+np.sin(2*np.pi*m(root-12)*np.arange(n)/SR)[:,None]*.9;y*=e[:,None];bass[i:j]+=filt(y,420,'low')[:j-i]*.34
    for q in range(4):
        kick.append(t0+q*bt)
        if q%2: put('music',t0+q*bt,clap(),.34)
        hh=filt(rng.normal(size=int(.06*SR)),7500,'high')*np.exp(-np.arange(int(.06*SR))/SR*70);put('music',t0+(q+.5)*bt,hh,.16,.25)
    mel=[0,2,3,2,1,2,3,3] if b%2==0 else [3,2,1,2,0,1,2,1]
    for q,z in enumerate(mel):
        nn=int(.55*SR);w=saw(m(ch[z]+12),nn,(-.004,0,.004))*np.exp(-np.arange(nn)/SR*7)[:,None];put('music',t0+q*bt/2,filt(w,5200,'low'),.20)
duck=np.ones(N)
for k in kick:
    i=int(k*SR);w=int(.30*SR);j=min(N,i+w)
    if i<N: duck[i:j]=np.minimum(duck[i:j],(.18+.82*(np.arange(w)/w)**.8)[:j-i]); put('music',k,boom(.45,150,48,.25),.62)
M=filt(M,3800,'low');bus['music']+=(M*.9+bass)*duck[:,None]
fade=np.ones(N);fi=int(1.6*SR);fade[-fi:]=np.linspace(1,0,fi)**1.4
# ---- mix ----
def ad(k,h,g): w=wet(bus[k],h)[:N]; return bus[k]+w*g
mix=ad('bed',hall,.25)*1.0+ad('hits',hall,.22)*.62+ad('voice',arena,.13)*1.5+ad('crowd',arena,.45)*.62+ad('music',arena,.12)*.42
def bp(x): return filt(x.mean(1),[300,4000],'band')
vb=bp(ad('voice',arena,.13)*1.5); ob=bp(mix-ad('voice',arena,.13)*1.5)
print('voz x resto (dB, 300-4000 Hz):',[round(float(10*np.log10((vb[int(a*SR):int((a+d)*SR)]**2).mean()/(ob[int(a*SR):int((a+d)*SR)]**2).mean())),1) for a,d in rep])
# musica e torcida abrem espaco para "FELIZ ANO NOVO"
mix*=fade[:,None]; mix=filt(mix,28,'high')
# limitador com antecipacao
g0=1.18; x=mix*g0; pk=np.abs(x).max(1); w=int(.004*SR); from scipy.ndimage import maximum_filter1d,uniform_filter1d
pk=maximum_filter1d(pk,2*w+1); gr=np.minimum(1,.80/np.maximum(pk,1e-6)); gr=np.minimum.accumulate(gr.reshape(-1)[::1]) if False else gr
from scipy.signal import lfilter
rel=np.exp(-1/(.11*SR)); y=np.empty(N); c=1.0
gl=gr.tolist()
for i in range(N):
    v=gl[i]; c=v if v<c else 1-(1-c)*rel if 1-(1-c)*rel<v else v; y[i]=c
y=uniform_filter1d(y,w); out=np.clip(x*y[:,None],-.82,.82)
wavfile.write(S+'/trilha.wav',SR,(out*32767).astype(np.int16)); print('pico',np.abs(out).max())
