// 空気・光・雪の見た目（全部の素材で共通の空気の色を使う）
import * as T from './three.js?v=20261230a';
import {build,COURSES} from './course.js?v=20261230a';
export {T};
const FY=build('line3').y(690); // ふもとの高さ（もやの こさに使う）
export const U={time:{value:0},sun:{value:new T.Vector3(.66,.44,-.61).normalize()},cheer:{value:0},noise:{value:null},shade:{value:null},pov:{value:0}};
export const SUNCOL=new T.Color(1.0,.90,.74);
// ---- 空の色（GLSL）
export const ATMOS=`
uniform vec3 uSun;
vec3 airCol(vec3 d){float s=max(dot(d,uSun),0.);float h=clamp(d.y,-.1,1.);
 vec3 top=vec3(.035,.15,.50),mid=vec3(.15,.41,.86),hor=vec3(.66,.82,.96);
 vec3 c=mix(mid,top,smoothstep(.12,.75,h));c=mix(hor,c,smoothstep(-.02,.30,h));
 float lo=1.-smoothstep(.0,.38,h);
 c=mix(c,vec3(1.15,1.02,.84),lo*pow(s,3.)*.70);
 c+=vec3(1.,.80,.52)*pow(s,14.)*.34;return c;}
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
float ff=1.-exp(-fd*(fogDensity+low*.0011));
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
export const SH={x0:-60,x1:740,z0:-80,z1:80}; // かげの絵が おおう はんい
export function snowMat(o={}){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.72,metalness:0,envMapIntensity:.55,vertexColors:!!o.vc});
  m.defines={...m.defines};if(o.track)m.defines.TRACK=1;if(o.paint)m.defines.PAINT=1;if(o.hill){m.defines.HILL=1;m.defines.LN=o.lines.length;m.defines.LANEW=o.lane.toFixed(1)}
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uNoise:U.noise,uShade:U.shade,uTime:U.time,uL:{value:o.lines||[]}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;attribute float aIce;varying float vIce;')
      .replace('#include <fog_vertex>','#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vIce=aIce;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying float vIce;uniform sampler2D uNoise,uShade;uniform float uTime;
#ifdef HILL
uniform vec3 uL[LN];
#endif
float gShade=1.;float gGr=0.;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float glint(vec2 p,float size,vec3 H,vec3 N){vec2 q=p/size,c=floor(q),f=fract(q)-.5;float r=h31(vec3(c,3.)),r2=h31(vec3(c,17.)),r3=h31(vec3(c,41.));
 vec2 o=(vec2(r2,r3)-.5)*.6;float dotm=smoothstep(.30,.0,length(f-o));
 float a=r*6.2832,t=sqrt(r2)*.75;vec3 n=normalize(N+vec3(cos(a)*t,0.,sin(a)*t));
 return dotm*smoothstep(.9965,.9999,dot(n,H))*step(.35,r3);}
`)
    .replace('#include <normal_fragment_maps>',`
 float vd=length(vW-cameraPosition);
 vec2 wp=vW.xz;
 vec2 n1=texture2D(uNoise,wp*.42).rg-.502,n2=texture2D(uNoise,wp*vec2(.03,.071)).rg-.502,n3=texture2D(uNoise,wp*vec2(1.9,2.3)).rg-.502;
 float nearF=1./(1.+vd*.045),midF=1./(1.+vd*.012);
 float rough1=.55,rough2=.62;
#ifdef HILL
 float gw=LANEW;
 gGr=smoothstep(gw+1.,gw-.6,abs(vW.z))*step(-6.,vW.x);
 rough1=mix(.75,.42,gGr);rough2=mix(1.2,.50,gGr);
#endif
#ifdef TRACK
 rough1=.30;rough2=.1;
#endif
 vec2 dn=n1*rough1*nearF+n2*rough2*midF+n3*.55*nearF*nearF;
#ifdef HILL
 {float per=.21,ph=vW.z/per,aa=clamp(1.-fwidth(ph)*1.6,0.,1.);float wob=texture2D(uNoise,wp*vec2(.013,.05)).b;
 dn.y+=cos(ph*6.2832)*.13*aa*gGr*smoothstep(60.,12.,vd)*smoothstep(.25,.6,wob);
 float lane=vW.z/4.4,la=abs(fract(lane)-.5);dn.y+=smoothstep(.46,.5,la)*.16*gGr*sign(fract(lane)-.5);}
#endif
#ifdef TRACK
 if(vIce<.5){float ph=vW.z/.05,aa=clamp(1.-fwidth(ph)*1.8,0.,1.);dn.y+=cos(ph*6.2832)*.22*aa;}
 else dn*=.35;
#endif
 vec3 wN=normalize((vec4(normal,0.)*viewMatrix).xyz+vec3(dn.x,0.,dn.y));
 normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
`)
    .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
#ifdef TRACK
 roughnessFactor=mix(.6,.16,vIce);
#endif`)
    .replace('#include <color_fragment>',`#include <color_fragment>
 {float b=texture2D(uNoise,vW.xz*.013).b,b2=texture2D(uNoise,vW.xz*.23).b;diffuseColor.rgb*=.80+.13*b+.09*b2;
#ifdef HILL
 {float st=texture2D(uNoise,vW.xz*vec2(.012,.19)).b,s3=texture2D(uNoise,vW.xz*vec2(.05,.9)+.3).b;diffuseColor.rgb*=mix(vec3(.80,.87,.97),vec3(1.05),clamp(st*1.1+s3*.5-.25,0.,1.));}
#endif
 diffuseColor.rgb*=vec3(.955,.975,1.);
#ifdef PAINT
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.42,.86),clamp(vIce,0.,1.)*(.55+.55*b2));
#endif
#ifdef HILL
 float inn=smoothstep(LANEW-1.2,LANEW-1.5,abs(vW.z));float ww=max(fwidth(vW.x),.02),tex=.62+.5*b2;
 for(int i=0;i<LN;i++){float w=uL[i].y;float k=smoothstep(w+ww,w-.02,abs(vW.x-uL[i].x))*inn*tex*uL[i].z;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.42,.86),k);}
#endif
 vec2 su=vec2((vW.x-(${SH.x0.toFixed(1)}))/${(SH.x1-SH.x0).toFixed(1)},(vW.z-(${SH.z0.toFixed(1)}))/${(SH.z1-SH.z0).toFixed(1)});
#ifndef TRACK
 vec4 sm=texture2D(uShade,su);float ins=step(0.,su.x)*step(su.x,1.)*step(0.,su.y)*step(su.y,1.);
 gShade=mix(1.,sm.r,ins);diffuseColor.rgb*=mix(1.,.72+.28*sm.g,ins);
#endif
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
#ifdef TRACK
 gk=1.-vIce*.7;
#endif
 outgoingLight+=vec3(1.,.90,.74)*g*7.*sunK*gk*smoothstep(260.,30.,vd);
 float fw=pow(max(dot(-V,uSun),0.),3.);outgoingLight+=vec3(1.,.86,.62)*fw*.20*sunK*(1.-abs(dot(wN2,V)));
 // かげの中は 青く すきとおる
 outgoingLight+=vec3(.025,.06,.13)*(1.-max(dot(wN2,uSun),0.)*sunK);}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'snow'+(o.track?'t':'')+(o.hill?'h':'')+(o.paint?'p':'');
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
