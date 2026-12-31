// 舞台：月の夜空・山・雲の海・ハーフパイプ・照明・森・お客さん
import {T,U,ATMOS,SUNCOL,snowMat,makeNoise,mul,Geo,M} from './gfx.js?v=20261231h';
import {clamp,lerp,smooth} from './course.js?v=20261231h';
import {CFG} from './cfg.js?v=20261231h';
let C=null,NZ=null,ZD=19;const XA=-34;
const nz=(x,z)=>{const n=NZ.n,u=((x%n)+n)%n,v=((z%n)+n)%n,i=u|0,j=v|0,s=u-i,t=v-j,g=(a,b)=>NZ.h[(b%n)*n+a%n];return lerp(lerp(g(i,j),g(i+1,j),s),lerp(g(i,j+1),g(i+1,j+1),s),t)-1.25};
export function ground(x,z){const az=Math.abs(z);let y=C.surf(x,z);if(az>ZD){const o=smooth(ZD,ZD+9,az),w=C.wall(x);y-=o*3.5*w;y+=smooth(ZD,ZD+16,az)*(1.5+nz(x*.9+40,z*.9)*6)+smooth(ZD+12,170,az)*(z<0?26:14)}const e=smooth(C.far,C.far+110,x);y-=e*e*60;const s=smooth(XA-4,-110,x);return y-s*12}
export const solid=ground;
export function makeStage(R,course,quality){
  C=course;ZD=C.zLip+C.deck;const S=new T.Scene(),dy=C.yb(C.far)+62;NZ=U.noise.value=makeNoise(256);S.fog=new T.FogExp2(0xffffff,.0011);
  const sky=new T.Mesh(new T.SphereGeometry(7000,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{uNoise:U.noise,uTime:U.time},
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:ATMOS.replace('uniform vec3 uSun;','')+`varying vec3 vD;uniform sampler2D uNoise;uniform float uTime;
     float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
     void main(){vec3 d=normalize(vD);vec3 c=airCol(d);
     // 星
     {vec3 q=d*170.,i=floor(q),f=fract(q)-.5;float r=h3(i);vec3 o=(vec3(h3(i+7.),h3(i+13.),h3(i+29.))-.5)*.6;float l=length(f-o);float tw=.75+.25*sin(uTime*2.+r*400.);c+=vec3(.8,.88,1.)*step(.965,r)*smoothstep(.17,.0,l)*(.5+30.*(r-.965))*tw*smoothstep(.04,.35,d.y);}
     // 月
     const vec3 mo=vec3(.9546,.2351,.183);float m=dot(d,mo);vec3 mx=normalize(cross(vec3(0.,1.,0.),mo)),my=cross(mo,mx);vec2 mp=vec2(dot(d,mx),dot(d,my))/.066;float mr=length(mp);
     c+=vec3(.42,.50,.72)*(pow(max(m,0.),60.)*.22+pow(max(m,0.),700.)*.55);
     if(m>0.&&mr<1.02){float n=texture2D(uNoise,mp*.11+.31).b*.65+texture2D(uNoise,mp*.34+.7).b*.35;float z=sqrt(max(0.,1.-mr*mr));vec3 mc=mix(vec3(.62,.66,.74),vec3(1.5,1.44,1.30),smoothstep(.34,.60,n))*(.72+.4*z);c=mix(c,mc,smoothstep(1.015,.985,mr));}
     if(d.y>.02){vec2 p=d.xz/(d.y+.12);float n=texture2D(uNoise,p*vec2(.035,.10)+uTime*.0004).b*.6+texture2D(uNoise,p*vec2(.12,.3)+3.).b*.4;
      float k=smoothstep(.58,.9,n)*smoothstep(.02,.25,d.y)*.35;c=mix(c,vec3(.10,.11,.24)+vec3(.5,.52,.6)*pow(max(m,0.),30.),k);}
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));sky.renderOrder=-10;sky.frustumCulled=false;S.add(sky);
  {const e=new T.Scene();e.add(sky.clone());const fl=new T.Mesh(new T.CircleGeometry(3000,24),new T.MeshBasicMaterial({color:new T.Color(.36,.44,.60)}));fl.rotation.x=-Math.PI/2;fl.position.y=-60;fl.material.fog=false;e.add(fl);
    for(const s of[-1,1])for(let k=-3;k<4;k++){const b=new T.Mesh(new T.PlaneGeometry(260,130),new T.MeshBasicMaterial({color:new T.Color(9,8.7,8),side:T.DoubleSide,fog:false}));b.position.set(k*420,620,s*800);b.lookAt(0,0,0);e.add(b)}
    const p=new T.PMREMGenerator(R);S.environment=p.fromScene(e,0,1,9000).texture;S.environmentIntensity=.55}
  const sun=new T.DirectionalLight(SUNCOL,2.5);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=sc.bottom=-7;sc.right=sc.top=7;sc.near=1;sc.far=60;sun.shadow.mapSize.setScalar(quality>1?1536:1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.radius=4;S.add(sun,sun.target);
  // 左右の照明（かげなし）
  for(const s of[-1,1]){const l=new T.DirectionalLight(s<0?'#dfe9ff':'#fff0dc',.82);l.position.set(.25*s,.45,-s);S.add(l,l.target)}
  S.add(new T.HemisphereLight(new T.Color(.20,.28,.62),new T.Color(.22,.28,.46),.5));
  const mk=(P,N,A,Sx,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('aIce',new T.Float32BufferAttribute(A,1));g.setAttribute('aS',new T.Float32BufferAttribute(Sx,1));g.setIndex(I);return g};
  // ---- パイプ（よこ切りの形を x 方向に ならべる）
  const xs=[];for(let x=XA;x<=C.far;x+=2)xs.push(x);if(xs[xs.length-1]<C.far)xs.push(C.far);
  {const cs=[],T0=C.TM; // [z, 高さ, 法線の角度, s, 青, その点は台の上か]
    const half=[];for(const s of[0,2,C.flat])half.push([s,0]);for(let i=1;i<=18;i++)half.push([C.flat+C.R*T0*i/18,0]);half.push([C.sLip-.34,0],[C.sLip-.33,1],[C.sLip,1]);
    const wallP=half.map(([s,b])=>({z:C.Z(s),y:C.Y(s),a:C.ang(s),s,b}));const dk=[[0,1],[.30,1],[.31,0],[2,0],[5,0],[C.deck,0]].map(([d,b])=>({z:C.zLip+d,y:C.hLip,a:0,s:C.sLip+d,b,d:1}));
    const h=[...wallP,...dk];for(let i=h.length-1;i>0;i--){const q=h[i];cs.push({...q,z:-q.z,a:-q.a,s:-q.s})}cs.push(...h);
    const P=[],N=[],A=[],Sx=[],I=[],n=cs.length;
    for(const x of xs){const w=C.wall(x),fl=C.floor(x),t=C.th(x);for(const q of cs){const y0=q.y*w,y=C.yb(x)+Math.max(y0,fl);P.push(x,y,q.z);const a=fl>y0?0:Math.atan(Math.tan(q.a)*w);let nx=-Math.tan(t)*Math.cos(a),ny=Math.cos(a),nzv=-Math.sin(a);
        if(!q.d&&w<1&&w>0){nx-=(C.wall(x+1)-C.wall(x-1))/2*q.y*Math.cos(a)}if(fl>y0)nx-=(C.floor(x+1)-C.floor(x-1))/2;const l=Math.hypot(nx,ny,nzv);N.push(nx/l,ny/l,nzv/l);A.push(q.b*(w>.05?1:0));Sx.push(q.s)}}
    for(let i=0;i<xs.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;I.push(a,a+1,b,b,a+1,b+1)}
    const m=new T.Mesh(mk(P,N,A,Sx,I),snowMat({pipe:1}));m.receiveShadow=true;m.frustumCulled=false;S.add(m)}
  // ---- まわりの雪
  {const X=[];for(let x=-150;x<XA;x+=5.8)X.push(x);const i0=X.length;X.push(...xs);const i1=X.length-1;for(let x=C.far+6;x<430;x+=8)X.push(x);
    const zs=[];{let z=ZD,d=1.6;const a=[ZD];while(z<190){z+=d;a.push(z);if(z>32)d*=1.14}for(let i=a.length-1;i>=0;i--)zs.push(-a[i]);zs.push(-12,-6,0,6,12,...a)}const mid=zs.indexOf(-ZD),mid2=zs.indexOf(ZD);
    const P=[],N=[],A=[],Sx=[],I=[],n=zs.length;for(const x of X)for(const z of zs){P.push(x,ground(x,z),z);const e=.8,nx=ground(x-e,z)-ground(x+e,z),k=ground(x,z-e)-ground(x,z+e),l=Math.hypot(nx,2*e,k);N.push(nx/l,2*e/l,k/l);A.push(0);Sx.push(z)}
    for(let i=0;i<X.length-1;i++)for(let j=0;j<n-1;j++){if(i>=i0&&i<i1&&j>=mid&&j<mid2)continue;const a=i*n+j,b=a+n;I.push(a,a+1,b,b,a+1,b+1)}
    const m=new T.Mesh(mk(P,N,A,Sx,I),snowMat());m.receiveShadow=true;S.add(m)}
  // ---- かざり
  const G=new Geo,L=new Geo,dark='#1b232d',steel='#56626e',cols=['#e8502e','#e9eef4','#1f6fc4'],ZF=C.zLip+4.6,gy=(x,z)=>ground(x,z);
  // スタート：右の台の上
  {const y=gy(0,C.zLip+2),z=C.zLip;for(const s of[-1,1])G.box(s*2.3,y+1.7,z+2.6,.3,3.8,.3,'#1f6fc4');G.box(0,y+3.6,z+2.6,5.2,.95,.34,'#1f6fc4');L.box(0,y+3.6,z+2.41,4.6,.10,.04,'#9fd4ff');G.box(-5.5,gy(-5.5,z+5)+1.3,z+5.4,5,3,3.6,'#8a5238');G.box(-5.5,gy(-5.5,z+5)+3,z+5.4,5.8,.45,4.4,'#dfe8f3');L.box(-5.5,gy(-5.5,z+5)+1.6,z+3.58,1.5,.9,.04,'#ffc873');for(const s of[-1,1])for(let k=0;k<4;k++)G.box(s*2.3,gy(s*2.3,z)+.45,z+.3+k*.75,.07,.95,.07,cols[k%3])}
  // 照明の柱
  const bulbs=[],cones=[];for(let k=0;k<11;k++)for(const s of[-1,1]){const x=4+k*24-(k===0?6:0),z=s*(C.zLip+7.6),y=gy(x,z);if(x>C.far-4)continue;const h=11;G.box(x,y+h/2,z,.26,h,.26,steel);G.box(x,y+h,z-s*.25,3.1,1.35,.22,dark,0,0);for(let i=0;i<4;i++)for(let j=0;j<2;j++){const p=[x+(i-1.5)*.72,y+h+(j-.5)*.6,z-s*.42];L.add(new T.CylinderGeometry(.26,.26,.08,10).rotateX(Math.PI/2),M(...p),'#fffaf0')}bulbs.push(x,y+h,z-s*.6);cones.push([x,y+h,z-s*.5,s])}
  // 柵と 旗
  for(let x=-30;x<C.far-6;x+=4)for(const s of[-1,1]){const z=s*ZF,a=gy(x,z),b=gy(x+4,z);if(s>0&&x>-10&&x<4)continue;G.box(x+2,(a+b)/2+.55,z,Math.hypot(4,b-a),.85,.07,(x/4|0)%5===0?'#e8502e':(x/4|0)%5===2?'#e9eef4':'#174f93',Math.atan2(b-a,4))}
  const flag=(x,z,h,c)=>{const y=gy(x,z);G.box(x,y+h/2,z,.07,h,.07,dark);G.box(x+.36,y+h*.66,z,.66,h*.55,.05,c)};
  for(let k=0;k<C_hits();k++)for(const s of[-1,1])for(let q=0;q<2;q++)flag(C.lipX(k)-9+q*14,s*(C.zLip+3.7),3.0,cols[(k+q+(s>0?1:0))%3]);
  // 出口の門・とまる所の柵・審判の小屋
  {const x=C.stop-6,y=C.yb(x);for(const s of[-1,1])G.box(x,y+3.4,s*11.5,1.2,7.4,1.2,'#e8502e');G.box(x,y+7.1,0,1.2,1.6,24.2,'#e8502e');G.box(x-.63,y+7.1,0,.05,.9,18,'#e9eef4');for(const o of[-.72,.72])L.box(x-.66,y+7.1+o,0,.05,.07,23,'#ffd9a0');
    const xe=C.far-9;for(let z=-18;z<18;z+=4)G.box(xe,gy(xe,z+2)+.65,z+2,.14,1.2,4,cols[Math.abs(z/4|0)%3]);
    const jx=C.end-14,jz=-(C.zLip+7),jy=gy(jx,jz);G.box(jx,jy+2,jz,7,4,2.6,'#22303f');G.box(jx,jy+4.2,jz,7.8,.4,3.4,'#dfe8f3');for(let i=-1;i<2;i++)L.box(jx+i*2.2,jy+2.4,jz+1.33,1.8,1.2,.05,'#ffc873')}
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,envMapIntensity:.8});S.add(new T.Mesh(G.build(),mat));
  S.add(new T.Mesh(L.build(),new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(3.2,3.2,3.2),fog:false})));
  glow(S,bulbs);beams(S,cones);
  trees(S,forest(),quality);
  // お客さん：両がわの台の上と、とまる所の おく
  const seats=[],r=mul(9);for(const s of[-1,1])for(let k=0;k<4;k++)for(let x=8;x<C.far-12;x+=.95){const z=s*(ZF+.8+k*.8+r()*.3);const d=.30+.45*smooth(30,150,x)-k*.07;if(Math.abs(((x-4)%24+24)%24)<1&&k>1)continue;if(s<0&&Math.abs(x-C.end+14)<5)continue;if(r()<d)seats.push([x,gy(x,z)-.03,z,s>0?Math.PI/2:-Math.PI/2])}
  for(let k=0;k<4;k++)for(let z=-17;z<17;z+=.85)if(r()<.8){const x=C.far-7.6+k*1.05;seats.push([x,gy(x,z)-.03,z,Math.PI])}
  crowd(S,seats,quality);flashes(S,seats);const far=new T.Group();far.position.y=dy;S.add(far);mountains(far);clouds(far);
  // ふちの目印（ここで はなす）
  const mk1=new T.Mesh(new T.BoxGeometry(3.4,.16,.30),new T.MeshBasicMaterial({color:'#ffd24a',transparent:true,fog:false}));mk1.visible=false;S.add(mk1);
  return{S,sun,sky,mark:mk1}}
const C_hits=()=>CFG.hits;
function glow(S,b){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b,3));const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{},vertexShader:'varying float vF;void main(){vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;float d=-q.z;gl_PointSize=min(420.,projectionMatrix[1][1]*2600./max(d,4.));vF=smoothstep(3.,12.,d)*smoothstep(420.,120.,d);}',
  fragmentShader:'varying float vF;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float a=pow(1.-r,3.)*.5+pow(1.-r,12.)*.6+max(0.,1.-abs(p.y)*26.)*pow(1.-abs(p.x),4.)*.22;gl_FragColor=vec4(vec3(1.,.95,.84)*a*vF,1.);}'}));m.frustumCulled=false;m.renderOrder=7;S.add(m)}
function beams(S,c){const g=new T.ConeGeometry(1,1,20,1,true).translate(0,-.5,0),im=new T.InstancedMesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying float vH;varying vec3 vN,vV;void main(){vH=-position.y;vec4 w=instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'varying float vH;varying vec3 vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(vec3(.75,.82,1.)*pow(f,2.)*pow(1.-vH,1.6)*.11*smoothstep(2.,10.,length(vV)),1.);}'}),c.length),o=new T.Object3D(),d=new T.Vector3,dn=new T.Vector3(0,-1,0);c.forEach(([x,y,z,s],i)=>{o.position.set(x,y,z);d.set(0,-.72,-s).normalize();o.quaternion.setFromUnitVectors(dn,d);o.scale.set(6.5,20,6.5);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.frustumCulled=false;im.renderOrder=6;S.add(im)}
function flashes(S,seats){const p=[],q=[];seats.forEach((s,i)=>{if(i%3===0){p.push(s[0],s[1]+1.35,s[2]);q.push((i*.6180339)%1)}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('aR',new T.Float32BufferAttribute(q,1));
  const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:U.time,uCheer:U.cheer},vertexShader:'attribute float aR;uniform float uTime,uCheer;varying float vA;void main(){vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;float t=uTime*(.35+aR*.2)+aR*37.;float k=fract(t),on=step(fract(sin(floor(t)*12.9+aR*78.)*4375.5),.05+uCheer*.5);vA=on*smoothstep(.05,.0,k)*step(.001,k);gl_PointSize=vA>0.?min(60.,projectionMatrix[1][1]*330./max(-q.z,4.)):0.;}',
  fragmentShader:'varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;gl_FragColor=vec4(vec3(.9,.95,1.)*(pow(1.-r,3.)*1.6)*vA,1.);}'}));m.frustumCulled=false;m.renderOrder=7;S.add(m)}
function forest(){const r=mul(21),a=[],grid=new Map;
  for(let k=0;k<9000&&a.length<1150;k++){const x=lerp(-130,410,r()),z=lerp(-150,150,r()),az=Math.abs(z);const w=x>C.far-2||x<XA-6?8:ZD+4;if(az<w&&x<C.far+16)continue;if(x>C.far&&az<26)continue;
    const den=nz(x*2+9,z*2)*1.1+.72-(az-w)*.0035;if(r()>den)continue;const c=(x/3|0)+','+(z/3|0);if(grid.has(c))continue;grid.set(c,1);
    const h=lerp(7,16,r()**.8)*(az<w+7?.75:1);a.push([x,ground(x,z)-.3,z,h,r()*6.28,lerp(.85,1.2,r())])}
  return a}
function treeGeo(L,B,seed){const r=mul(seed),p=[],n=[],c=[],ii=[];let k=0;const gr=new T.Color(),sn=new T.Color('#eef4fb');
  const v=(x,y,z,nx,ny,nzv,col)=>{p.push(x,y,z);const l=Math.hypot(nx,ny,nzv);n.push(nx/l,ny/l,nzv/l);c.push(col.r,col.g,col.b);return k++};
  for(let i=0;i<L;i++){const t=i/L,y=.10+.9*t**.92,R=.205*(1-t)**.85+.012,dr=.085*(1-t*.5),top=y+.17*(1-t*.55);
    const tw=r()*6,ti=v(0,Math.min(1.02,top),0,0,1,0,sn);
    for(let j=0;j<B;j++){const a=tw+j/B*6.283,da=3.1416/B,R1=R*lerp(.78,1.12,r()),sag=dr*lerp(.7,1.3,r());gr.set(r()<.5?'#16302b':'#1d3b31').multiplyScalar(lerp(.7,1.15,r()));
      const ca=Math.cos(a),sa=Math.sin(a),s1=sn.clone().lerp(gr,r()*.2),mg=gr.clone().lerp(sn,.42);
      const tip=v(ca*R1,y-sag,sa*R1,ca,.5,sa,gr),m1=v(Math.cos(a-da)*R1*.55,y+.01,Math.sin(a-da)*R1*.55,Math.cos(a-da),.9,Math.sin(a-da),mg),m2=v(Math.cos(a+da)*R1*.55,y+.01,Math.sin(a+da)*R1*.55,Math.cos(a+da),.9,Math.sin(a+da),mg),
        md=v(ca*R1*.62,y+.028*(1-t)+.012,sa*R1*.62,ca*.5,1,sa*.5,s1);
      ii.push(ti,md,m1,ti,m2,md,md,tip,m1,md,m2,tip);
      const u=v(ca*R1*.2,y-.02,sa*R1*.2,ca,-.5,sa,gr);ii.push(m1,tip,u,tip,m2,u)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ii);return g}
function trees(S,a,quality){const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide,envMapIntensity:.8});
  const near=a.filter(t=>Math.abs(t[2])<(quality>1?44:30)),far=a.filter(t=>!near.includes(t));
  const put=(l,g)=>{const m=new T.InstancedMesh(g,mat,l.length),o=new T.Object3D(),c=new T.Color;l.forEach((t,i)=>{o.position.set(t[0],t[1],t[2]);o.rotation.set((i%7-3)*.012,t[4],(i%5-2)*.012);o.scale.set(t[3]*t[5],t[3],t[3]*t[5]);o.updateMatrix();m.setMatrixAt(i,o.matrix);c.setScalar((.85+(i%9)*.035)*(Math.abs(t[2])<34&&t[0]>-20&&t[0]<250?.36:.17));m.setColorAt(i,c)});m.frustumCulled=false;S.add(m)};
  const h=near.length>>1;put(near.slice(0,h),quality>1?treeGeo(9,8,3):treeGeo(8,7,3));put(near.slice(h),quality>1?treeGeo(8,8,8):treeGeo(7,6,8));put(far,treeGeo(5,5,5));}
function crowd(S,seats,quality){const r=mul(5);const G=new Geo,sp=new T.SphereGeometry(1,6,4),cy=new T.CapsuleGeometry(.5,.6,1,6);
  G.add(cy,M(0,.62,0,.40,.62,.52),'#ffffff');G.add(sp,M(0,1.33,0,.135,.16,.135),'#e0b090');G.add(sp,M(-.02,1.42,0,.155,.12,.155),'#cccccc');
  for(const s of[-1,1])G.add(cy,M(.12,1.0,s*.24,.12,.42,.12,-.3,0,s*-.3),'#ffffff');
  const g=G.build(),m=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
  m.onBeforeCompile=s=>{s.uniforms.uTime=U.time;s.uniforms.uCheer=U.cheer;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uCheer;').replace('#include <begin_vertex>',`#include <begin_vertex>
   {float id=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*43758.5);float b=abs(sin(uTime*(5.+id*3.)+id*20.));transformed.y+=b*uCheer*.34;
    if(abs(position.z)>.19&&position.y>.9){transformed.y+=uCheer*(.35+.2*b);}transformed.z+=sin(uTime*1.3+id*30.)*.03;}`)};
  const l=seats.filter(()=>r()<(quality>1?.8:.62)),im=new T.InstancedMesh(g,m,l.length),o=new T.Object3D(),c=new T.Color,cs=['#b3392f','#1f4f86','#e2b23c','#f0f0ee','#2f6b52','#39343f','#c96a3a','#6f8fb0','#7a3550','#20262e'];
  l.forEach((s,i)=>{o.position.set(s[0]+(r()-.5)*.25,s[1],s[2]);o.rotation.y=s[3]+(r()-.5)*.6;o.scale.setScalar(.88+r()*.2);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.set(cs[r()*cs.length|0]))});im.frustumCulled=false;S.add(im)}
function mountains(S){const A=220,Rn=30,p=[],c=[],ii=[];const rk=new T.Color('#3d4a60'),sn=new T.Color('#e9f0fa');
  const rid=(x,z)=>{let v=0,a=1,f=.022;for(let i=0;i<5;i++){v+=a*(1-Math.min(1,Math.abs(nz(x*f+i*31,z*f+i*17))*1.7));a*=.5;f*=2.07}return v/1.94};
  const hs=(x,z,r,an)=>{const e=smooth(900,2100,r)*(1-smooth(3900,5200,r)*.75);let k=rid(x,z);k=Math.max(0,k-.38)/.62;const back=.5-.5*Math.cos(an);return -330+e*(k**1.35)*(820+back*420)+back*smooth(500,1200,r)*160};
  for(let j=0;j<=Rn;j++){const r=700+4500*(j/Rn)**1.25;for(let i=0;i<=A;i++){const an=i/A*Math.PI*2,x=Math.cos(an)*r+300,z=Math.sin(an)*r;p.push(x,hs(x,z,r,an),z)}}
  const w=A+1;for(let j=0;j<Rn;j++)for(let i=0;i<A;i++){const a=j*w+i;ii.push(a,a+1,a+w,a+1,a+w+1,a+w)}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ii);g.computeVertexNormals();
  const n=g.attributes.normal;if(n.getY(500)<0){for(let i=0;i<ii.length;i+=3){const t=ii[i];ii[i]=ii[i+1];ii[i+1]=t}g.setIndex(ii);g.computeVertexNormals()}
  const m=new T.MeshStandardMaterial({roughness:.95,envMapIntensity:.6});m.onBeforeCompile=s=>{s.uniforms.uNoise=U.noise;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;').replace('#include <fog_vertex>','#include <fog_vertex>\nvW=transformed;vWN=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;uniform sampler2D uNoise;')
    .replace('#include <normal_fragment_maps>',`{vec2 a=texture2D(uNoise,vW.xz*.0011+vW.y*.0007).rg-.502,b=texture2D(uNoise,vW.xz*.0042+vW.y*.002).rg-.502;vec2 d=a*1.5+b*1.1;vec3 wn=normalize(vWN+vec3(d.x,0.,d.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);
     float st=wn.y+(texture2D(uNoise,vW.xz*.006).b-.5)*.45;diffuseColor.rgb=mix(vec3(.085,.105,.15),vec3(.90,.93,.98),smoothstep(.50,.66,st));
     float tr=smoothstep(60.,-120.,vW.y+(texture2D(uNoise,vW.xz*.01).b-.5)*160.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.15,.17)+.32*texture2D(uNoise,vW.xz*.03).b,tr*.85);diffuseColor.rgb*=vec3(.10,.13,.24);}`)};
  const M0=new T.Mesh(g,m);M0.frustumCulled=false;S.add(M0)}
function clouds(S){const g=new T.CircleGeometry(5600,64);g.rotateX(-Math.PI/2);
  for(const[y,al,o]of[[-172,1,0],[-158,.75,.37],[-147,.5,.71]]){const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uSun:U.sun,uNoise:U.noise,uTime:U.time,uA:{value:al},uO:{value:o}},
    vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:ATMOS+`varying vec3 vP;uniform sampler2D uNoise;uniform float uTime,uA,uO;
     float f(vec2 p){return texture2D(uNoise,p*.00042+uO+uTime*.00025).b*.6+texture2D(uNoise,p*.0016+uO*2.-uTime*.0004).b*.28+texture2D(uNoise,p*.0061+uO).b*.12;}
     void main(){float n=f(vP.xz),n2=f(vP.xz+uGlow.xz*70.);vec3 v=vP-cameraPosition;float d=length(v);v/=d;
      float dens=smoothstep(.62-uA*.5,.80-uA*.36,n);float li=clamp(.62+(n-n2)*5.5,0.,1.3);
      vec3 c=mix(vec3(.030,.045,.12),vec3(.20,.21,.36),li);float s=max(dot(v,uGlow),0.);c+=vec3(.55,.24,.20)*pow(s,5.)*.40*li;
      c=mix(c,airCol(normalize(vec3(v.x,.03,v.z))),1.-exp(-d*.00034));
      gl_FragColor=vec4(c,dens*uA*smoothstep(60.,300.,d));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }`}));m.position.y=y;m.renderOrder=1;m.frustumCulled=false;S.add(m)}}
