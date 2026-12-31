// ハーフパイプの かたち。node だけでも動く
// x=くだる向き, y=高さ, z=右。s=まん中から 壁にそって測った長さ（右が＋）
import {CFG} from './cfg.js?v=20261231h';
const D=Math.PI/180,P=CFG.pipe,TM=P.ang*D;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function build(){
  const sLip=P.flat+P.R*TM+P.vert,hLip=P.R*(1-Math.cos(TM))+P.vert*Math.sin(TM),zLip=P.flat+P.R*Math.sin(TM)+P.vert*Math.cos(TM);
  // 角度・高さ・横の位置（s の＋−は そのまま）
  const ang=s=>{const a=Math.abs(s);return Math.sign(s)*(a<P.flat?0:Math.min(TM,(a-P.flat)/P.R))};
  const Y=s=>{const a=Math.abs(s);if(a<P.flat)return 0;const t=Math.min(TM,(a-P.flat)/P.R);return P.R*(1-Math.cos(t))+Math.max(0,a-P.flat-P.R*TM)*Math.sin(TM)};
  const Z=s=>{const a=Math.abs(s);if(a<P.flat)return s;const t=Math.min(TM,(a-P.flat)/P.R);return Math.sign(s)*(P.flat+P.R*Math.sin(t)+Math.max(0,a-P.flat-P.R*TM)*Math.cos(TM))};
  // まん中の線の高さ
  const X0=-120,X1=420,dx=.5,n=(X1-X0)/dx,ly=new Float64Array(n+1);
  const deg=x=>lerp(P.slope,1.5,smooth(P.end-6,P.stop+4,x))*(1-smooth(-18,-70,x)*.4),th=x=>-deg(x)*D;
  for(let i=1;i<=n;i++)ly[i]=ly[i-1]+Math.tan(th(X0+(i-.5)*dx))*dx;
  const y0=ly[-X0/dx];for(let i=0;i<=n;i++)ly[i]-=y0;
  const yb=x=>{const k=clamp(x-X0,0,X1-X0-1e-6)/dx,i=k|0;return lerp(ly[i],ly[i+1],k-i)};
  // 壁の高さの わりあい（出口で だんだん低くなる）
  const wall=x=>1-smooth(P.end-4,P.end+30,x);
  // 地面の高さ（z から）
  const prof=z=>{const a=Math.abs(z);if(a<=P.flat)return 0;if(a>=zLip)return hLip;const m=P.flat+P.R*Math.sin(TM);if(a>m)return hLip-(zLip-a)*Math.tan(TM);return P.R-Math.sqrt(P.R*P.R-(a-P.flat)**2)};
  const floor=x=>hLip*smooth(-13,-27,x); // 上のはしは うめてある
  return{...P,sLip,hLip,zLip,TM,ang,Y,Z,yb,th,wall,prof,floor,surf:(x,z)=>yb(x)+Math.max(prof(z)*wall(x),floor(x)),lipX:k=>P.x0+k*P.gap}}
