import numpy as np,subprocess,wave
R=44100;D=40.2;N=int(D*R);rng=np.random.default_rng(7);m=np.zeros(N);x=np.zeros(N)
def add(b,s,t,g=1):
    i=int(t*R);
    if i<0:s=s[-i:];i=0
    n=min(len(s),N-i)
    if n>0:b[i:i+n]+=s[:n]*g
def tt(d):return np.arange(int(d*R))/R
def lp(s,f):
    F=np.fft.rfft(s);q=np.fft.rfftfreq(len(s),1/R);return np.fft.irfft(F/(1+(q/f)**4),len(s))
def hp(s,f):return s-lp(s,f)
def kick():t=tt(.32);return np.sin(2*np.pi*(48*t+ (150-48)/28*(1-np.exp(-28*t))))*np.exp(-t*11)
def clap():t=tt(.2);n=hp(rng.standard_normal(len(t)),900);return lp(n,7000)*(np.exp(-t*30)+.6*np.exp(-np.abs(t-.018)*160))*.32
def hat(d=.05):t=tt(d);return hp(rng.standard_normal(len(t)),7000)*np.exp(-t*80)*.25
def pluck(f,d=.5,b=7):t=tt(d);return sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(b+k*4))/k**1.3 for k in range(1,6))*.3
def bass(f,d):t=tt(d);return np.tanh(1.6*np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(1,t*200)*np.minimum(1,(d-t)*40)*.5
def whoosh(d=.35,f0=500,f1=5000):
    t=tt(d);n=rng.standard_normal(len(t));a=lp(n,f0)*3;b=hp(lp(n,f1),700);p=t/d;return (a*(1-p)+b*p)*np.sin(np.pi*p)**2*.5
def pop(f=520):t=tt(.11);return np.sin(2*np.pi*(f*t+f*.9*t*t*4))*np.exp(-t*38)
def thump():t=tt(.4);return np.sin(2*np.pi*(55*t+4*(1-np.exp(-30*t))))*np.exp(-t*10)+lp(rng.standard_normal(len(t)),900)*np.exp(-t*45)*.8
def ding(f=1318):t=tt(1.1);return sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(4+k*3))/k for k in(1,2,3.01))*.35
def tick():t=tt(.03);return hp(rng.standard_normal(len(t)),2500)*np.exp(-t*220)*.6
B=60/104;ch=[(220,261.6,329.6),(174.6,220,261.6),(130.8*2,329.6,392),(196,246.9,293.7)];ro=[55,43.65,65.4,49]
t0=.42;k=0
while t0+k*B/2<D-.2:
    t=t0+k*B/2;b=k/2;bar=int(b//4)%4;mudo=11<t<12.1;cheio=t>=12.1 or t<11
    if not mudo:
        if k%2==0 and (int(b)%2==0 or t>21.2):add(m,kick(),t,.95)
        if k%4==2 and t>6:add(m,clap(),t,.8)
        if t>6 and k%2==1:add(m,hat(),t,.8)
        if t>17.4:add(m,hat(.03),t+B/4,.4)
        if k%8 in(0,3,6):add(m,bass(ro[bar],B*.45),t,.75)
        c=ch[bar];add(m,pluck(c[(k*2)%3]*(2 if k%4==3 else 1)),t,.55)
        if t>21.2:add(m,pluck(c[(k+1)%3]*2,.3,12),t+B/4,.28)
    k+=1
m[int(39.0*R):]*=np.linspace(1,0,N-int(39.0*R))**1.5
S=lambda s,t,g:add(x,s,t,g)
S(whoosh(.4),.02,.5);S(thump(),.42,1);S(whoosh(.35),1.95,.4);S(pop(420),2.05,.5);S(whoosh(.6),4.52,.55);S(pop(360),4.68,.4);S(thump(),5.12,.7);S(ding(1046),5.14,.35)
for i,t in enumerate([6.97,7.8,8.92]):S(pop(480+i*90),t,.7)
for i in range(44):S(pop(300+rng.random()*500),9.95+i*.026+.42,.22)
S(pop(640),10.02,.5);S(whoosh(.3),10.98,.8);S(thump(),11.26,1.25)
S(whoosh(.35),11.95,.45);S(whoosh(.3),13.72,.35)
for i in range(22):S(tick(),14.05+1.15*(1-(1-i/22)**.5),.35)
S(ding(1318),15.2,.6);S(ding(1760),15.29,.45)
for i in range(27):S(tick(),18.1+i*.034,.45)
S(ding(988),19.1,.4)
for t in(6.0,21.04,28.04,31.72,36.42):S(whoosh(.36),t,.6)
S(pop(400),21.24,.6);S(whoosh(.4),22.02,.5)
for t in(24.12,26.4):S(whoosh(.26),t,.45)
for t in(22.68,25.24,27.3):S(pop(620),t,.55)
for i in range(9):S(tick(),28.24+i*.075,.5)
S(whoosh(.25),29.6,.45);S(pop(430),29.76,.6);S(pop(540),30.72,.6)
S(pop(380),32.52,.65);S(ding(1318),33.95,.5);S(whoosh(.28),34.46,.5);S(pop(460),34.76,.6)
S(pop(430),36.66,.5)
for i in range(4):S(tick(),37.06+i*.11,.9)
S(pop(700),38.4,.6);S(ding(1318),38.42,.5);S(ding(1976),38.52,.4)
v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voz.mp3','-f','f32le','-ar',str(R),'-ac','1','-'],capture_output=True).stdout,np.float32).astype(float);v=np.concatenate([v,np.zeros(max(0,N-len(v)))])[:N]
env=lp(np.abs(v),6);du=1-.55*np.clip(env/.06,0,1)
rms=lambda a:np.sqrt(np.mean(a[np.abs(a)>1e-4]**2))
v*=.16/rms(v);m*=.055/rms(m);x*=.32/np.max(np.abs(x))
y=np.tanh((v+m*du*1.35+x*(1-.25*np.clip(env/.06,0,1)))*1.1);y=y/np.max(np.abs(y))*.93
w=wave.open('som.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
