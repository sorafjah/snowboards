// 空気・光・雪の見た目（全部の素材で共通の空気の色を使う）
import * as T from './three.js?v=20261231h';
import {build} from './course.js?v=20261231h';
export {T};
const FY=build().yb(250); // ふもとの高さ（もやの こさに使う）
export const U={time:{value:0},sun:{value:new T.Vector3(-.30,.92,.24).normalize()},cheer:{value:0},noise:{value:null},pov:{value:0}};
export const SUNCOL=new T.Color(1.0,.95,.86);
// ---- 空の色（GLSL）
export const ATMOS=`
uniform vec3 uSun;
const vec3 uGlow=vec3(.943,.0,-.332);
vec3 airCol(vec3 d){float s=max(dot(d,uGlow),0.);float h=clamp(d.y,-.1,1.);
 vec3 top=vec3(.006,.013,.055),mid=vec3(.022,.045,.17),hor=mix(vec3(.035,.065,.20),vec3(.15,.11,.30),pow(s,1.5));
 vec3 c=mix(mid,top,smoothstep(.15,.75,h));c=mix(hor,c,smoothstep(-.02,.42,h));
 float lo=1.-smoothstep(.0,.20,h);
 c=mix(c,vec3(.85,.36,.30),lo*lo*lo*pow(s,3.)*.60);
 return c;}
`;
T.ShaderChunk.fog_pars_vertex=`#ifdef USE_FOG
varying vec3 vFW;
#endif`;
T.ShaderChunk.fog_vertex=`#ifdef USE_FOG
vFW=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
#endif`;
T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
#define FOGA ${(FY+30).toFixed(1)}
#define FOGB ${(FY-80).toFixed(1)}
varying vec3 vFW;uniform vec3 fogColor;uniform float fogDensity;
#ifndef AIR
#define AIR
${ATMOS.replace('uniform vec3 uSun;',`const vec3 uSun=vec3(${U.sun.value.toArray().map(v=>v.toFixed(5)).join(',')});`)}
#endif
#endif`;
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
{float fd=length(vFW);vec3 vd=vFW/max(fd,.001);float fy=cameraPosition.y+vFW.y;
float low=smoothstep(FOGA,FOGB,fy);
float ff=1.-exp(-fd*(fogDensity+low*.0016));
vec3 fc=airCol(normalize(vec3(vd.x,max(vd.y,.0)+.03,vd.z)));
gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(ff,0.,.97));}
#endif`;
// ---- くり返せるノイズ（法線 rg、高さ b、つぶ a）
export function makeNoise(n=256){
  const rnd=mul(7),h=new Float32Array(n*n);
  for(const[f,a]of[[4,1],[8,.6],[16,.4],[32,.26],[64,.16],[128,.09]]){const g=new Float32Array(f*f).map(()=>rnd());
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0,s=q(u-i),t=q(v-j),G=(a,b)=>g[(b%f)*f+a%f];
      h[y*n+x]+=a*((G(i,j)*(1-s)+G(i+1,j)*s)*(1-t)+(G(i,j+1)*(1-s)+G(i+1,j+1)*s)*t)}}
  let lo=9,hi=-9;h.forEach(v=>{lo=Math.min(lo,v);hi=Math.max(hi,v)});
  const d=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const g=(a,b)=>h[((b+n)%n)*n+(a+n)%n],i=(y*n+x)*4;
    d[i]=128+Math.max(-127,Math.min(127,(g(x-1,y)-g(x+1,y))*420));d[i+1]=128+Math.max(-127,Math.min(127,(g(x,y-1)-g(x,y+1))*420));
    d[i+2]=(h[y*n+x]-lo)/(hi-lo)*255;d[i+3]=rnd()*255}
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;
  t.h=h;t.n=n;t.lo=lo;t.hi=hi;return t}
const q=t=>t*t*(3-2*t);
export function mul(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// ---- 雪の素材
export function snowMat(o={}){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.72,metalness:0,envMapIntensity:.42,vertexColors:!!o.vc});
  m.defines={...m.defines};if(o.pipe)m.defines.PIPE=1;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uNoise:U.noise,uTime:U.time});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;attribute float aIce,aS;varying float vIce,vS;')
      .replace('#include <fog_vertex>','#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vIce=aIce;vS=aS;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying float vIce,vS;uniform sampler2D uNoise;uniform float uTime;
float gShade=1.;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float glint(vec2 p,float size,vec3 H,vec3 N){vec2 q=p/size,c=floor(q),f=fract(q)-.5;float r=h31(vec3(c,3.)),r2=h31(vec3(c,17.)),r3=h31(vec3(c,41.));
 vec2 o=(vec2(r2,r3)-.5)*.6;float dotm=smoothstep(.30,.0,length(f-o));
 float a=r*6.2832,t=sqrt(r2)*.75;vec3 n=normalize(N+vec3(cos(a)*t,0.,sin(a)*t));
 return dotm*smoothstep(.9965,.9999,dot(n,H))*step(.35,r3);}
`)
    .replace('#include <normal_fragment_maps>',`
 float vd=length(vW-cameraPosition);
 vec3 wN0=normalize((vec4(normal,0.)*viewMatrix).xyz);
#ifdef PIPE
 vec2 wp=vec2(vW.x,vS);
#else
 vec2 wp=vW.xz;
#endif
 vec2 n1=texture2D(uNoise,wp*.42).rg-.502,n2=texture2D(uNoise,wp*vec2(.03,.071)).rg-.502,n3=texture2D(uNoise,wp*vec2(1.9,2.3)).rg-.502;
 float nearF=1./(1.+vd*.045),midF=1./(1.+vd*.012);
#ifdef PIPE
 vec2 dn=n1*.40*nearF+n2*.34*midF+n3*.5*nearF*nearF;
 // 整地の すじ（壁を よこ切る向き）
 {float per=.23,ph=vW.x/per,aa=clamp(1.-fwidth(ph)*1.6,0.,1.);float wob=texture2D(uNoise,wp*vec2(.05,.013)).b;dn.x+=cos(ph*6.2832)*.12*aa*smoothstep(45.,8.,vd)*smoothstep(.2,.6,wob);
 float lane=vW.x/5.2,la=abs(fract(lane)-.5);dn.x+=smoothstep(.465,.5,la)*.13*sign(fract(lane)-.5);}
 vec3 tS=normalize(cross(vec3(1.,0.,0.),wN0));vec3 wN=normalize(wN0+vec3(dn.x,0.,0.)+tS*dn.y);
#else
 vec2 dn=n1*.75*nearF+n2*1.2*midF+n3*.55*nearF*nearF;
 vec3 wN=normalize(wN0+vec3(dn.x,0.,dn.y));
#endif
 normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
`)
    .replace('#include <color_fragment>',`#include <color_fragment>
 {
#ifdef PIPE
 vec2 q=vec2(vW.x,vS);
#else
 vec2 q=vW.xz;
#endif
 float b=texture2D(uNoise,q*.013).b,b2=texture2D(uNoise,q*.23).b;diffuseColor.rgb*=.80+.13*b+.09*b2;
#ifdef PIPE
 {float st=texture2D(uNoise,q*vec2(.19,.012)).b;diffuseColor.rgb*=mix(vec3(.80,.87,.97),vec3(1.04),clamp(st*1.4-.1,0.,1.));}
#endif
 diffuseColor.rgb*=vec3(.95,.975,1.02);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.24,.80),clamp(vIce,0.,1.)*(.6+.5*b2));
 // 照明の あかりだまり。まわりの森は 暗い
 float pool=.5+.5*cos(6.2832*(vW.x-4.)/24.);diffuseColor.rgb*=mix(vec3(.66,.80,1.10),vec3(1.),pool);float az=abs(vW.z);
 gShade=mix(mix(.40,1.15,pool),.13,smoothstep(17.,34.,az))*mix(1.,.12,smoothstep(-26.,-60.,vW.x))*mix(1.,.16,smoothstep(250.,300.,vW.x));
 }`)
    .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=gShade;'))
    .replace('#include <opaque_fragment>',`
 {vec3 V=normalize(cameraPosition-vW),Hh=normalize(V+uSun),wN2=normalize((vec4(normal,0.)*viewMatrix).xyz);
 float sunK=gShade;
 #if NUM_DIR_LIGHT_SHADOWS > 0
 sunK*=.4+.6*smoothstep(0.,.5,dot(reflectedLight.directDiffuse,vec3(.33)));
 #endif
 float lv=max(0.,log2(max(vd,1.)/5.)),lf=fract(lv),sz=.024*exp2(floor(lv));
 float g=glint(vW.xz,sz,Hh,wN2)*(1.-lf)+glint(vW.xz+7.3,sz*2.,Hh,wN2)*lf;
 float gk=1.;
 outgoingLight+=vec3(1.,.90,.74)*g*7.*sunK*gk*smoothstep(260.,30.,vd);
 float fw=pow(max(dot(-V,uSun),0.),3.);outgoingLight+=vec3(.7,.8,1.)*fw*.10*sunK*(1.-abs(dot(wN2,V)));
 // かげの中は 青く すきとおる
 outgoingLight+=vec3(.012,.035,.10)*(1.-max(dot(wN2,uSun),0.)*sunK)*(.25+gShade);}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'hp'+(o.pipe?'p':'');
  return m}
// ---- まとめ役
export class Geo{constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.k=0}
  add(g,m,col){const a=g.attributes.position,b=g.attributes.normal,v=new T.Vector3,nm=new T.Matrix3().getNormalMatrix(m),c=new T.Color(col);
    for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(b,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.c.push(c.r,c.g,c.b)}
    if(g.index)for(const j of g.index.array)this.i.push(j+this.k);else for(let j=0;j<a.count;j++)this.i.push(j+this.k);this.k+=a.count;return this}
  box(x,y,z,w,h,d,col,rz=0,ry=0){return this.add(BOX,M(x,y,z,w,h,d,rz,ry),col)}
  build(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}}
const BOX=new T.BoxGeometry(1,1,1),_o=new T.Object3D();
export function M(x,y,z,sx=1,sy=sx,sz=sx,rz=0,ry=0,rx=0){_o.position.set(x,y,z);_o.rotation.set(rx,ry,rz,'YZX');_o.scale.set(sx,sy,sz);_o.updateMatrix();return _o.matrix.clone()}
