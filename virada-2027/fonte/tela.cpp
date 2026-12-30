#include "screen.h"
// uso: tela assets.bin W H fps f0 f1 [passo] > yuv420p     |  tela assets.bin W H still t saida.ppm ...
int main(int c,char**v){ loadAssets(v[1]);int W=atoi(v[2]),H=atoi(v[3]);Screen S(W,H);
  if(!strcmp(v[4],"still")){for(int k=5;k+1<c;k+=2){S.render(atof(v[k]));FILE*f=fopen(v[k+1],"wb");fprintf(f,"P6 %d %d 255\n",W,H);vector<uint8_t>o(S.rgb.size());for(size_t i=0;i<o.size();i++)o[i]=(uint8_t)cl(S.rgb[i]+.5f,0,255);fwrite(o.data(),1,o.size(),f);fclose(f);}return 0;}
  f32 fps=atof(v[4]);int a=atoi(v[5]),b=atoi(v[6]);vector<uint8_t>o;for(int f=a;f<b;f++){S.render(f/fps);toYUV(S.rgb,W,H,f,o);if(fwrite(o.data(),1,o.size(),stdout)!=o.size())return 1;}
}
