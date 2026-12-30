// 舞台：空・山・雲の海・コースの雪・ジャンプ台・森・リフト・お客さん
import {T,U,ATMOS,SUNCOL,snowMat,makeNoise,mul,Geo,M,SH} from './gfx.js?v=20261230a';
import {clamp,lerp,smooth} from './course.js?v=20261230a';
export const LANE=12;let C=null,NZ=null;
const nz=(x,z)=>{const n=NZ.n,u=((x%n)+n)%n,v=((z%n)+n)%n,i=u|0,j=v|0,s=u-i,t=v-j,g=(a,b)=>NZ.h[(b%n)*n+a%n];return lerp(lerp(g(i,j),g(i+1,j),s),lerp(g(i,j+1),g(i+1,j+1),s),t)-1.25};
export function ground(x,z){const az=Math.abs(z);let y=C.y(x);const w=LANE+smooth(560,620,x)*9,out=smooth(w-.5,w+14,az);
  y+=smooth(w-.6,w+1.6,az)*.8+out*(1.3+nz(x*.9+40,z*.9)*7)+smooth(w+10,170,az)*(z<0?30:12);const e=smooth(C.endX,C.endX+110,x);y-=e*e*70;const s=smooth(-30,-90,x);return y-s*18}
// カメラ用：台の上も ふくめた高さ
export function solid(x,z){let y=ground(x,z);const k=C.kick(x);if(k){const j=C.jumps.find(j=>x<=j.lip);y+=k*smooth(j.w+k*.75,j.w,Math.abs(z))}return y}
export function makeStage(R,course,quality){
  C=course;C.endX=C.end;const S=new T.Scene(),yE=C.y(C.end),dy=yE+75;NZ=U.noise.value=makeNoise(256);S.fog=new T.FogExp2(0xffffff,.00036);
  const sky=new T.Mesh(new T.SphereGeometry(7000,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{uSun:U.sun,uNoise:U.noise,uTime:U.time},
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:ATMOS+`varying vec3 vD;uniform sampler2D uNoise;uniform float uTime;void main(){vec3 d=normalize(vD);vec3 c=airCol(d);float s=max(dot(d,uSun),0.);
     c+=vec3(1.,.88,.65)*pow(s,120.)*.9+vec3(1.,.95,.85)*smoothstep(.99935,.99975,s)*14.;
     if(d.y>.02){vec2 p=d.xz/(d.y+.12);float n=texture2D(uNoise,p*vec2(.035,.10)+uTime*.0004).b*.6+texture2D(uNoise,p*vec2(.12,.3)+3.).b*.4;
      float k=smoothstep(.55,.88,n)*smoothstep(.02,.25,d.y)*.5;c=mix(c,mix(vec3(.93,.96,1.),vec3(1.3,1.18,1.),pow(s,4.)),k);}
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));sky.renderOrder=-10;sky.frustumCulled=false;S.add(sky);
  {const e=new T.Scene();e.add(sky.clone());const fl=new T.Mesh(new T.CircleGeometry(3000,24),new T.MeshBasicMaterial({color:new T.Color(.66,.76,.90)}));fl.rotation.x=-Math.PI/2;fl.position.y=-60;fl.material.fog=false;e.add(fl);
    const p=new T.PMREMGenerator(R);S.environment=p.fromScene(e,0,1,9000).texture;S.environmentIntensity=.62}
  const sun=new T.DirectionalLight(SUNCOL,3.3);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=sc.bottom=-7;sc.right=sc.top=7;sc.near=1;sc.far=70;sun.shadow.mapSize.setScalar(quality>1?1536:1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;sun.shadow.radius=3;S.add(sun,sun.target);
  S.add(new T.HemisphereLight(new T.Color(.42,.62,1.0),new T.Color(.66,.74,.88),.75));
  // 地面
  const xs=[],zs=[];for(let x=-150;x<800;x+=x>-10&&x<700?2:6)xs.push(x);xs.push(800);
  {let z=0,d=1.2;const a=[];while(z<190){a.push(z);z+=d;if(z>24)d*=1.13}a.push(190);for(let i=a.length-1;i>0;i--)zs.push(-a[i]);zs.push(...a)}
  const P=[],N=[],Ic=[],I=[];
  for(const x of xs)for(const z of zs){P.push(x,ground(x,z),z);const e=.8,nx=ground(x-e,z)-ground(x+e,z),nzv=ground(x,z-e)-ground(x,z+e),l=Math.hypot(nx,2*e,nzv);N.push(nx/l,2*e/l,nzv/l);Ic.push(0)}
  const nzc=zs.length;for(let i=0;i<xs.length-1;i++)for(let j=0;j<nzc-1;j++){const a=i*nzc+j,b=a+nzc;I.push(a,a+1,b,b,a+1,b+1)}
  const bg=(P,N,A,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('aIce',new T.Float32BufferAttribute(A,1));g.setIndex(I);return g};
  // 着地の目印（青い線）：手前のふちは太く、その先は細く
  const lines=[];for(const j of C.jumps){const a=j.lip+j.d[0]-7;lines.push(new T.Vector3(a,.28,.9));for(let k=1;k<=4;k++)lines.push(new T.Vector3(a+k*(j.d[1]-j.d[0]+12)/4,.09,.7))}
  const gnd=new T.Mesh(bg(P,N,Ic,I),snowMat({hill:1,lines,lane:LANE}));gnd.receiveShadow=true;S.add(gnd);
  // ジャンプ台
  const km=snowMat({paint:1});km.side=T.DoubleSide;
  for(const j of C.jumps){const p=[],n=[],a=[],ii=[],K=26,x0=j.lip-j.len;const cross=(x,k)=>{const y=C.y(x),w=j.w;return[[-w-k*.75-.25,y-.12],[-w,y+k],[-w+.35,y+k],[0,y+k],[w-.35,y+k],[w,y+k],[w+k*.75+.25,y-.12]]};
    const rows=[];for(let i=0;i<=K;i++){const x=x0+j.len*Math.min(1,i/K);rows.push([x,cross(x,i===K?j.h:j.h*Math.pow(i/K,2.1)+.005)])}
    // 面ごとに 点をわけて かどを立てる
    const q=(A,B,CC,D,pa)=>{const k=p.length/3,u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[CC[0]-A[0],CC[1]-A[1],CC[2]-A[2]];let m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...m)||1,s=m[1]<-1e-6*l?-1:1;m=m.map(t=>t/l*s);[A,B,CC,D].forEach((t,i)=>{p.push(...t);n.push(...m);a.push(pa[i])});ii.push(k,k+1,k+2,k+2,k+1,k+3)};
    for(let i=0;i<K;i++)for(let s=0;s<6;s++){const[xa,A]=rows[i],[xb,B]=rows[i+1],lp=smooth(j.lip-1.5,j.lip-1.25,(xa+xb)/2)*.9,ed=s===1||s===4?.8:0,side=s===0||s===5?0:Math.max(lp,ed);q([xa,A[s][1],A[s][0]],[xb,B[s][1],B[s][0]],[xa,A[s+1][1],A[s+1][0]],[xb,B[s+1][1],B[s+1][0]],[side,side,side,side])}
    // 台の うしろの かべ
    {const L=rows[K][1],x=j.lip;for(let s=0;s<6;s++){const yb=C.y(x+.7)-.2;const A=[x,L[s][1],L[s][0]],B=[x,L[s+1][1],L[s+1][0]];q(A,B,[x+.7,Math.min(yb,L[s][1]),L[s][0]],[x+.7,Math.min(yb,L[s+1][1]),L[s+1][0]],[0,0,0,0])}}
    const m=new T.Mesh(bg(p,n,a,ii),km);m.receiveShadow=true;S.add(m)}
  // かざり
  const G=new Geo,dark='#26313d',steel='#66747f',cols=['#e8502e','#f4f6f8','#1f6fc4'];
  // スタート：板の床と 門
  {const y=C.y(-4);G.box(-6.5,y-.25,0,7,.5,7,'#8a6b4e',-.05);for(const s of[-1,1]){G.box(-2.6,C.y(-2.6)+2,s*3.7,.36,4.6,.36,'#1f6fc4');G.box(-9.6,y+1,s*3.4,.14,2.4,.14,steel)}G.box(-2.6,C.y(-2.6)+4.5,0,.5,1.1,7.8,'#1f6fc4');G.box(-2.6,C.y(-2.6)+4.5,0,.54,.16,7.9,'#f4f6f8');G.box(-9.6,y+1.9,0,.1,.1,6.8,steel);G.box(-14,y+1.5,5.6,6,4,4,'#a9603c');G.box(-14,y+3.75,5.6,7,.5,5,'#f2f6fb')}
  // 台のわきの 旗と、コースのふちの ポール
  const flag=(x,z,h,c)=>{const y=ground(x,z);G.box(x,y+h/2,z,.07,h,.07,dark);G.box(x+.03,y+h*.66,z+.33,.05,h*.55,.62,c)};
  C.jumps.forEach((j,i)=>{for(const s of[-1,1])for(let k=0;k<3;k++)flag(j.lip-j.len*(k*.55)-.5,s*(j.w+j.h*.75+1.1),3.1,cols[(k+i)%3])});
  for(let x=14;x<C.stop;x+=9)for(const s of[-1,1]){const z=s*(LANE+.9),y=ground(x,z);G.box(x,y+.6,z,.07,1.5,.07,(x/9|0)%2?'#e8502e':'#1f6fc4')}
  // ゴールの門と、とまる所の柵
  {const x=C.stop+6,y=C.y(x);for(const s of[-1,1])G.box(x,y+3.4,s*11,1.3,7.6,1.3,'#e8502e');G.box(x,y+7.2,0,1.3,1.7,23.3,'#e8502e');G.box(x-.68,y+7.2,0,.06,.9,18,'#f4f6f8');
    const xe=C.end-14;for(let z=-20;z<20;z+=4)G.box(xe,ground(xe,z)+.7,z+2,.14,1.2,4,cols[Math.abs(z/4|0)%3]);for(let q=C.stop+12;q<xe;q+=4)for(const s of[-1,1]){const z=s*20.6;G.box(q+2,ground(q+2,z)+.6,z,4,1.1,.12,(q/4|0)%4?'#1f6fc4':'#f4f6f8')}}
  // リフト
  {const z=-25;for(let x=-20;x<C.end-30;x+=58){const y=ground(x,z);G.box(x,y+5,z,.5,11,.5,steel);G.box(x,y+10.3,z,.35,.3,5,steel);G.box(x,y+10.6,z-2.3,1.6,.2,.3,dark);G.box(x,y+10.6,z+2.3,1.6,.2,.3,dark)}
    for(let x=-20;x<C.end-88;x+=58)for(const s of[-1,1]){const a=ground(x,z)+10.6,b=ground(x+58,z)+10.6;for(let k=0;k<4;k++){const f=q=>lerp(a,b,q)-Math.sin(q*Math.PI)*1.4,y0=f(k/4),y1=f((k+1)/4);G.box(x+58*(k+.5)/4,(y0+y1)/2,z+s*2.3,Math.hypot(14.5,y1-y0),.05,.05,dark,Math.atan2(y1-y0,14.5))}}}
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,envMapIntensity:.7});S.add(new T.Mesh(G.build(),mat));
  const lift=chairs(S,mat);
  const spots=forest();trees(S,spots,quality);
  // お客さん：3本目の着地のわきと、ゴールの まわり
  const seats=[],r=mul(9);{const j=C.jumps[2];for(const s of[-1,1])for(let k=0;k<3;k++)for(let x=j.lip+66;x<C.stop;x+=.95)if(r()<.62-k*.08){const z=s*(LANE+2.4+k*1.25+r()*.5);seats.push([x,ground(x,z)-.03,z,s>0?Math.PI/2:-Math.PI/2])}
    for(const s of[-1,1])for(let k=0;k<4;k++)for(let x=C.stop+13;x<C.end-15;x+=.85)if(r()<.8){const z=s*(21.7+k*1.1);seats.push([x,ground(x,z)-.03,z,s>0?Math.PI/2:-Math.PI/2])}
    for(let k=0;k<5;k++)for(let z=-19;z<19;z+=.85)if(r()<.8){const x=C.end-12.6+k*1.05;seats.push([x,ground(x,z)-.03,z,Math.PI])}
    for(const q of[0,1])for(const s of[-1,1])for(let k=0;k<9;k++){const x=C.jumps[q].lip+C.jumps[q].d[0]+r()*22,z=s*(LANE+2+r()*2);seats.push([x,ground(x,z)-.03,z,s>0?Math.PI/2:-Math.PI/2])}}
  crowd(S,seats,quality);const far=new T.Group();far.position.y=dy;S.add(far);mountains(far);clouds(far);
  U.shade.value=shadeMap(spots,quality);
  return{S,sun,sky,lift}}
function chairs(S,mat){const g=new Geo;g.box(0,-1.2,0,.06,2.4,.06,'#39444f');g.box(0,-2.5,0,.5,.08,1.8,'#e8502e');g.box(-.26,-2.1,0,.08,.8,1.8,'#e8502e');const n=26,im=new T.InstancedMesh(g.build(),mat,n),o=new T.Object3D(),L=C.end-130,z=-25;im.frustumCulled=false;S.add(im);
  const yy=x=>{const k=(x+20)/58,i=Math.floor(k),q=k-i,a=ground(-20+i*58,z),b=ground(38+i*58,z);return lerp(a,b,q)+10.6-Math.sin(q*Math.PI)*1.4};const Y=new Float32Array(L+2);for(let i=0;i<=L+1;i++)Y[i]=yy(-18+i);
  return t=>{for(let i=0;i<n;i++){const up=i%2,u=((i/n+t*.0042*(up?-1:1))%1+1)%1*L,k=u|0;o.position.set(-18+u,lerp(Y[k],Y[k+1],u-k),z+(up?2.3:-2.3));o.rotation.set(Math.sin(t*.8+i)*.04,up?Math.PI:0,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.instanceMatrix.needsUpdate=true}}
function forest(){const r=mul(21),a=[],grid=new Map;
  for(let k=0;k<9000&&a.length<1250;k++){const x=lerp(-130,760,r()),z=lerp(-150,150,r()),az=Math.abs(z);let w=x>C.jumps[2].lip+58?20:LANE+4.5;if(x>570)w=30;if(x>C.end-20)w=36;if(az<w)continue;if(Math.abs(z+25)<5)continue;if(x<-2&&x>-24&&az<14)continue;
    const den=nz(x*2+9,z*2)*1.1+.66-(az-w)*.0035;if(r()>den)continue;const c=(x/3|0)+','+(z/3|0);if(grid.has(c))continue;grid.set(c,1);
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
  const put=(l,g)=>{const m=new T.InstancedMesh(g,mat,l.length),o=new T.Object3D(),c=new T.Color;l.forEach((t,i)=>{o.position.set(t[0],t[1],t[2]);o.rotation.set((i%7-3)*.012,t[4],(i%5-2)*.012);o.scale.set(t[3]*t[5],t[3],t[3]*t[5]);o.updateMatrix();m.setMatrixAt(i,o.matrix);c.setScalar(.85+(i%9)*.035);m.setColorAt(i,c)});m.frustumCulled=false;S.add(m)};
  const h=near.length>>1;put(near.slice(0,h),quality>1?treeGeo(9,8,3):treeGeo(8,7,3));put(near.slice(h),quality>1?treeGeo(8,8,8):treeGeo(7,6,8));put(far,treeGeo(5,5,5));}
function shadeMap(tr,quality){const w=quality>1?4096:3072,h=w*(SH.z1-SH.z0)/(SH.x1-SH.x0)|0,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);
  const sx=w/(SH.x1-SH.x0),sz=h/(SH.z1-SH.z0),s=U.sun.value;g.globalCompositeOperation='multiply';
  const px=x=>(x-SH.x0)*sx,pz=z=>(z-SH.z0)*sz;
  const cast=(x,z,hh)=>{const k=hh/Math.max(.12,s.y+(ground(x-s.x*8,z-s.z*8)-ground(x,z))/8);return[-s.x*k,-s.z*k]};
  for(const t of tr){const[x,y,z,H]=t;if(Math.abs(z)>90)continue;const[dx,dz]=cast(x,z,H),L=Math.hypot(dx,dz);if(!(L<90))continue;const ux=dx/L,uz=dz/L,R=H*.17;
    g.fillStyle='rgba(20,255,20,.80)';g.beginPath();for(let i=0;i<=8;i++){const f=i/8,wd=R*(1-f)*(i%2?1.15:.8);const q=[x+dx*f-uz*wd,z+dz*f+ux*wd];i?g.lineTo(px(q[0]),pz(q[1])):g.moveTo(px(q[0]),pz(q[1]))}
    for(let i=8;i>=0;i--){const f=i/8,wd=R*(1-f)*(i%2?1.15:.8);g.lineTo(px(x+dx*f+uz*wd),pz(z+dz*f-ux*wd))}g.fill();
    const rg=g.createRadialGradient(px(x),pz(z),0,px(x),pz(z),R*1.5*sx);rg.addColorStop(0,'rgba(120,90,120,.8)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(px(x-R*2),pz(z-R*2),R*4*sx,R*4*sz)}
  // 台の影
  g.fillStyle='rgba(20,255,20,.8)';for(const j of C.jumps){const[dx,dz]=cast(j.lip,0,j.h);g.beginPath();[[j.lip-j.len,j.w],[j.lip-j.len,-j.w],[j.lip+dx,-j.w+dz],[j.lip+dx,j.w+dz],[j.lip,j.w]].forEach((q,i)=>i?g.lineTo(px(q[0]),pz(q[1])):g.moveTo(px(q[0]),pz(q[1])));g.fill()}
  const c2=document.createElement('canvas');c2.width=w;c2.height=h;const g2=c2.getContext('2d');g2.filter='blur(1.4px)';g2.drawImage(c,0,0);
  const t=new T.CanvasTexture(c2);t.flipY=false;t.anisotropy=8;return t}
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
     float tr=smoothstep(60.,-120.,vW.y+(texture2D(uNoise,vW.xz*.01).b-.5)*160.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.15,.17)+.32*texture2D(uNoise,vW.xz*.03).b,tr*.85);}`)};
  const M0=new T.Mesh(g,m);M0.frustumCulled=false;S.add(M0)}
function clouds(S){const g=new T.CircleGeometry(5600,64);g.rotateX(-Math.PI/2);
  for(const[y,al,o]of[[-172,1,0],[-158,.75,.37],[-147,.5,.71]]){const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uSun:U.sun,uNoise:U.noise,uTime:U.time,uA:{value:al},uO:{value:o}},
    vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:ATMOS+`varying vec3 vP;uniform sampler2D uNoise;uniform float uTime,uA,uO;
     float f(vec2 p){return texture2D(uNoise,p*.00042+uO+uTime*.00025).b*.6+texture2D(uNoise,p*.0016+uO*2.-uTime*.0004).b*.28+texture2D(uNoise,p*.0061+uO).b*.12;}
     void main(){float n=f(vP.xz),n2=f(vP.xz+uSun.xz*70.);vec3 v=vP-cameraPosition;float d=length(v);v/=d;
      float dens=smoothstep(.62-uA*.5,.80-uA*.36,n);float li=clamp(.62+(n-n2)*5.5,0.,1.3);
      vec3 c=mix(vec3(.46,.56,.76),vec3(1.10,1.05,1.0),li);float s=max(dot(v,uSun),0.);c+=vec3(1.,.6,.3)*pow(s,5.)*.35;
      c=mix(c,airCol(normalize(vec3(v.x,.03,v.z))),1.-exp(-d*.00034));
      gl_FragColor=vec4(c,dens*uA*smoothstep(60.,300.,d));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }`}));m.position.y=y;m.renderOrder=1;m.frustumCulled=false;S.add(m)}}
