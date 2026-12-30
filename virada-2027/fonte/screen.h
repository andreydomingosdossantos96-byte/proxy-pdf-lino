// Contagem regressiva 2027 - conteudo do telao (renderizador por software)
#pragma once
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cstdint>
#include <vector>
#include <string>
#include <map>
#include <algorithm>
#include <omp.h>
using std::vector; using std::string;
typedef float f32;
static inline f32 cl(f32 x,f32 a=0,f32 b=1){return x<a?a:(x>b?b:x);}
static inline f32 mix(f32 a,f32 b,f32 t){return a+(b-a)*t;}
static inline f32 ss(f32 a,f32 b,f32 x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
static inline f32 outExpo(f32 x){x=cl(x);return x>=1?1:1-powf(2,-10*x);}
static inline f32 outCubic(f32 x){x=1-cl(x);return 1-x*x*x;}
static inline f32 inCubic(f32 x){x=cl(x);return x*x*x;}
static inline f32 outBack(f32 x){x=cl(x)-1;f32 c=1.2f;return 1+(c+1)*x*x*x+c*x*x;}
static inline uint32_t hu(uint32_t x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
static inline f32 h1(uint32_t x){return (hu(x)>>8)*(1.f/16777216.f);}
static inline f32 h2(uint32_t a,uint32_t b){return h1(a*7919u+b*104729u+17u);}
struct V3{f32 r,g,b;};
static inline V3 mix(V3 a,V3 b,f32 t){return {mix(a.r,b.r,t),mix(a.g,b.g,t),mix(a.b,b.b,t)};}

// ---------- texturas ----------
struct Tex{int w=0,h=0;f32 m[4];vector<f32> d;
  // amostra com coordenadas locais centradas (unidade = altura da maiuscula)
  inline f32 at(f32 x,f32 y,f32 out)const{
    f32 u=(x/m[0]+.5f)*w-.5f,v=(y/m[1]+.5f)*h-.5f; if(u<0||v<0||u>=w-1||v>=h-1)return out;
    int i=(int)u,j=(int)v;f32 a=u-i,b=v-j;const f32*p=&d[(size_t)j*w+i];
    return (p[0]*(1-a)+p[1]*a)*(1-b)+(p[w]*(1-a)+p[w+1]*a)*b;}
};
static std::map<string,Tex> T;
static void loadAssets(const char*fn){FILE*f=fopen(fn,"rb");if(!f){perror(fn);exit(1);}char n[17];n[16]=0;
  while(fread(n,1,16,f)==16){Tex t;if(fread(&t.w,4,1,f)!=1||fread(&t.h,4,1,f)!=1||fread(t.m,4,4,f)!=4)exit(2);t.d.resize((size_t)t.w*t.h);if(fread(t.d.data(),4,t.d.size(),f)!=t.d.size())exit(3);T[n]=std::move(t);}fclose(f);}

// ---------- ruido ----------
static inline f32 vn(int x,int y,int z){return h1((uint32_t)x*73856093u^(uint32_t)y*19349663u^(uint32_t)z*83492791u);}
static f32 noise(f32 x,f32 y,f32 z){int i=(int)floorf(x),j=(int)floorf(y),k=(int)floorf(z);f32 a=x-i,b=y-j,c=z-k;
  a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);c=c*c*c*(c*(c*6-15)+10);
  auto L=[&](int kk){f32 p=mix(vn(i,j,kk),vn(i+1,j,kk),a),q=mix(vn(i,j+1,kk),vn(i+1,j+1,kk),a);return mix(p,q,b);};
  return mix(L(k),L(k+1),c);}

// ---------- paletas (medidas na referencia) ----------
static const V3 GOLD[4]={{112,76,24},{160,123,62},{207,172,122},{247,227,211}};
static const V3 SILV[4]={{112,117,130},{158,162,172},{197,199,205},{240,240,243}};
static const V3 NOIT[4]={{26,13,3},{62,36,10},{118,78,28},{0,0,0}};
static inline V3 pal(const V3*P,f32 s){s=cl(s);return s<.5f?mix(P[0],P[1],s*2):mix(P[1],P[2],s*2-1);}

static const f32 T0=60.f, TEND=86.f;   // meia-noite em t=60 s
static const f32 ROW_IN=5.2f, ROW_OUT=17.5f, HERO2=19.0f;

struct Spark{f32 x,y,vx,vy,r,a;V3 c;};
struct Quad{f32 x,y,ax,ay,bx,by,a;V3 c;f32 soft;};

struct Screen{
  int W,H; f32 asp; int LW,LH,BW,BH;
  vector<f32> silk,B,N,pl; vector<f32> blm; int DW,DH;
  vector<Spark> sp; vector<Quad> qd;
  vector<f32> rgb; // saida 0..255
  Screen(int w,int h):W(w),H(h){asp=(f32)W/H;LW=640;LH=360;BW=W/2;BH=H/2;silk.resize(LW*LH);B.resize((size_t)BW*BH);N.resize((size_t)W*H);pl.resize((size_t)W*H*3);DW=(W+7)/8;DH=(H+7)/8;blm.resize(DW*DH*3);rgb.resize((size_t)W*H*3);}

  static f32 bil(const vector<f32>&a,int w,int h,f32 u,f32 v){u=cl(u*w-.5f,0,w-1.001f);v=cl(v*h-.5f,0,h-1.001f);int i=(int)u,j=(int)v;f32 x=u-i,y=v-j;const f32*p=&a[(size_t)j*w+i];return (p[0]*(1-x)+p[1]*x)*(1-y)+(p[w]*(1-x)+p[w+1]*x)*y;}

  // 0 = ouro, 1 = prata (com varredura lateral suave)
  static f32 silverKey(f32 t,f32 x){
    struct K{f32 t;f32 v;};
    static const K k[]={{0,0},{30,1},{40,0},{52,1},{54,0},{56,1},{59,0},{69.6f,1},{74.6f,0},{1e9f,0}};
    f32 v=0; for(int i=1;i<9;i++){ f32 d=(k[i].t>=50&&k[i].t<60)?.22f:.9f; f32 p=(t-(k[i].t-d*.55f))/d; if(p<=0)break; f32 front=ss(0,1,cl((p*1.9f-(.9f-x*.9f))/1.f)); v=mix(k[i-1].v,k[i].v,front);} return v;}

  // campo de luz: numero gigante desfocado, com desfoque progressivo
  void lightField(int n,f32 cx,f32 cy,f32 sc,f32 amp,f32 blurBias){
    const Tex*L[5];for(int i=0;i<5;i++)L[i]=&T["bl"+std::to_string(n)+"_"+std::to_string(i)];
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=0;j<BH;j++){f32 y=((j+.5f)/BH-.5f);for(int i=0;i<BW;i++){f32 x=((i+.5f)/BW-.5f)*asp;
      f32 u=(x-cx)/sc,v=(y-cy)/sc;f32 r=sqrtf((x-cx*.35f)*(x-cx*.35f)+(y+.02f)*(y+.02f));
      f32 l=cl(ss(.34f,1.10f,r)*2.9f+blurBias,0,3.999f);int k=(int)l;f32 f=l-k;
      f32 a=L[k]->at(u,v,0),b=f>0?L[k+1]->at(u,v,0):a;B[(size_t)j*BW+i]=mix(a,b,f)*amp;}}
  }
  void clearB(){std::fill(B.begin(),B.end(),0.f);} void clearN(){memset(N.data(),0,N.size()*4);}

  // desenha um glifo SDF em N com desfoque de movimento
  void glyph(const Tex&g,f32 cx,f32 cy,f32 cap,f32 a,f32 mvx=0,f32 mvy=0,int K=1,f32 clipY=1e9f,f32 clipH=0,f32 bulge=0,f32 soft=0){
    if(a<=0)return; f32 px=1.f/H; f32 hw=g.m[0]*.5f*cap*(1+bulge)+fabsf(mvx)*.5f+soft,hh=g.m[1]*.5f*cap*(1+bulge)+fabsf(mvy)*.5f+soft;
    int x0=std::max(0,(int)(((cx-hw)/asp+.5f)*W)),x1=std::min(W-1,(int)(((cx+hw)/asp+.5f)*W)+1),y0=std::max(0,(int)((cy-hh+.5f)*H)),y1=std::min(H-1,(int)((cy+hh+.5f)*H)+1);
    f32 k=1.f/(px/cap+soft/cap); if(K<1)K=1;
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=y0;j<=y1;j++){f32 y=(j+.5f)*px-.5f;f32 cm=1;if(clipY<1e8f){cm=ss(clipH,clipH*.86f,fabsf(y-clipY));if(cm<=0)continue;}
      f32*o=&N[(size_t)j*W];
      for(int i=x0;i<=x1;i++){f32 x=((i+.5f)/W-.5f)*asp;f32 c=0;
        for(int s=0;s<K;s++){f32 q=K>1?(s+.5f)/K-.5f:0;f32 u=(x-cx-mvx*q)/cap,v=(y-cy-mvy*q)/cap;
          if(bulge!=0){f32 r2=(u*u+v*v);f32 m=1+bulge*(r2-.35f);u*=m;v*=m;}
          c+=cl(g.at(u,v,-1)*k+.5f);}
        c=c/K*a*cm; o[i]=o[i]+c-o[i]*c;}}
  }
  void bar(f32 y,f32 x0,f32 x1,f32 th,f32 a){ if(a<=0||x1<=x0)return; int j0=std::max(0,(int)((y-th+.5f)*H)-1),j1=std::min(H-1,(int)((y+th+.5f)*H)+1);
    for(int j=j0;j<=j1;j++){f32 cy=cl((th*.5f-fabsf((j+.5f)/H-.5f-y))*H+.5f);if(cy<=0)continue;for(int i=0;i<W;i++){f32 x=((i+.5f)/W-.5f)*asp;f32 c=cl((x-x0)*H+.5f)*cl((x1-x)*H+.5f)*cy*a;f32&o=N[(size_t)j*W+i];o=std::max(o,c);}}}

  void rows(f32 c,f32 t){
    const Tex&F=T["feliz"],&Y=T["y2027"]; f32 wf=F.m[2],wy=Y.m[2],gap=.30f,per=wf+wy+2*gap;
    f32 zoom=mix(1.f,1.24f,ss(4.0f,5.4f,c-ROW_IN))*mix(1.f,1/1.24f,ss(9.0f,10.2f,c-ROW_IN))*(1+.012f*(c-ROW_IN));
    f32 cap=.132f*zoom,pitch=1.24f; f32 px=1.f/H;
    f32 off[64],edge0[64],edge1[64];
    for(int r=0;r<64;r++){int q=r-32;f32 dly=.085f*(q+5);f32 e=outExpo((c-ROW_IN+.45f-dly)/1.5f);f32 o=inCubic((c-ROW_OUT-.05f*(q+5))/.75f);
      f32 sl=(c-ROW_IN)*.115f*((q&1)?1.f:.72f);
      f32 R=(asp*.5f+.10f)/cap,go=2*R+.62f*per,ob=sl/cap+((q&1)?0.f:per*.38f);
      auto bnd=[&](f32 s0){f32 k=floorf(s0/per)*per;return s0-k>=wf+gap?k+wf+gap:k;}; // inicio de palavra anterior a s0
      f32 enter=(1-e)*go,leave=o*go; off[r]=ob-enter+leave; edge0[r]=bnd(-R+ob)-ob+enter; f32 n0=bnd(R+ob); n0=(fabsf(n0/per-roundf(n0/per))<1e-3f)?n0+wf+gap:n0+wy+gap; edge1[r]=n0-ob-leave;}
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=0;j<H;j++){f32 y0=(j+.5f)*px-.5f;f32*o=&N[(size_t)j*W];for(int i=0;i<W;i++){f32 x0=((i+.5f)/W-.5f)*asp;
      f32 y=y0+.030f*sinf(x0*2.1f+t*.8f)+.016f*sinf(x0*4.3f-t*1.1f+y0*2.f)-x0*.035f;
      f32 x=x0+.045f*sinf(x0*1.6f+y0*2.4f+t*.6f)+.02f*sinf(y0*5.f-t*.8f);
      f32 m=1+.10f*sinf(x0*1.25f-t*.45f+y0*.8f); f32 v=y/cap*m; f32 u=x/cap;
      f32 rr=v/pitch+.5f;int q=(int)floorf(rr);f32 ly=(rr-q-.5f)*pitch;int r=q+32;if(r<0||r>63)continue;
      if(u<edge0[r]||u>edge1[r])continue;
      f32 s=u+off[r];s-=per*floorf(s/per); bool first=s<wf+gap; const Tex&G=first?F:Y; f32 lx=first?s-gap*.5f-wf*.5f:s-(wf+gap)-gap*.5f-wy*.5f;
      f32 d=G.at(lx,ly,-1); f32 k=cap*H*.92f; bool solid=((q&1)!=0)==first; f32 cv;
      if(solid)cv=cl(d*k+.5f); else cv=cl((.024f-fabsf(d-.024f))*k+.5f);
      o[i]=o[i]+cv-o[i]*cv;}}
  }

  void dust(f32 t,f32 boost){
    for(int i=0;i<2600;i++){f32 z=h2(i,3);f32 spd=mix(.012f,.05f,z);f32 x=h2(i,1)*(asp+.2f),y=h2(i,2)*1.2f;
      x+=sinf(t*.23f+i)*.03f-t*spd*.6f;y-=t*spd*.55f+.012f*sinf(t*.6f+i*1.7f);x-=floorf(x/(asp+.2f))*(asp+.2f);y-=floorf(y/1.2f)*1.2f;x-=(asp+.2f)*.5f;y-=.6f;
      f32 cl0=ss(.42f,.72f,noise(x*2.3f+9,y*2.3f+4,t*.1f)); f32 tw=.45f+.55f*sinf(t*mix(1.2f,4.f,h2(i,5))+i*2.4f); if(tw<0)continue;
      f32 r=mix(.0009f,.0030f,powf(h2(i,4),2.5f)),a=mix(.22f,1.25f,cl0)*tw*1.25f; if(i%19==0){r=mix(.005f,.015f,h2(i,6));a*=.20f;}
      sp.push_back({x,y,0,0,r,a*boost,{255,240,218}});}
  }
  void tickSparks(int id,f32 tau,f32 amp,int n,f32 spd){ if(tau<0||tau>1.1f)return;
    for(int i=0;i<n;i++){uint32_t s=id*4001+i;f32 a=h2(s,1)*6.28318f,v=spd*(.25f+1.f*h2(s,2)),k=mix(2.6f,5.f,h2(s,4));f32 e=(1-expf(-k*tau))/k; f32 x=cosf(a)*(.16f+v*e*3),y=sinf(a)*(.16f+v*e*2.3f)+.16f*tau*tau; f32 sp0=v*expf(-k*tau)*3;
      f32 life=.45f+.6f*h2(s,3),al=cl(1-tau/life);if(al<=0)continue; sp.push_back({x,y,cosf(a)*sp0*.028f,sinf(a)*sp0*.022f,mix(.0008f,.0021f,h2(s,5)),al*amp,{255,236,205}});}}
  void firework(int id,f32 tau,f32 cx,f32 cy,f32 R,int kind){ if(tau<-.55f||tau>2.9f)return;
    if(tau<0){f32 p=(tau+.55f)/.55f;f32 y=mix(.62f,cy,outCubic(p));f32 a=cl(1.2f-p);sp.push_back({cx+.01f*sinf(p*9),y,0,.05f*(1-p)+.012f,.0021f,1.3f*a,{255,225,175}});return;}
    static const V3 C[4]={{255,214,140},{255,244,224},{235,240,255},{255,190,96}};
    int n=kind==2?190:320; for(int i=0;i<n;i++){uint32_t s=id*9001+i;f32 z=h2(s,1)*2-1,a=h2(s,2)*6.28318f,q=sqrtf(1-z*z);f32 v=R*(kind==1?(i%2?1.f:.55f):mix(.72f,1.f,h2(s,3)));f32 k=2.1f;
      auto P=[&](f32 tt,f32&x,f32&y){tt=std::max(tt,0.f);f32 e=(1-expf(-k*tt));x=cx+q*cosf(a)*v*e;y=cy+q*sinf(a)*v*e+.055f*tt*tt;};
      f32 x,y,x1,y1;P(tau,x,y);P(tau-.05f-(kind==2?.12f:.0f),x1,y1);f32 life=mix(1.5f,2.8f,h2(s,4));f32 al=cl(1-tau/life);al*=al;if(tau>1.f)al*=.55f+.45f*sinf(tau*38+i*2.1f);if(al<=.004f)continue;
      V3 col=C[(kind+(i%5==0))%4]; col=mix({255,252,244},col,cl(tau*3)); sp.push_back({x,y,(x1-x),(y1-y),mix(.0015f,.0027f,h2(s,5)),al*mix(1.3f,2.7f,cl(tau*4)),col});}
  }
  void confetti(f32 c,f32 amp){ if(amp<=0)return;
    for(int i=0;i<620;i++){ uint32_t s=77000+i; bool cannon=i<260; f32 x,y,al=1;
      if(cannon){ if(c<0||c>7.5f)continue; f32 tau=c-.02f-h2(s,9)*.35f; if(tau<0)continue; f32 side=i&1?1:-1; f32 an=mix(.75f,1.45f,h2(s,1)),v=mix(1.1f,2.7f,h2(s,2)),k=1.7f; f32 e=(1-expf(-k*tau))/k; x=side*(asp*.5f+.03f)-side*cosf(an)*v*e+.035f*sinf(tau*2.2f+i); y=.55f-sinf(an)*v*e+.125f*tau*tau*.5f+.05f*tau; al=cl((7.5f-c)*1.2f);}
      else { f32 sp0=mix(.10f,.23f,h2(s,3)); f32 st=h2(s,4)*8.f+.7f; if(c<st)continue; f32 yy=(c-st)*sp0; y=-.56f+yy-1.14f*floorf(yy/1.14f); int cyc=(int)floorf(yy/1.14f); x=(h2(s+cyc*31,5)-.5f)*(asp+.1f)+.05f*sinf(c*1.3f+i*.7f)+.02f*sinf(c*2.9f+i);}
      if(y>.58f||y<-.58f)continue; f32 sz=mix(.0055f,.0115f,h2(s,6)); f32 soft=0; if(i%23==0){sz*=2.3f;soft=.35f;al*=.8f;}
      f32 r1=c*mix(2.f,6.5f,h2(s,7))*(i&1?1:-1)+i,r2=c*mix(1.5f,5.f,h2(s,8))+i*.37f; f32 cr=cosf(r1),sr=sinf(r1),f=cosf(r2);
      f32 sh=fabsf(f); f32 spec=powf(cl(1-fabsf(sh-.72f)*4.5f),2); V3 a0,b0; int m=i%5; if(m<3){a0={122,80,22};b0={240,196,112};}else if(m==3){a0={120,124,134};b0={226,229,236};}else{a0={176,146,120};b0={250,232,216};}
      V3 cc=mix(a0,b0,.25f+.75f*sh); cc=mix(cc,{255,252,242},spec*.95f);
      qd.push_back({x,y,cr*sz,sr*sz,-sr*sz*.62f*f,cr*sz*.62f*f,al*amp,cc,soft});}
  }

  void drawSparks(){
    memset(pl.data(),0,pl.size()*4); int nb=omp_get_max_threads()*4;
    #pragma omp parallel for schedule(dynamic,1)
    for(int b=0;b<nb;b++){int ya=(int64_t)H*b/nb,yb=(int64_t)H*(b+1)/nb;
      for(const Spark&s:sp){f32 r=std::max(s.r,.62f/H);f32 a=s.a*(s.r/r); // subpixel
        f32 X0=(s.x/asp+.5f)*W,Y0=(s.y+.5f)*H,X1=X0+s.vx*H,Y1=Y0+s.vy*H,R=r*H*2.3f;
        int y0=std::max(ya,(int)(std::min(Y0,Y1)-R)),y1=std::min(yb-1,(int)(std::max(Y0,Y1)+R)+1);if(y0>y1)continue;int x0=std::max(0,(int)(std::min(X0,X1)-R)),x1=std::min(W-1,(int)(std::max(X0,X1)+R)+1);
        f32 dx=X1-X0,dy=Y1-Y0,l2=dx*dx+dy*dy; bool big=s.r>.0045f; f32 rr=r*H;
        for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){f32 px=i+.5f-X0,py=j+.5f-Y0;f32 h=l2>.01f?cl((px*dx+py*dy)/l2):0;f32 ex=px-dx*h,ey=py-dy*h;f32 d=sqrtf(ex*ex+ey*ey)/rr;f32 v;
          if(big)v=ss(1.06f,.82f,d)*(.7f+.3f*d*d);else v=expf(-d*d*1.5f); v*=a*(1-.88f*h); if(v<.002f)continue; f32*o=&pl[((size_t)j*W+i)*3];o[0]+=s.c.r*v;o[1]+=s.c.g*v;o[2]+=s.c.b*v;}}}
  }
  void bloom(){ // reducao 8x + gaussiana larga
    #pragma omp parallel for
    for(int j=0;j<DH;j++)for(int i=0;i<DW;i++){f32 a=0,b=0,c=0;int n=0;for(int y=j*8;y<std::min(H,j*8+8);y++)for(int x=i*8;x<std::min(W,i*8+8);x++){f32*p=&pl[((size_t)y*W+x)*3];a+=p[0];b+=p[1];c+=p[2];n++;}f32*o=&blm[(j*DW+i)*3];o[0]=a/n;o[1]=b/n;o[2]=c/n;}
    vector<f32> t2(blm.size()),src=blm,acc(blm.size(),0.f); f32 base=DH/270.f;
    for(int pass=0;pass<2;pass++){f32 sg=(pass?15.f:3.5f)*base;int R=(int)(sg*2.6f);vector<f32>k(R+1);f32 sm=0;for(int i=0;i<=R;i++){k[i]=expf(-i*i/(2*sg*sg));sm+=i?2*k[i]:k[i];}for(auto&v:k)v/=sm;
      #pragma omp parallel for
      for(int j=0;j<DH;j++)for(int i=0;i<DW;i++)for(int ch=0;ch<3;ch++){f32 a=0;for(int q=-R;q<=R;q++){int x=std::min(DW-1,std::max(0,i+q));a+=src[(j*DW+x)*3+ch]*k[abs(q)];}t2[(j*DW+i)*3+ch]=a;}
      #pragma omp parallel for
      for(int j=0;j<DH;j++)for(int i=0;i<DW;i++)for(int ch=0;ch<3;ch++){f32 a=0;for(int q=-R;q<=R;q++){int y=std::min(DH-1,std::max(0,j+q));a+=t2[(y*DW+i)*3+ch]*k[abs(q)];}acc[(j*DW+i)*3+ch]+=a*(pass?1.2f:1.1f);}}
    blm.swap(acc);
  }
  void drawConfetti(){ int nb=omp_get_max_threads()*4;
    #pragma omp parallel for schedule(dynamic,1)
    for(int b=0;b<nb;b++){int ya=(int64_t)H*b/nb,yb=(int64_t)H*(b+1)/nb;
      for(const Quad&q:qd){f32 X=(q.x/asp+.5f)*W,Y=(q.y+.5f)*H,ax=q.ax*H,ay=q.ay*H,bx=q.bx*H,by=q.by*H;f32 ex=fabsf(ax)+fabsf(bx)+2,ey=fabsf(ay)+fabsf(by)+2;
        int y0=std::max(ya,(int)(Y-ey)),y1=std::min(yb-1,(int)(Y+ey)+1);if(y0>y1)continue;int x0=std::max(0,(int)(X-ex)),x1=std::min(W-1,(int)(X+ex)+1);
        f32 la=sqrtf(ax*ax+ay*ay),lb=std::max(sqrtf(bx*bx+by*by),.5f);f32 nx=ax/la,ny=ay/la; f32 sa=1.f/(1+q.soft*la),sb=1.f/(1+q.soft*lb);
        for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){f32 dx=i+.5f-X,dy=j+.5f-Y;f32 u=dx*nx+dy*ny,v=-dx*ny+dy*nx;f32 c=cl((la-fabsf(u))*sa+.5f)*cl((lb-fabsf(v))*sb+.5f)*q.a;if(c<=0)continue;f32 g=.9f+.18f*(u/la);f32*o=&rgb[((size_t)j*W+i)*3];o[0]=mix(o[0],q.c.r*g,c);o[1]=mix(o[1],q.c.g*g,c);o[2]=mix(o[2],q.c.b*g,c);}}}
  }

  f32 slide(f32 u)const{ f32 in=1-outExpo((u+.10f)/.42f); f32 out=inCubic((u-.76f)/.20f); return in*(asp*.62f)-out*(asp*.5f+.75f)-.045f*(u-.4f); }
  void draw(int k,f32 u){ if(k<1||k>10)return; f32 x=slide(u),vx=slide(u+.011f)-slide(u-.011f); const Tex&g=T["big"+std::to_string(k)]; f32 cap=.665f*(1+.02f*u)*(1+.05f*expf(-std::max(u,0.f)*9)); int K=fabsf(vx)>.003f?28:1; if(fabsf(x)<asp*.5f+g.m[0]*cap*.6f+fabsf(vx))glyph(g,x,-.035f,cap,1,vx,0,K,1e9f,0,-.045f);}

  void render(f32 t){
    sp.clear();qd.clear();clearN(); bool useB=false; f32 c=t-T0; f32 dark=1,flash=0,inv=0,ringR=-1,ringA=0,discR=-9,halo=0,hx=0,hy=-.02f; f32 sweep=-9;
    // ---- seda ----
    f32 st=t*.55f; f32 rush=t<40?0:ss(40,60,t)*4; st+=rush;
    #pragma omp parallel for
    for(int j=0;j<LH;j++)for(int i=0;i<LW;i++){f32 x=((i+.5f)/LW-.5f)*asp,y=(j+.5f)/LH-.5f;
      f32 w1=noise(x*.9f+3,y*.7f+7,st*.22f)-.5f,w2=noise(x*1.6f-5,y*1.1f+2,st*.18f+9)-.5f; f32 xx=x+w1*.62f+y*.10f;
      f32 a=noise(xx*2.1f+11,y*.42f+w2*.7f,st*.16f),b=noise(xx*4.6f+31,y*.55f+5,st*.21f+4),d=noise(xx*9.5f+3,y*.9f+1,st*.24f+7);
      f32 v=.5f+(a-.5f)*1.25f+(b-.5f)*.62f+(d-.5f)*.20f; v+=.16f*(1-ss(.0f,.95f,fabsf(x+.05f)))-.10f*ss(.45f,.95f,fabsf(x)); silk[j*LW+i]=cl(v,-.2f,1.2f);}

    if(t<50.f){ // ======== 60 -> 11 ========
      int s=(int)floorf(t+.0001f);f32 tau=t-s;int v=60-s; f32 cap=mix(.36f,.43f,t/50.f)*(1+.018f*expf(-tau*7)*(s>0)); f32 cy=-.025f; f32 ex=inCubic((t-49.72f)/.28f); f32 sx=-ex*(asp*.5f+cap*1.6f);
      f32 e=s==0?1:outBack(tau/.36f); f32 vel=s==0?0:(outBack((tau+.012f)/.36f)-outBack((tau-.012f)/.36f)); int vo=v+1; f32 sl=1.09f*cap; f32 mvx=-(inCubic((t-49.72f+.012f)/.28f)-inCubic((t-49.72f-.012f)/.28f))*(asp*.5f+cap*1.6f);
      for(int q=0;q<2;q++){int dn=q?v%10:v/10,dp=q?vo%10:vo/10; f32 cx=(q-.5f)*sl+sx; bool ch=dn!=dp&&s>0; f32 rs=1.30f*cap;
        if(!ch||tau>.5f)glyph(T["dig"+std::to_string(dn)],cx,cy,cap,1,mvx,0,fabsf(mvx)>.003f?40:1);
        else{int K=fabsf(vel)*rs>.003f?26:1; glyph(T["dig"+std::to_string(dn)],cx,cy+(1-e)*rs,cap,1,0,-vel*rs,K,cy,.60f*cap); if(e<.999f)glyph(T["dig"+std::to_string(dp)],cx,cy-e*rs,cap,1,0,-vel*rs,K,cy,.60f*cap);}}
      if(t>49.88f)draw(10,t-50.f);
      f32 ca=1-ss(49.3f,49.7f,t); glyph(T["faltam"],0,cy-.5f*cap-.085f,.027f,ca*.95f); glyph(T["segundos"],0,cy+.5f*cap+.085f,.027f,ca*.95f);
      ringR=.22f+outCubic(tau/.95f)*1.05f; ringA=(s>0?1:0)*.10f*powf(1-tau,1.5f); halo=.20f+.10f*expf(-tau*5); dust(t,1); 
      if(s>=40)tickSparks(900+s,tau,.55f*(s-39)/10.f,90,.55f);
    } else if(t<T0){ // ======== 10 -> 1 ========
      int s=(int)floorf(t+.0001f);int n=60-s;f32 tau=t-s; useB=true;clearB();
      draw(n,tau); if(tau>.88f&&n>1)draw(n-1,tau-1);
      // luz: forma ampliada do proprio numero
      static const f32 OX[11]={0,-.27f,.10f,.22f,.12f,-.06f,.10f,.34f,.04f,-.12f,-.62f},OY[11]={0,-.02f,-.42f,-.36f,-.30f,-.40f,-.46f,.10f,-.52f,.46f,.02f},SC[11]={0,3.5f,3.3f,3.1f,3.0f,3.1f,3.3f,3.0f,3.1f,3.3f,2.7f};
      f32 am=ss(.0f,.16f,tau)*(1-ss(.80f,.93f,tau)); f32 g=outExpo(tau/.75f); f32 sc=.665f*mix(1.15f,SC[n],g)*(1+.06f*tau); f32 dx=slide(tau)*.6f+OX[n]*g+.05f*(tau-.5f); if(am>0)lightField(n,dx,OY[n]*g,sc,am,.7f*(1-g)+.06f);
      flash=.30f*expf(-tau*11); ringR=.15f+outCubic(tau/.8f)*1.35f; ringA=.30f*powf(1-tau,2); dust(t,1.1f); tickSparks(s,tau,1.25f,260,.95f);
    } else { // ======== FELIZ 2027 ========
      dust(t,1.2f); f32 h1a=1-ss(ROW_IN-.35f,ROW_IN,c); bool second=c>=HERO2-.12f; f32 hc=second?c-HERO2:c;
      f32 dk1=ss(.25f,1.1f,c)*(1-ss(ROW_IN-.4f,ROW_IN+.6f,c)),dk2=ss(HERO2-.5f,HERO2+.2f,c); dark=1-std::max(dk1,dk2);
      if(!second&&h1a>0||second){ f32 z=second?mix(1.5f,1.f,outExpo((hc+.12f)/.5f)):mix(1.32f,1.f,outExpo(hc/.6f)); f32 zv=0; if(!second)z*=1+.55f*inCubic((c-(ROW_IN-.35f))/.35f); z*=1+.010f*std::max(0.f,hc); f32 cap=.215f*z; f32 a=second?cl((hc+.12f)/.1f):h1a; f32 gy=.045f*z; f32 soft=(second?.05f*(1-cl((hc+.12f)/.25f)):.05f*(1-h1a))+zv;
        glyph(T["herof"],0,-.02f-(cap+gy)*.5f,cap,a,0,0,1,1e9f,0,-.004f,soft); glyph(T["hero"],0,-.02f+(cap+gy)*.5f,cap,a,0,0,1,1e9f,0,-.004f,soft); sweep=fmodf(hc-.9f,3.4f)*1.5f-1.6f; if(hc<.9f)sweep=-9; halo=.35f; hy=-.02f; }
      if(!second){flash=.95f*expf(-c*3.2f); discR=c<1.2f?-.25f+outCubic(c/1.05f)*1.9f:9; ringR=outCubic(c/1.1f)*1.7f; ringA=.7f*powf(cl(1-c/1.1f),1.5f);} else {flash=hc>0?.55f*expf(-hc*5):0; ringR=outCubic(hc/1.f)*1.6f; ringA=hc>0?.5f*powf(cl(1-hc),2):0;}
      if(c>ROW_IN-.5f&&c<ROW_OUT+1.6f)rows(c,t);
      if(c<2)tickSparks(777,c,2.0f,520,1.5f); if(second&&hc<2)tickSparks(778,hc,1.8f,420,1.4f);
      struct FW{f32 t,x,y,R;int k;}; static const FW fw[]={{.18f,-.56f,-.24f,.40f,0},{.45f,.58f,-.28f,.42f,1},{.95f,.05f,-.33f,.36f,2},{1.4f,-.66f,.10f,.34f,1},{1.75f,.66f,.06f,.36f,0},{2.3f,-.28f,-.30f,.42f,2},{2.7f,.38f,-.24f,.40f,0},{3.2f,-.62f,-.20f,.40f,1},{3.6f,.64f,-.18f,.38f,2},
        {HERO2+.1f,.56f,-.26f,.42f,0},{HERO2+.35f,-.58f,-.22f,.42f,1},{HERO2+.9f,0,-.34f,.38f,2},{HERO2+1.35f,.68f,.08f,.34f,1},{HERO2+1.7f,-.66f,.06f,.36f,0},{HERO2+2.25f,.30f,-.30f,.42f,2},{HERO2+2.7f,-.36f,-.27f,.42f,0},{HERO2+3.2f,.62f,-.20f,.40f,1},{HERO2+3.7f,-.62f,-.24f,.42f,2},{HERO2+4.2f,.08f,-.32f,.40f,0},{HERO2+4.6f,.60f,.02f,.38f,1},{HERO2+5.1f,-.56f,-.12f,.42f,0},{HERO2+5.6f,.42f,-.28f,.44f,2}};
      int k=0;for(auto&f:fw)firework(500+k++,c-f.t,f.x,f.y,f.R,f.k);
      confetti(c,1);
    }
    // barra 2026 -> 2027 que fecha exatamente a meia-noite
    f32 ba=1-ss(-.05f,.12f,c); if(ba>0){f32 y=.425f,x0=-.66f,x1=.66f,p=cl(t/T0),xp=mix(x0,x1,p); ba*=ss(0,.01f,1); bar(y,x0,x1,.0022f,.34f*ba);bar(y,x0,xp,.0058f,ba); glyph(T["c2026"],x0-.082f,y,.025f,ba);glyph(T["c2027"],x1+.082f,y,.025f,ba);
      f32 pu=expf(-(t-floorf(t))*5); sp.push_back({xp,y,-.03f,0,.0045f,.8f*ba+.6f*pu,{255,240,214}}); for(int i=0;i<34;i++){f32 ph=t*.9f+h2(i,71);f32 f=ph-floorf(ph);uint32_t sd=(int)floorf(ph)*97+i;f32 a=h2(sd,1)*6.283f;sp.push_back({xp-f*.05f*(.4f+h2(sd,3))+cosf(a)*.02f*f,y+sinf(a)*.035f*f,0,0,.0011f,(1-f)*ba,{255,232,200}});}}
    drawSparks();bloom();
    // ---- composicao ----
    #pragma omp parallel for schedule(dynamic,16)
    for(int j=0;j<H;j++){f32 vv=(j+.5f)/H,y=vv-.5f;for(int i=0;i<W;i++){f32 uu=(i+.5f)/W,x=(uu-.5f)*asp;
      f32 s=bil(silk,LW,LH,uu,vv); f32 sk=silverKey(t,uu);
      f32 r=sqrtf(x*x+y*y); f32 add=0; if(ringA>0){f32 d=(r-ringR)/.10f;add+=ringA*expf(-d*d);} if(halo>0){f32 hd=(x-hx)*(x-hx)*.5f+(y-hy)*(y-hy);add+=halo*expf(-hd*6.f)*.5f;}
      f32 ln=N[(size_t)j*W+i],b=0; if(useB)b=bil(B,BW,BH,uu,vv); else if(discR>-5&&discR<9)b=ss(discR-.28f,discR+.05f,r)*.0f+ (1-0)*ss(discR-.45f,discR+.10f,r);
      f32 L=ln+b-2*ln*b;
      V3 lo=mix(pal(GOLD,s),pal(SILV,s),sk); if(dark<1){f32 gl=expf(-(x*x*.55f+y*y)*3.2f);V3 nt=pal(NOIT,s*.72f+gl*.42f);lo=mix(nt,lo,dark);} f32 k=(1+add*mix(1.1f,.55f,dark)); lo.r*=k;lo.g*=k;lo.b*=k;
      if(b>0){f32 q=1+.07f*b*ln;lo.r*=q;lo.g*=q;lo.b*=q;}
      if(c<0){f32 kk=useB?.90f-.10f*expf(-r*r*3.f):.93f-.20f*expf(-(x*x*.7f+y*y)*4.5f);lo.r*=kk;lo.g*=kk;lo.b*=kk;}else{f32 kk=mix(1.f,.84f,dark);lo.r*=kk;lo.g*=kk;lo.b*=kk;}
      V3 hi=mix(GOLD[3],SILV[3],sk); f32 hs=.955f+.075f*(s-.5f)+.02f; if(sweep>-5){f32 d=(x+y*.45f-sweep)/.10f;f32 w=expf(-d*d);hi=mix(hi,{255,255,255},w*.9f);hs+=.05f*w; if(dark<.99f&&ln<.5f){}} hi.r*=hs;hi.g*=hs;hi.b*=hs;
      V3 o=mix(lo,hi,L); f32 vg=1-.16f*ss(.55f,1.08f,r)*(1-.6f*L); o.r*=vg;o.g*=vg;o.b*=vg;
      if(flash>0){f32 f=flash*(1-.35f*cl(r));o.r=mix(o.r,255,f);o.g=mix(o.g,250,f);o.b=mix(o.b,238,f);}
      // particulas por cima, em modo "screen"; mais fracas sobre areas claras
      const f32*p=&pl[((size_t)j*W+i)*3];f32 bl[3];for(int q=0;q<3;q++){ // bloom bilinear
        f32 u=cl((i+.5f)/8-.5f,0,DW-1.001f),v=cl((j+.5f)/8-.5f,0,DH-1.001f);int a=(int)u,e=(int)v;f32 fx=u-a,fy=v-e;const f32*z=&blm[(e*DW+a)*3+q];bl[q]=(z[0]*(1-fx)+z[3]*fx)*(1-fy)+(z[DW*3]*(1-fx)+z[DW*3+3]*fx)*fy;}
      f32 pw=1-.45f*L; f32 q0=(p[0]+bl[0])*pw/255,q1=(p[1]+bl[1])*pw/255,q2=(p[2]+bl[2])*pw/255; q0=1-expf(-q0*1.15f);q1=1-expf(-q1*1.15f);q2=1-expf(-q2*1.15f);
      f32*z=&rgb[((size_t)j*W+i)*3];z[0]=255-(255-cl(o.r,0,255))*(1-q0);z[1]=255-(255-cl(o.g,0,255))*(1-q1);z[2]=255-(255-cl(o.b,0,255))*(1-q2);}}
    drawConfetti();
  }
};

// RGB -> YUV420 BT.709 (faixa limitada) com pontilhamento contra faixas de cor
static void toYUV(const vector<f32>&rgb,int W,int H,int fr,vector<uint8_t>&out){
  out.resize((size_t)W*H*3/2);uint8_t*Y=out.data(),*U=Y+(size_t)W*H,*V=U+(size_t)W*H/4;
  #pragma omp parallel for
  for(int j=0;j<H;j+=2){for(int i=0;i<W;i+=2){f32 cb=0,cr=0;for(int b=0;b<2;b++)for(int a=0;a<2;a++){const f32*p=&rgb[((size_t)(j+b)*W+i+a)*3];f32 y=.2126f*p[0]+.7152f*p[1]+.0722f*p[2];cb+=(p[2]-y);cr+=(p[0]-y);
      uint32_t h=hu((uint32_t)((j+b)*W+i+a)*2654435761u+fr*40503u);f32 d=((h&0xffff)+(h>>16))*(1.f/65536.f)-1.f;Y[(size_t)(j+b)*W+i+a]=(uint8_t)cl(16+y*219/255+d*.75f+.5f,16,235);}
    uint32_t h=hu((uint32_t)(j*W+i)*1597334677u+fr*911u);f32 d1=(h&0xffff)/65536.f-.5f,d2=(h>>16)/65536.f-.5f;
    U[(size_t)(j/2)*(W/2)+i/2]=(uint8_t)cl(128+cb*.25f/1.8556f*224/255+d1*.8f+.5f,16,240);V[(size_t)(j/2)*(W/2)+i/2]=(uint8_t)cl(128+cr*.25f/1.5748f*224/255+d2*.8f+.5f,16,240);}}
}
