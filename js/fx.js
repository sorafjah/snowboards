// 雪煙・舞う雪・シュプール
import {T,U,ATMOS} from './gfx.js?v=20261231a';
export class Snow{
  constructor(S,n=900){this.n=n;this.i=0;const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    this.A=new T.InstancedBufferAttribute(new Float32Array(n*4),4);this.B=new T.InstancedBufferAttribute(new Float32Array(n*4),4);for(const a of[this.A,this.B])a.setUsage(T.DynamicDrawUsage);g.setAttribute('aP',this.A);g.setAttribute('aQ',this.B);
    this.v=new Float32Array(n*3);this.l=new Float32Array(n*4);this.gy=new Float32Array(n);
    this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uSun:U.sun,uNoise:U.noise},
      vertexShader:`attribute vec4 aP,aQ;varying vec2 vU;varying vec4 vQ;varying vec3 vW;varying float vL;void main(){vU=position.xy;vQ=aQ;vec4 mv=viewMatrix*vec4(aP.xyz,1.);float a=aQ.y*6.283,c=cos(a),s=sin(a);float sz=aP.w;float lim=max(.15,-mv.z*.35);sz=min(sz,lim);mv.xy+=mat2(c,s,-s,c)*position.xy*sz;vW=aP.xyz-cameraPosition;vL=dot(mat2(c,s,-s,c)*position.xy,vec2(-.55,.83));gl_Position=projectionMatrix*mv;}`,
      fragmentShader:ATMOS+`varying float vL;varying vec2 vU;varying vec4 vQ;varying vec3 vW;uniform sampler2D uNoise;void main(){float r=length(vU);if(r>1.||vQ.x<.004)discard;float n=texture2D(uNoise,vU*.16+vQ.yz).b;float d;vec3 V=normalize(vW);float fs=pow(max(dot(V,uSun),0.),4.);
       if(vQ.w>.5){d=smoothstep(1.,.2,r);}else d=smoothstep(1.,.0,r+(n-.5)*1.1)*smoothstep(.22,.62,n+.2*(1.-r));
       float li=.62+.45*(n-.4)+vU.y*.0;vec3 c=mix(vec3(.40,.52,.80),vec3(1.12,1.02,.94),clamp((n-.36)*2.6+vL*.25,0.,1.));c+=vec3(1.,.72,.42)*fs*.9;
       gl_FragColor=vec4(c,d*vQ.x*smoothstep(1.2,4.6,length(vW)));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`}));this.m.frustumCulled=false;this.m.renderOrder=5;S.add(this.m)}
  // 位置, 速度, 大きさ, 寿命, こさ, つぶか, 地面の高さ
  add(x,y,z,vx,vy,vz,size,life,al,grain=0,gy=-1e9){const i=this.i;this.i=(i+1)%this.n;this.A.setXYZW(i,x,y,z,size);this.B.setXYZW(i,al,Math.random(),Math.random(),grain);this.v.set([vx,vy,vz],i*3);this.l.set([life,life,size,al],i*4);this.gy[i]=gy}
  step(dt){const a=this.A.array,b=this.B.array,v=this.v,l=this.l;for(let i=0;i<this.n;i++){const L=l[i*4];if(L<=0)continue;const j=i*3,k=i*4,gr=b[k+3]>.5;l[k]=L-dt;const t=1-Math.max(0,l[k])/l[k+1];
      const dr=Math.exp(-dt*(gr?.5:2.6));v[j]*=dr;v[j+2]*=dr;v[j+1]=v[j+1]*dr-(gr?7.5:.55)*dt;a[k]+=v[j]*dt;a[k+1]+=v[j+1]*dt;a[k+2]+=v[j+2]*dt;
      if(a[k+1]<this.gy[i]){a[k+1]=this.gy[i];v[j+1]=0;if(gr)l[k]=0}
      a[k+3]=l[k+2]*(gr?1:1+t*3.2);b[k]=l[k]<=0?0:l[k+3]*(gr?1:Math.min(1,t*14)*(1-t)*(1-t*.3))}
    this.A.needsUpdate=this.B.needsUpdate=true}
  clear(){this.l.fill(0);for(let i=0;i<this.n;i++)this.B.array[i*4]=0;this.B.needsUpdate=true}
}
// カメラのまわりに いつも舞っている雪（速いほど すじになる）
export class Flakes{
  constructor(S,n=420){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const p=new Float32Array(n*4);for(let i=0;i<n*4;i++)p[i]=Math.random();g.setAttribute('aS',new T.InstancedBufferAttribute(p,4));
    this.u={uC:{value:V()},uV:{value:V()},uSun:U.sun,uTime:U.time,uAl:{value:.6}};
    this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,vertexShader:`attribute vec4 aS;uniform vec3 uC,uV;uniform float uTime;varying vec2 vU;varying float vA;varying vec3 vW;
      void main(){vec3 B=vec3(26.,16.,26.);vec3 w=aS.xyz*B+vec3(uTime*.5,-uTime*(.35+aS.w*.3),sin(uTime*.6+aS.w*20.)*.5);w=mod(w-uC,B)-B*.5+uC;vec3 e=w-uV*.022;
       vec4 a=projectionMatrix*viewMatrix*vec4(w,1.),b=projectionMatrix*viewMatrix*vec4(e,1.);float sz=.006+.010*aS.w;vec2 A=a.xy/a.w,D=b.xy/b.w;vec2 as=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);vec2 d=(D-A)*as;float l=length(d);vec2 dir=l>1e-5?d/l:vec2(0.,1.);vec2 nn=vec2(-dir.y,dir.x);
       float r=sz*projectionMatrix[1][1]/a.w;vec4 q=position.y<.5?a:b;vec2 off=(nn*position.x*r+dir*(position.y-.5)*2.*r)/as;gl_Position=vec4(q.xy+off*q.w,q.z,q.w);if(a.w<.4||b.w<.4)gl_Position=vec4(9.,9.,9.,1.);
       vU=vec2(position.x,position.y);vW=w-cameraPosition;float L=length(vW);vA=smoothstep(.6,2.5,L)*smoothstep(13.,6.,L)/(1.+l/r*.10);}`,
      fragmentShader:`varying vec2 vU;varying float vA;varying vec3 vW;uniform vec3 uSun;uniform float uAl;void main(){float d=(1.-vU.x*vU.x)*smoothstep(0.,.2,vU.y)*smoothstep(1.,.8,vU.y);float s=pow(max(dot(normalize(vW),uSun),0.),5.);gl_FragColor=vec4(mix(vec3(.92,.95,1.),vec3(1.6,1.25,.9),s),d*vA*uAl*(.6+s));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));this.m.frustumCulled=false;this.m.renderOrder=6;S.add(this.m)}
}
const V=()=>new T.Vector3;
export class Trail{ // 板のあと
  constructor(S,n=420){this.n=n;this.g=[0,1].map(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*9),3).setUsage(T.DynamicDrawUsage));g.setAttribute('aV',new T.Float32BufferAttribute(new Float32Array(n*3).map((_,i)=>i%3-1),1));const ii=[];for(let i=0;i<n-1;i++){const a=i*3;ii.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5)}g.setIndex(ii);g.setDrawRange(0,0);
      const m=new T.Mesh(g,Trail.mat||(Trail.mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:'attribute float aV;varying float v;void main(){v=aV;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying float v;void main(){float a=abs(v);float lip=smoothstep(.55,.8,a)*smoothstep(1.,.85,a);float gr=smoothstep(.7,.5,a);vec3 c=mix(vec3(.30,.44,.68),vec3(1.15,1.05,.98),lip);gl_FragColor=vec4(c,max(gr*.55,lip*.8));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`})));m.frustumCulled=false;m.renderOrder=2;S.add(m);return g});this.k=0}
  clear(){this.k=0;this.g.forEach(g=>g.setDrawRange(0,0))}
  put(pts){if(this.k>=this.n)return;pts.forEach(([x,y,z,w,yaw],i)=>{const p=this.g[i].attributes.position,nx=-Math.sin(yaw),nz=Math.cos(yaw);for(let q=0;q<3;q++)p.setXYZ(this.k*3+q,x+nx*w*(q-1),y,z+nz*w*(q-1));p.needsUpdate=true;this.g[i].setDrawRange(0,Math.max(0,this.k)*12)});this.k++}
}
