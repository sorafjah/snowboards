// コースの かたち。node だけでも動く
// コースを足すとき：COURSES に1つ足す。kind:'jump' は build() が作る。
// ハーフパイプなど別の形は、同じ中身（y, th, ground, surf, jumps, lipAt, stopX, endX）を返す作り手を MAKERS に足せばよい。
import {CFG} from './cfg.js?v=20261230a';
const D=Math.PI/180;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const COURSES={
  line3:{kind:'jump',name:'3連ジャンプ',
    // lip=台の先, len/h=台の長さと高さ, w=台の幅(半分), v=台の先での速さ, d=とぶ きょり, T=空中の秒数（[ひかえめ, うまくいった時]）
    jumps:[{lip:88,len:11,h:2.5,w:3.2,v:15.5,d:[33,48],T:[2.6,3.3]},
           {lip:226,len:14,h:3.5,w:3.8,v:19,d:[55,78],T:[3.7,4.6]},
           {lip:400,len:17,h:4.7,w:4.6,v:22.5,d:[86,119],T:[5.1,6.4]}],
    // [場所, くだりの角度]
    slope:[[-40,2],[-3,4],[10,25],[40,27],[60,11],[88,3],[106,3],[118,31],[142,33],[164,12],[196,9],[226,3],[264,2],[280,33],[312,34],[336,11],[368,9],[400,2],[466,1],[486,34],[532,35],[562,9],[590,2],[710,-1]],
    stop:592,end:696}
};
function jumpCourse(c){
  const P=c.slope,X0=P[0][0],X1=P[P.length-1][0],dx=.25,M=Math.ceil((X1-X0)/dx),ly=new Float64Array(M+1);
  const base=x=>{if(x<=X0)return -P[0][1]*D;if(x>=X1)return -P[P.length-1][1]*D;let i=0;while(P[i+1][0]<x)i++;
    const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)],h=p2[0]-p1[0],t=(x-p1[0])/h;
    const sl=(a,b)=>b[0]===a[0]?0:(b[1]-a[1])/(b[0]-a[0]),m=(a,b,q)=>{const u=sl(a,b),v=sl(b,q);return u*v<=0?0:2*u*v/(u+v)};
    const m1=m(p0,p1,p2)*h,m2=m(p1,p2,p3)*h,t2=t*t,t3=t2*t;return -((2*t3-3*t2+1)*p1[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*p2[1]+(t3-t2)*m2)*D};
  for(let i=1;i<=M;i++)ly[i]=ly[i-1]+Math.tan(base(X0+(i-.5)*dx))*dx;
  const y0=ly[Math.round(-X0/dx)];for(let i=0;i<=M;i++)ly[i]-=y0;
  const y=x=>{if(x<X0)return ly[0]+(X0-x)*Math.tan(P[0][1]*D);const k=clamp(x-X0,0,M*dx-1e-6)/dx,i=k|0;return lerp(ly[i],ly[i+1],k-i)+(x>X1?(x-X1)*Math.tan(base(X1)):0)};
  const kick=x=>{for(const j of c.jumps)if(x>j.lip-j.len&&x<=j.lip)return j.h*Math.pow((x-j.lip+j.len)/j.len,2.1);return 0};
  const surf=x=>y(x)+kick(x);
  const th=x=>{const e=.12,k=kick(x+e)||!kick(x)?e:0;return Math.atan2(surf(x+k)-surf(x-e),k+e)};
  return{...c,y,kick,surf,th,base,X0,X1,jumps:c.jumps.map((j,i)=>({...j,i,y:surf(j.lip),th:th(j.lip-.15)})),
    next:x=>c.jumps.findIndex(j=>j.lip>=x)}}
export const MAKERS={jump:jumpCourse};
export const build=id=>MAKERS[COURSES[id].kind](COURSES[id]);
