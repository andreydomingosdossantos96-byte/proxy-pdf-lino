// bola de futebol em 3D: icosaedro truncado, sem imagem de terceiros
const P=(1+Math.sqrt(5))/2,nz=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},PE=[],HX=[];
for(const a of[-1,1])for(const b of[-P,P]){PE.push(nz([0,a,b]),nz([a,b,0]),nz([b,0,a]))}
for(const a of[-1,1])for(const b of[-1,1])for(const c of[-1,1])HX.push(nz([a,b,c]));
for(const a of[-P,P])for(const b of[-1/P,1/P]){HX.push(nz([0,a,b]),nz([a,b,0]),nz([b,0,a]))}
const F=[...PE.map(v=>[...v,1/2.32744,1]),...HX.map(v=>[...v,1/2.26728,0])];
function bola(cv,ax,ay,az){const S=cv.width,c=cv.getContext('2d'),im=c.createImageData(S,S),d=im.data,R=S/2-2;
 const[sx,cx,sy,cy,sz,cz]=[Math.sin(ax),Math.cos(ax),Math.sin(ay),Math.cos(ay),Math.sin(az),Math.cos(az)];
 const G=F.map(([x,y,z,k,p])=>{let y1=y*cx-z*sx,z1=y*sx+z*cx,x2=x*cy+z1*sy,z2=-x*sy+z1*cy;return[(x2*cz-y1*sz)*k,(x2*sz+y1*cz)*k,z2*k,p]}).filter(g=>g[2]>-.3);
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=(i-S/2+.5)/R,y=(j-S/2+.5)/R,r=x*x+y*y;if(r>1.02)continue;const z=Math.sqrt(Math.max(0,1-r));let a=-9,b=-9,p=0,q=0;
  for(const g of G){const v=x*g[0]+y*g[1]+z*g[2];if(v>a){b=a;q=p;a=v;p=g[3]}else if(v>b){b=v;q=g[3]}}
  const e=(a-b)*R,s=Math.min(1,Math.max(0,(e-R*.0045)/(R*.007+.5))),w=Math.min(1,e/(R*.05));
  const L=Math.max(0,-.45*x-.62*y+.64*z),sp=Math.pow(Math.max(0,-.33*x-.45*y+.83*z),38),rim=Math.pow(1-z,3);
  const base=p?[24,28,40]:[250,251,253],l=(.36+.72*L)*(.86+.14*w);
  const k=(j*S+i)*4,al=Math.min(1,Math.max(0,(1-Math.sqrt(r))*R+.5));
  for(let m=0;m<3;m++)d[k+m]=Math.min(255,(base[m]*s+[70,76,92][m]*(1-s))*l+sp*(p?60:46)+rim*[10,70,38][m]);d[k+3]=al*255}
 c.putImageData(im,0,0)}
