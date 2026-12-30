// ボーダー：からだは式で作った1まいの形、姿勢は手足の位置から計算する
import {T,U,mul,Geo,M} from './gfx.js?v=20261230a';
import {clamp,lerp,smooth} from './course.js?v=20261230a';
const V=(x,y,z)=>new T.Vector3(x,y,z);
// 骨：[名前, もと, さき, 太さもと, 太ささき]
const J={pel:V(0,.94,0),chest:V(-.005,1.13,0),neck:V(-.01,1.47,0),head:V(.02,1.60,0)};
const HIPZ=.092,SHZ=.185,TH=.43,SH=.41,UA=.285,FA=.255;
const LA=.17,FZ=HIPZ+Math.sin(LA)*(TH+SH),LD=s=>V(0,-Math.cos(LA),s*Math.sin(LA));
const legB=s=>{const h=V(0,.92,s*HIPZ),k=h.clone().addScaledVector(LD(s),TH);return{h,k,a:k.clone().addScaledVector(LD(s),SH)}};
const AD=s=>V(0,-.72,s*.694).normalize();
const armB=s=>{const s0=V(-.01,1.405,s*SHZ),e=s0.clone().addScaledVector(AD(s),UA),w=e.clone().addScaledVector(AD(s),FA);return{s:s0,e,w}};
const BONES=['pel','chest','head','thL','thR','shL','shR','ftL','ftR','uaL','uaR','faL','faR','hdL','hdR'];
function rc(p,a,b,r1,r2){const ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z,px=p.x-a.x,py=p.y-a.y,pz=p.z-a.z;let t=(px*ax+py*ay+pz*az)/(ax*ax+ay*ay+az*az);t=t<0?0:t>1?1:t;return Math.hypot(px-ax*t,py-ay*t,pz-az*t)-(r1+(r2-r1)*t)}
function el(p,c,rx,ry,rz){const x=(p.x-c.x)/rx,y=(p.y-c.y)/ry,z=(p.z-c.z)/rz,k=Math.hypot(x,y,z);return (k-1)*Math.min(rx,ry,rz)}
const sm=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const Lg=[legB(-1),legB(1)],Ar=[armB(-1),armB(1)];
const P0={hood:V(-.10,1.44,0),hip:V(-.02,.93,0),wa:V(.005,1.08,0),ri:V(.0,1.27,0),bt:[V(-.055,.90,-.075),V(-.055,.90,.075)],n0:V(-.01,1.42,0),n1:V(.005,1.56,0),
  calf:[V(-.035,.36,-HIPZ),V(-.035,.36,HIPZ)],toe:[V(.155,.045,-FZ),V(.155,.045,FZ)],heel:[V(-.055,.05,-FZ),V(-.055,.05,FZ)],
  hd:Ar.map((a,i)=>a.w.clone().addScaledVector(AD(i?1:-1),.075))};
function sdf(p){
  let d=el(p,P0.hip,.140,.150,.186);d=sm(d,el(p,P0.wa,.134,.19,.170),.09);d=sm(d,el(p,P0.ri,.140,.190,.198),.08);d=sm(d,el(p,P0.hood,.075,.075,.115),.04);
  d=sm(d,rc(p,P0.n0,P0.n1,.068,.060),.05);
  for(let i=0;i<2;i++){const L=Lg[i],A=Ar[i];if((i?1:-1)*p.z>-.09){
    let l=rc(p,L.h,L.k,.100,.086);l=sm(l,rc(p,L.k,L.a,.084,.088),.05);
    d=sm(d,l,.022);
    let b=rc(p,P0.heel[i],P0.toe[i],.066,.058);b=sm(b,rc(p,V0(L.a.x,.24,L.a.z),V0(L.a.x-.005,.07,L.a.z),.074,.070),.05);d=sm(d,b,.012);
    let a=rc(p,A.s,A.e,.080,.066);a=sm(a,rc(p,A.e,A.w,.064,.052),.03);d=sm(d,a,.06);d=sm(d,rc(p,A.w,P0.hd[i],.058,.050),.012)}}
  return d}
const _v=V(0,0,0),V0=(x,y,z)=>({x,y,z});
function mesh(){const h=.0165,x0=-.225,y0=-.045,z0=-.70,nx=29,ny=102,nz=86;const F=new Float32Array(nx*ny*nz),id=(i,j,k)=>(k*ny+j)*nx+i,p=V(0,0,0);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){p.set(x0+i*h,y0+j*h,z0+k*h);const az=Math.abs(p.z);
    F[id(i,j,k)]=(az>.32&&(p.y<.8||p.y>1.35))||(p.y<.8&&az>.36)?1:sdf(p)}
  const vi=new Int32Array(nx*ny*nz).fill(-1),pos=[],E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const c=[];let m=0;for(let q=0;q<8;q++){const v=F[id(i+(q&1),j+(q>>1&1),k+(q>>2&1))];c.push(v);if(v<0)m|=1<<q}
    if(m===0||m===255)continue;let X=0,Y=0,Z=0,n=0;for(const[a,b]of E){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]);X+=(a&1)+t*((b&1)-(a&1));Y+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));Z+=(a>>2&1)+t*((b>>2&1)-(a>>2&1));n++}
    vi[id(i,j,k)]=pos.length/3;pos.push(x0+(i+X/n)*h,y0+(j+Y/n)*h,z0+(k+Z/n)*h)}
  const ii=[];const qd=(a,b,c,d,f)=>f?ii.push(a,b,c,a,c,d):ii.push(a,c,b,a,d,c);
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=F[id(i,j,k)]<0;
    if(s!==F[id(i+1,j,k)]<0)qd(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);
    if(s!==F[id(i,j+1,k)]<0)qd(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);
    if(s!==F[id(i,j,k+1)]<0)qd(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s)}
  const nor=[],si=[],sw=[],e=.006,seg=[[V(0,.86,0),V(0,1.0,0),.13],[V(0,1.14,0),V(0,1.40,0),.14],[V(0,1.53,0),V(.02,1.62,0),.06]];
  for(let s=0;s<2;s++)seg.push([Lg[s].h,Lg[s].k,.075]);for(let s=0;s<2;s++)seg.push([Lg[s].k,Lg[s].a,.055]);for(let s=0;s<2;s++)seg.push([V(-.05,.05,Lg[s].a.z),V(.15,.045,Lg[s].a.z),.05]);
  for(let s=0;s<2;s++)seg.push([Ar[s].s,Ar[s].e,.055]);for(let s=0;s<2;s++)seg.push([Ar[s].e,Ar[s].w,.042]);for(let s=0;s<2;s++)seg.push([Ar[s].w,P0.hd[s],.042]);
  for(let q=0;q<pos.length;q+=3){p.set(pos[q],pos[q+1],pos[q+2]);const a=V0(p.x,p.y,p.z);
    const g=(o,s)=>{a.x=p.x;a.y=p.y;a.z=p.z;a[o]+=s;return sdf(a)};let X=g('x',e)-g('x',-e),Y=g('y',e)-g('y',-e),Z=g('z',e)-g('z',-e);const l=Math.hypot(X,Y,Z)||1;nor.push(X/l,Y/l,Z/l);
    const w=seg.map(([A,B,r],b)=>{let d=rc(p,A,B,0,0)/r;const side=b>2?(b%2?-1:1):0;if(side){const u=clamp(.5-side*p.z/.07);d+=3*u*u;}return[Math.pow(1/(d+.12),7),b]}).sort((a,b)=>b[0]-a[0]).slice(0,4);
    const t=w.reduce((s,v)=>s+v[0],0);for(const v of w){si.push(v[1]);sw.push(v[0]/t)}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));G.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));G.setIndex(ii);return G}
let BODY=null;
function suitMat(c){const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.78,envMapIntensity:.8});const col=k=>({value:new T.Color(c[k])});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{cA:col('a'),cB:col('b'),cC:col('c'),cG:col('glove'),cBt:col('boot'),cW:col('w'),uTime:U.time,uFl:m.userData.fl,uPov:U.pov,uNoise:U.noise});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec3 vBN;uniform float uTime,uFl;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvB=position;vBN=normal;
     {float f=smoothstep(.34,.5,position.y)*(1.-smoothstep(1.36,1.44,position.y));transformed+=normal*(sin(position.y*46.+uTime*61.)*sin(position.z*38.-uTime*47.+position.x*30.))*.0070*uFl*f;}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec3 vBN;uniform vec3 cA,cB,cC,cG,cBt,cW;uniform float uPov;uniform sampler2D uNoise;')
    .replace('#include <color_fragment>',`if(uPov>.5&&vB.y>.86&&dot(vec2(1.405-vB.y,abs(vB.z)-${SHZ}),vec2(.72,.694))<.30-step(abs(vB.z),.2)*-9.)discard;
     {float az=abs(vB.z),al=dot(vec2(1.405-vB.y,az-${SHZ}),vec2(.72,.694)),hand=step(.8,vB.y)*step(.215,az)*step(.505,al),arm=smoothstep(.215,.23,az)*step(.8,vB.y);
      float boot=1.-smoothstep(.150,.153,vB.y+.10*max(0.,vB.x-.03)*0.);float pants=1.-smoothstep(.835,.838,vB.y);
      vec3 c=cA;float yk=1.235+.02*sin(vB.z*9.);float up=smoothstep(.0,.003,vB.y-yk);c=mix(c,cC,up);c=mix(c,cW,smoothstep(.0,.003,vB.y-yk+.05)*(1.-up));
      c=mix(c,cC,arm*step(al,.20));c=mix(c,cW,arm*step(.20,al)*step(al,.235));c=mix(c,cA,arm*step(.235,al));
      c*=1.-.5*(1.-smoothstep(.003,.0045,abs(vB.z)))*step(.84,vB.y)*step(0.,vB.x)*(1.-arm);
      c*=1.-.35*(1.-smoothstep(.0,.012,vB.y-.838))*(1.-pants);
      c=mix(c,cB,pants);float pk=step(abs(vB.y-.60),.055)*step(abs(vB.x+.01),.055)*step(.55,vBN.z*sign(vB.z))*pants;float pe=step(abs(vB.y-.60),.049)*step(abs(vB.x+.01),.049);c*=1.-.30*pk*(1.-pe);
      c=mix(c,cBt,boot);c*=1.-.4*boot*step(vB.y,.018);c=mix(c,cW,boot*step(abs(vB.y-.095),.007)*step(.02,vB.x));c=mix(c,cG,hand);
      c*=.92+.14*texture2D(uNoise,vB.xy*3.+vB.z*2.).b;diffuseColor.rgb=c;}`)
    .replace('#include <normal_fragment_maps>',`{float jn=exp(-pow((vB.y-.50)/.07,2.))+exp(-pow((vB.y-.93)/.07,2.))*.8+exp(-pow((vB.y-.19)/.06,2.))*1.2+.35;float w=cos(vB.y*95.+sin(vB.z*30.+vB.x*24.)*1.6+texture2D(uNoise,vB.zy*1.4).b*9.);normal=normalize(normal+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*w*.13*jn*step(.155,vB.y));}`)
    .replace('#include <opaque_fragment>',`{vec3 Vv=normalize(vViewPosition);float rm=pow(1.-max(dot(Vv,normal),0.),3.);outgoingLight+=diffuseColor.rgb*vec3(.5,.62,.8)*rm*.35;}\n#include <opaque_fragment>`)};
  m.userData.fl={value:0};return m}
// ---- 姿勢（板の まん中が原点、からだの前=+x=つま先側、板の先=-z）
// h:腰 / hp,cp:[前かがみ, 板の先へ かたむく, ひねり] / n:[顔の向き, うつむき] / b:[板の先が上がる, つま先側が上がる, x, y] / l,r:手（肩から、胸の向きで）
const G0={b:[0,0,0,0]};
export const POSE={
  gate:{h:[-.02,.86,.02],hp:[.10,0,.1],cp:[.16,0,.15],n:[.2,.02],l:[.10,-.50,-.12],r:[.10,-.50,.12]},
  ride:{h:[-.09,.70,.03],hp:[.42,.02,.15],cp:[.58,.05,.42],n:[1.30,.02],l:[.20,-.28,-.36],r:[.16,-.34,.30]},
  crouch:{h:[-.17,.47,.05],hp:[.80,.0,.15],cp:[1.02,.06,.40],n:[1.32,.0],l:[.30,-.36,-.22],r:[-.02,-.36,.36]},
  pop:{h:[.0,.90,.07],hp:[.05,-.10,.1],cp:[.05,-.10,.25],n:[1.25,-.05],b:[.30,0,0,0],l:[.18,.10,-.46],r:[.14,.06,.46]},
  air:{h:[-.08,.62,.0],hp:[.40,0,.1],cp:[.42,0,.25],n:[1.15,.18],b:[.05,.10,0,0],l:[.16,-.10,-.47],r:[.12,-.08,.48]},
  spinR:{h:[-.10,.60,.0],hp:[.40,0,-.20],cp:[.46,0,-.55],n:[-1.05,.15],b:[.05,.12,0,0],l:[.36,-.22,.10],r:[.02,-.20,.46]},
  spinL:{h:[-.10,.60,.0],hp:[.40,0,.30],cp:[.46,0,.75],n:[1.25,.15],b:[.05,.12,0,0],l:[.02,-.20,-.46],r:[.36,-.22,-.10]},
  flipB:{h:[-.10,.52,.02],hp:[.62,.10,.1],cp:[.70,.22,.35],n:[1.25,-.35],b:[.18,.10,0,0],l:[.22,-.26,-.36],r:[.22,-.30,.32]},
  flipF:{h:[-.12,.50,.0],hp:[.80,.10,.2],cp:[1.0,.25,.4],n:[1.0,.35],b:[-.10,.10,0,0],l:[.28,-.32,-.26],r:[.28,-.32,.26]},
  indy:{h:[-.16,.42,.03],hp:[.72,-.10,.0],cp:[.92,-.26,.10],n:[1.20,-.10],b:[.10,.34,0,.0],l:[-.02,.24,-.47],r:[.2,-.5,-.1]},
  method:{h:[.16,.56,-.02],hp:[-.30,.12,.0],cp:[-.42,.30,.15],n:[1.25,-.10],b:[.12,-.95,-.24,.12],l:[-.1,-.5,.1],r:[-.02,.34,.42]},
  tail:{h:[-.10,.50,.17],hp:[.55,-.34,.0],cp:[.66,-.62,.05],n:[1.25,.0],b:[-.42,.16,0,.0],l:[.10,.20,-.48],r:[0,-.5,.2]},
  prep:{h:[-.05,.84,.02],hp:[.28,0,.15],cp:[.34,0,.3],n:[1.10,.42],b:[.06,.02,0,0],l:[.20,-.12,-.46],r:[.16,-.10,.47]},
  absorb:{h:[-.20,.34,.03],hp:[.85,0,.1],cp:[.98,.02,.35],n:[1.30,-.15],l:[.26,-.10,-.46],r:[.20,-.06,.47]},
  absorbS:{h:[-.18,.44,.03],hp:[.72,0,.1],cp:[.84,.02,.35],n:[1.30,-.1],l:[.24,-.20,-.42],r:[.18,-.16,.44]},
  joy:{h:[-.05,.80,.02],hp:[.18,0,.15],cp:[.10,0,.35],n:[1.15,-.05],l:[.10,-.24,-.40],r:[.12,.46,.18]},
  wob:{h:[-.16,.56,.0],hp:[.60,.0,.1],cp:[.55,-.22,.3],n:[1.2,.1],l:[.10,.30,-.44],r:[.24,-.12,.48]},
  brake:{h:[-.30,.56,.02],hp:[.72,0,.05],cp:[.78,0,.15],n:[.35,-.1],b:[0,.0,0,0],l:[.32,-.14,-.42],r:[.32,-.14,.42]},
  end:{h:[-.02,.87,.02],hp:[.06,0,.05],cp:[.05,.04,.1],n:[.12,.0],l:[.12,-.46,-.20],r:[.08,.48,.14]},
  end0:{h:[-.02,.86,.02],hp:[.10,0,.05],cp:[.14,.0,.1],n:[.12,.02],l:[.24,-.30,-.05],r:[.10,-.48,.18]},
  ball:{h:[-.10,.34,.0],hp:[1.0,0,0],cp:[1.5,0,0],n:[.1,.5],l:[.34,-.28,-.05],r:[.34,-.28,.05]}
};
const flat=p=>[...p.h,...p.hp,...p.cp,...p.n,...(p.b||G0.b),...p.l,...p.r];
const FP=Object.fromEntries(Object.entries(POSE).map(([k,v])=>[k,flat(v)]));
// グラブ：手が つかむ所（板の上の x,z） [左手?, x, z]
const GP=[[1,.135,.02],[0,-.135,-.13],[1,.0,.725]];
const _q=new T.Quaternion,_m=new T.Matrix4,_a=V(0,0,0),_b=V(0,0,0),_c=V(0,0,0);
function basis(o,d,xh,out){const y=d.clone().negate(),z=_c.crossVectors(xh,y).normalize().clone(),x=V(0,0,0).crossVectors(y,z);return out.makeBasis(x,y,z).setPosition(o)}
const rz=(v,a)=>{const c=Math.cos(a),s=Math.sin(a),x=v.x*c-v.y*s;v.y=v.x*s+v.y*c;v.x=x;return v};
function ik(A,B,l1,l2,pole){const d=B.clone().sub(A);let L=d.length();const mx=(l1+l2)*.9985;if(L>mx){d.multiplyScalar(mx/L);L=mx;B=A.clone().add(d)}L=Math.max(L,Math.abs(l1-l2)+.02);
  d.normalize();const c=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),s=Math.sqrt(1-c*c),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  return{mid:A.clone().addScaledVector(d,l1*c).addScaledVector(p,l1*s),end:B,p}}
export const STANCE=.27;
export class Rider{
  constructor(c){BODY=BODY||mesh();this.g=new T.Group();this.root=new T.Group();this.root.rotation.y=-Math.PI/2;this.g.add(this.root);
    this.bones=BONES.map(()=>{const b=new T.Bone;b.matrixAutoUpdate=false;return b});
    this.bind=this.binds();const sk=new T.Skeleton(this.bones,this.bind.map(m=>m.clone().invert()));
    this.mat=suitMat(c);this.body=new T.SkinnedMesh(BODY,this.mat);this.body.castShadow=true;this.body.receiveShadow=true;this.body.frustumCulled=false;
    this.bones.forEach(b=>this.root.add(b));this.root.add(this.body);this.body.bind(sk,new T.Matrix4());
    this.head=new T.Group();this.root.add(this.head);this.helmet(c);this.board=this.mkBoard(c);this.root.add(this.board);
    this.cur=FP.gate.slice();this.gw=[0,0,0];this.fl=0;this.head.matrixAutoUpdate=false;this.board.matrixAutoUpdate=false}
  binds(){const o=[],m=()=>{const x=new T.Matrix4;o.push(x);return x},X=V(1,0,0);
    m().makeTranslation(J.pel);m().makeTranslation(J.chest);m().makeTranslation(J.neck);
    Lg.forEach((L,i)=>basis(L.h,LD(i?1:-1),X,m()));Lg.forEach((L,i)=>basis(L.k,LD(i?1:-1),X,m()));for(const L of Lg)m().makeTranslation(L.a.x,L.a.y,L.a.z);
    for(let i=0;i<2;i++)basis(Ar[i].s,AD(i?1:-1),X,m());for(let i=0;i<2;i++)basis(Ar[i].e,AD(i?1:-1),X,m());for(let i=0;i<2;i++)basis(Ar[i].w,AD(i?1:-1),X,m());return o}
  helmet(c){const h=this.head,cv=(o)=>{o.castShadow=true;h.add(o);return o};
    // 首のつけねが原点
    const g=new T.SphereGeometry(1,40,28),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const k=y<0?1-.10*y*y:1;x*=.138*k;z*=.112*k;y*=y<0?.118:.128;if(x<0)x*=1.04;if(x>.02&&y<-.01)x*=.84;p.setXYZ(i,x+.022,y+.132,z)}g.computeVertexNormals();
    const hm=new T.MeshStandardMaterial({color:0xffffff,roughness:.22,envMapIntensity:1.2});const A=new T.Color(c.helm),B=new T.Color(c.c);
    hm.onBeforeCompile=s=>{s.uniforms.a={value:A};s.uniforms.b={value:B};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;uniform vec3 a,b;').replace('#include <color_fragment>',`{float w=abs(vB.z);float st=smoothstep(.030,.0285,w)*step(.147,vB.y);float s2=smoothstep(.040,.0385,w)*smoothstep(.0345,.036,w)*step(.147,vB.y);float face=step(.085,vB.x)*step(vB.y,.102);diffuseColor.rgb=mix(a,b,max(st,s2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.40,.29),face);}`)};
    cv(new T.Mesh(g,hm));
    // ゴーグル
    const gg=new T.SphereGeometry(1,32,14,Math.PI-1.12,2.24,1.10,.80);const gl=cv(new T.Mesh(gg,new T.MeshStandardMaterial({color:c.lens,roughness:.06,metalness:.95,envMapIntensity:2.1,side:T.DoubleSide})));gl.scale.set(.137,.128,.122);gl.position.set(.028,.12,0);
    const fr=cv(new T.Mesh(new T.SphereGeometry(1,32,14,Math.PI-1.2,2.4,1.03,.95),new T.MeshStandardMaterial({color:'#171c22',roughness:.6,side:T.DoubleSide})));fr.scale.set(.133,.127,.119);fr.position.set(.0265,.1195,0);
    const st=new T.Mesh(new T.TorusGeometry(1,.09,8,40),new T.MeshStandardMaterial({color:'#171c22',roughness:.8}));st.scale.set(.1385,.116,.12);st.rotation.x=Math.PI/2;st.scale.set(.137,.1105,.13);st.position.set(.016,.127,0);h.add(st)}
  mkBoard(c){const s=new T.Group(),L=1.56,n=48,p=[],u=[],ii=[];const Z=t=>{const e=Math.min(t,1-t)*L,tip=.17;return .148*(e<tip?Math.sqrt(Math.max(0,1-((tip-e)/tip)**2.2)):1-.14*Math.sin((e-tip)/(L/2-tip)*1.5708))},Y=z=>{const e=Math.abs(z)-.55;return e>0?e*e*1.55:.0};
    for(let i=0;i<=n;i++){const t=.5-.5*Math.cos(i/n*Math.PI),z=(t-.5)*L,w=Math.max(.004,Z(t)),y=Y(z);for(const[a,b]of[[-1,.016],[1,.016],[1,0],[-1,0]]){p.push(a*w,y+b,z);u.push(z,a)}}
    for(let i=0;i<n;i++){const a=i*4,b=a+4;for(let k=0;k<4;k++){const q=(k+1)%4;ii.push(a+k,b+k,b+q,a+k,b+q,a+q)}}
    let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ii);g=g.toNonIndexed();g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.25,envMapIntensity:1.1,side:T.DoubleSide});const C=['a','b','c'].map(k=>new T.Color(c['bd'+k]));
    m.onBeforeCompile=s=>{C.forEach((v,i)=>s.uniforms['s'+i]={value:v});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vS;varying float vU;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=position;vU=normal.y;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vS;varying float vU;uniform vec3 s0,s1,s2;').replace('#include <color_fragment>',`{float z=vS.z,x=vS.x;vec3 c=s0;float w=z+x*.9;
        if(vU>.3){c=mix(c,s1,step(.30,abs(w+.05)));c=mix(c,s2,step(abs(abs(w+.05)-.34),.022));}
        else if(vU<-.3){c=s2;float r=length(vec2(x*1.0,z+.02));c=mix(c,s1,step(.0,sin(z*9.+x*7.+.6)));c=mix(c,s0,step(r,.105));c=mix(c,s1,step(r,.07));c=mix(c,s0,step(.60,abs(z)));}else c=vec3(.05,.06,.08);
        diffuseColor.rgb=c;}`)};
    const k=new T.Mesh(g,m);k.castShadow=true;k.receiveShadow=true;s.add(k);
    const bg=new Geo;for(const q of[-1,1]){const z=q*STANCE,ry=-q*.22;bg.add(new T.BoxGeometry(1,1,1),M(0,.028,z,.25,.024,.13,0,ry),'#1c232b');bg.add(new T.BoxGeometry(1,1,1),M(-.115,.13,z,.022,.20,.12,.22,ry),'#1c232b');bg.add(new T.BoxGeometry(1,1,1),M(.095,.135,z,.03,.03,.15,0,ry),c.w);bg.add(new T.BoxGeometry(1,1,1),M(-.0,.185,z,.05,.03,.165,-.6,ry),c.w)}
    const b=new T.Mesh(bg.build(),new T.MeshStandardMaterial({vertexColors:true,roughness:.55}));b.castShadow=true;s.add(b);return s}
  // 目標の姿勢へ なめらかに
  pose(n,k){const t=typeof n==='string'?FP[n]:n;for(let i=0;i<t.length;i++)this.cur[i]+=(t[i]-this.cur[i])*k}
  static mix(a,b,t){const A=typeof a==='string'?FP[a]:a,B=typeof b==='string'?FP[b]:b;return A.map((v,i)=>v+(B[i]-v)*t)}
  solve(o={}){const c=this.cur,m=new T.Matrix4,B=this.bones,set=(i,x)=>B[i].matrix.copy(x),rot=(p,r,t)=>new T.Matrix4().makeRotationY(t).multiply(new T.Matrix4().makeRotationZ(-p)).multiply(new T.Matrix4().makeRotationX(-r)),at=(M,x,y,z)=>V(x,y,z).applyMatrix4(M);
    const H=V(c[0],c[1]+(o.dy||0),c[2]),Rp=rot(c[3],c[4],c[5]),Rc=rot(c[6]+(o.dc||0),c[7],c[8]);
    const bm=new T.Matrix4().makeTranslation(c[13],c[14],0).multiply(new T.Matrix4().makeRotationX(c[11]+(o.bp||0))).multiply(new T.Matrix4().makeRotationZ(c[12]+(o.br||0)));this.board.matrix.copy(bm);
    const feet=[0,1].map(i=>{const s=i?1:-1,q=new T.Matrix4().multiplyMatrices(bm,new T.Matrix4().makeTranslation(-.02,.040,s*STANCE)).multiply(new T.Matrix4().makeRotationY(-s*.22));return{q,a:at(q,-.012,.085,0),d:V(1,.2,-s*-.22).transformDirection(bm)}});
    const hj=s=>at(Rp,0,-.02,s*HIPZ).add(H);
    for(let it=0;it<5;it++)for(let i=0;i<2;i++){const d=feet[i].a.clone().sub(hj(i?1:-1)),L=d.length(),mx=(TH+SH)*.992;if(L>mx)H.addScaledVector(d,(L-mx)/L*.7)}
    const ch=at(Rp,0,.19,0).add(H),nk=at(Rc,-.005,.34,0).add(ch);
    set(0,m.copy(Rp).setPosition(H));set(1,m.copy(Rc).setPosition(ch));
    m.makeRotationY(c[9]+(o.look||0)).multiply(new T.Matrix4().makeRotationZ(-c[10]-(o.nod||0)));m.setPosition(nk);set(2,m);this.head.matrix.copy(m);this.eye=V(.12,.14,0).applyMatrix4(m);
    for(let i=0;i<2;i++){const s=i?1:-1,j=hj(s),f=feet[i],pl=f.d.clone().add(V(.25,.35,s*.22)),r=ik(j,f.a,TH,SH,pl),kx=r.p;
      set(3+i,basis(j,r.mid.clone().sub(j).normalize(),kx,m));set(5+i,basis(r.mid,r.end.clone().sub(r.mid).normalize(),kx,m));
      m.copy(f.q).multiply(new T.Matrix4().makeTranslation(0,.095,0));set(7+i,m);
      const q=15+i*3,S=at(Rc,-.005,.275,s*SHZ).add(ch),h=at(Rc,c[q],c[q+1],c[q+2]).add(S);if(o.arm)h.y+=o.arm*s*.10;
      GP.forEach((g,k)=>{if(g[0]===i&&this.gw[k]>.001){const e=smooth(0,1,this.gw[k]);h.lerp(at(bm,g[1],.075,g[2]),e)}});
      const A=ik(S,h,UA,FA,at(Rc,-.75,-.25,s*.8)),bx=A.p.clone().negate(),u=A.mid.clone().sub(S).normalize(),w=A.end.clone().sub(A.mid).normalize();
      set(9+i,basis(S,u,bx,m));set(11+i,basis(A.mid,w,bx,m));set(13+i,basis(A.end,w,bx,m))}
    this.head.visible=this.root.visible&&!(U.pov.value>.5);this.mat.userData.fl.value=this.fl}
}
export const CHARS={sora:{name:'ソラ',a:'#f0b429',b:'#2a4a58',c:'#e8502e',w:'#f6f1e6',glove:'#1d2a33',boot:'#e9e4d8',helm:'#f6f1e6',lens:'#4fb3d9',bda:'#f6f1e6',bdb:'#e8502e',bdc:'#17394a'}};
