// ボーダー：3Dモデルズの4人。姿勢は 手足の位置から計算して、それぞれの骨の長さに 合わせる
import {T,U,Geo,M} from './gfx.js?v=20261231h';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clamp,lerp,smooth} from './course.js?v=20261231h';
const V=(x,y,z)=>new T.Vector3(x,y,z);
// 人は sorafjah/threejs（3Dモデルズ）の4人。骨の名前がちがうので、ここで そろえる
const HUM={pel:'Hips',sp:['Spine'],chest:'Chest',neck:'Neck',head:'Head',clav:['LeftShoulder','RightShoulder'],ua:['LeftUpperArm','RightUpperArm'],fa:['LeftLowerArm','RightLowerArm'],hd:['LeftHand','RightHand'],th:['LeftUpperLeg','RightUpperLeg'],sh:['LeftLowerLeg','RightLowerLeg'],ft:['LeftFoot','RightFoot'],toe:['LeftToes','RightToes'],fin:/(Index|Middle|Ring|Little)(Prox|Dist)/};
const lr=(a,s='_')=>[a+s+'l',a+s+'r'],LR=a=>[a+'L',a+'R'];
const TRN={pel:'pelvis',sp:['spine_01','spine_02'],chest:'spine_03',neck:'neck_01',head:'Head',clav:lr('clavicle'),ua:lr('upperarm'),fa:lr('lowerarm'),hd:lr('hand'),th:lr('thigh'),sh:lr('calf'),ft:lr('foot'),toe:lr('ball'),fin:/^(index|middle|ring|pinky)_0[123]/,sway:/^hair_/};
const OJI={pel:'hips',sp:['spine'],chest:'chest',neck:'neck',head:'head',clav:LR('clav'),ua:LR('arm'),fa:LR('fore'),hd:LR('hand'),th:LR('leg'),sh:LR('shin'),ft:LR('foot'),toe:LR('toe'),fin:/^none$/,coat:['coatFL','coatFR','coatBL','coatBR']};
export const CHARS={
  jersey:{name:'青ジャージ',label:'<ruby>青<rt>あお</rt></ruby>ジャージ',map:HUM,cap:[-.01,.13],eye:[.15,.10],bda:'#f4f6fa',bdb:'#1c56c8',bdc:'#10203a',w:'#e9eef6',end:'endFist'},
  parka:{name:'パーカー',map:HUM,cap:[-.01,.13],eye:[.15,.10],bda:'#f7efe2',bdb:'#e58a7b',bdc:'#46658f',w:'#f6f1e6',end:'endWave'},
  trainer:{name:'トレーナー',map:TRN,cap:[-.01,.13],eye:[.15,.10],bda:'#e9fbff',bdb:'#27b5dc',bdc:'#2c2f63',w:'#ffffff',end:'endHip'},
  ojisan:{name:'黒スーツ',label:'<ruby>黒<rt>くろ</rt></ruby>スーツ',map:OJI,cap:[-.01,.13],eye:[.15,.10],bda:'#1b1d22',bdb:'#c9a24a',bdc:'#7c1420',w:'#d9d4c6',end:'endCool',env:1.5,k:1.35}};
const TH=.43,SH=.41,UA=.285,FA=.255;
// ---- 姿勢（板の まん中が原点、からだの前=+x=つま先側、板の先=-z）
// h:腰 / hp,cp:[前かがみ, 板の先へ かたむく, ひねり] / n:[顔の向き, うつむき] / b:[板の先が上がる, つま先側が上がる, x, y] / l,r:手（肩から、胸の向きで）
const G0={b:[0,0,0,0]};
export const POSE={
  gate:{h:[-.01,.92,.02],hp:[.06,0,.1],cp:[.16,0,.15],n:[.2,.02],l:[.10,-.50,-.12],r:[.10,-.50,.12]},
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
  brake:{h:[-.10,.76,.02],hp:[.30,0,.05],cp:[.26,0,.15],n:[.30,.0],l:[.20,-.22,-.40],r:[.20,-.22,.40]},
  // ゴールのあと：ひざを のばして まっすぐ立つ（しゃがんで見えないように）
  endFist:{h:[.0,.93,.02],hp:[.02,0,.05],cp:[-.02,.03,.08],n:[.08,-.04],l:[.10,-.46,-.14],r:[.06,.50,.12]},
  endWave:{h:[.0,.93,.0],hp:[.02,0,.0],cp:[-.02,-.04,.0],n:[.0,-.02],l:[.06,.44,-.26],r:[.06,.44,.26]},
  endHip:{h:[.0,.93,.03],hp:[.02,.04,.05],cp:[-.03,-.04,.10],n:[.06,-.02],l:[.03,-.34,-.10],r:[.08,.46,.20]},
  endCool:{h:[.0,.93,.0],hp:[.02,0,.05],cp:[.0,.0,.12],n:[.04,.04],l:[.04,-.49,-.10],r:[.19,-.11,-.19]},
  end0:{h:[.0,.93,.0],hp:[.03,0,.05],cp:[.05,.0,.06],n:[.05,.05],l:[.06,-.49,-.12],r:[.06,-.49,.12]},
  ball:{h:[-.10,.34,.0],hp:[1.0,0,0],cp:[1.5,0,0],n:[.1,.5],l:[.34,-.28,-.05],r:[.34,-.28,.05]}
};
const flat=p=>[...p.h,...p.hp,...p.cp,...p.n,...(p.b||G0.b),...p.l,...p.r];
const FP=Object.fromEntries(Object.entries(POSE).map(([k,v])=>[k,flat(v)]));
// グラブ：手が つかむ所（板の上の x,z） [左手?, x, z]
const GP=[[1,.135,.02],[0,-.135,-.13],[1,.0,.725]];
const _c=V(0,0,0);
function basis(o,d,xh,out){const y=d.clone().negate(),z=_c.crossVectors(xh,y).normalize().clone(),x=V(0,0,0).crossVectors(y,z);return out.makeBasis(x,y,z).setPosition(o)}
function ik(A,B,l1,l2,pole){const d=B.clone().sub(A);let L=d.length();const mx=(l1+l2)*.9985;if(L>mx){d.multiplyScalar(mx/L);L=mx;B=A.clone().add(d)}L=Math.max(L,Math.abs(l1-l2)+.02);
  d.normalize();const c=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),s=Math.sqrt(1-c*c),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  return{mid:A.clone().addScaledVector(d,l1*c).addScaledVector(p,l1*s),end:B,p}}
const X1=V(1,0,0),QY=new T.Matrix4().makeRotationY(Math.PI/2),I3=new T.Matrix4();
const cache={};let LD=null;
// 1人ぶんを読みこんで、骨の長さと 立ち姿勢を 測っておく
export function loadChar(id){return cache[id]||(cache[id]=(async()=>{LD=LD||new GLTFLoader();const f=await LD.loadAsync(new URL(`../../model/${id}.glb?v=20261231h`,import.meta.url).href);return prep(CHARS[id],f.scene)})().catch(e=>{delete cache[id];throw e}))}
function prep(c,sc){const N=c.map,g=new T.Group(),by={},bind={},P={};g.add(sc);sc.rotation.y=Math.PI/2;g.updateMatrixWorld(true);
  sc.traverse(o=>{if(o.isBone)by[o.name]=o});for(const n in by){bind[n]=by[n].matrixWorld.clone();P[n]=V(0,0,0).setFromMatrixPosition(bind[n])}
  const used=[N.pel,...N.sp,N.chest,N.neck,N.head,...N.clav,...N.ua,...N.fa,...N.hd,...N.th,...N.sh,...N.ft,...(N.coat||[])];for(const n of used)if(!by[n])throw new Error('bone '+n);
  const d={c,g,by,bind,P,curl:[],sway:[],curlK:-1},len=(a,b)=>P[a].distanceTo(P[b]);
  d.TH=[0,1].map(i=>len(N.th[i],N.sh[i]));d.SH=[0,1].map(i=>len(N.sh[i],N.ft[i]));d.UA=[0,1].map(i=>len(N.ua[i],N.fa[i]));d.FA=[0,1].map(i=>len(N.fa[i],N.hd[i]));
  d.hip=P[N.th[0]].clone().add(P[N.th[1]]).multiplyScalar(.5);d.sL=(d.TH[0]+d.SH[0])/(TH+SH);d.sA=(d.UA[0]+d.FA[0])/(UA+FA);
  const inv=(a,b)=>basis(V(0,0,0),P[b].clone().sub(P[a]).normalize(),X1,new T.Matrix4()).invert();
  d.iTh=[0,1].map(i=>inv(N.th[i],N.sh[i]));d.iSh=[0,1].map(i=>inv(N.sh[i],N.ft[i]));d.iUa=[0,1].map(i=>inv(N.ua[i],N.fa[i]));d.iFa=[0,1].map(i=>inv(N.fa[i],N.hd[i]));
  d.toe=[0,1].map(i=>{const v=P[N.toe[i]].clone().sub(P[N.ft[i]]);return Math.atan2(-v.z,v.x)});
  // 頂点から：足の まん中、自分視点で けす所（首から上）
  const cut=new Set([N.neck,N.head]),toes=new Set([...N.ft,...N.toe]),fb=[0,1].map(()=>new T.Box3),v=V(0,0,0),hb=new T.Box3;
  const up=(b,s)=>{for(let o=b;o&&o.isBone;o=o.parent)if(s.has(o.name))return o.name;return null};const hs=new Set([N.head]);
  sc.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const line=/Outline/.test(o.name)||/Outline/.test(o.parent.name),m=o.material;o.castShadow=!line&&!m.transparent;o.receiveShadow=!line;
    if(o.isSkinnedMesh){const G=o.geometry,si=G.attributes.skinIndex,sw=G.attributes.skinWeight,n=si.count,K=new Uint8Array(n),B=o.skeleton.bones,kp=B.map(b=>up(b,cut)),tp=B.map(b=>up(b,toes)),hd=B.map(b=>!!up(b,hs));
      for(let i=0;i<n;i++){let b=0,w=-1;for(let k=0;k<4;k++){const x=sw.getComponent(i,k);if(x>w){w=x;b=si.getComponent(i,k)}}K[i]=kp[b]?0:1;const f=N.ft.concat(N.toe).indexOf(tp[b]);if(f>=0||hd[b]){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);if(f>=0)fb[f%2].expandByPoint(v);else hb.expandByPoint(v)}}
      G.setAttribute('aKeep',new T.BufferAttribute(K,1))}
    if(!m.userData.on){m.userData.on=1;m.envMapIntensity=c.env||.6;m.color.multiplyScalar(c.k||1.08);if(m.metalness>.4)m.metalness=.4;if(m.map)m.map.anisotropy=4;
      m.onBeforeCompile=s=>{s.uniforms.uPov=U.pov;s.vertexShader='attribute float aKeep;varying float vKeep;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKeep=aKeep;');s.fragmentShader='varying float vKeep;uniform float uPov;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(uPov>.5&&vKeep<.5)discard;').replace('#include <opaque_fragment>','{float rm=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);outgoingLight+=(diffuseColor.rgb+.03)*vec3(.5,.62,.8)*rm*.4;}\n#include <opaque_fragment>')}}});
  d.foot=[0,1].map(i=>{const b=fb[i],a=P[N.ft[i]];return{h:a.y-b.min.y,mid:(b.min.x+b.max.x)/2-a.x,len:b.max.x-b.min.x}});d.headBox=[hb.min.clone().sub(P[N.head]),hb.max.clone().sub(P[N.head])];
  // 指と ゆれる骨：もとの向き＋まげる軸
  const q=new T.Quaternion;for(const n in by){const F=N.fin.test(n),S=N.sway&&N.sway.test(n);if(!F&&!S)continue;const b=by[n];q.setFromRotationMatrix(I3.extractRotation(bind[n])).invert();const left=/Left|_l$/.test(n);(F?d.curl:d.sway).push({b,q:b.quaternion.clone(),ax:(F?V(left?-1:1,0,0):V(0,0,1)).applyQuaternion(q)})}
  // うごかす骨は 根もとに ならべなおす（位置と向きは solve で直接入れる）
  for(const n of used){const b=by[n];g.add(b);b.matrixAutoUpdate=false;b.matrix.copy(bind[n])}
  return d}
export const STANCE=.27;
export class Rider{
  constructor(){this.g=new T.Group();this.root=new T.Group();this.root.rotation.y=-Math.PI/2;this.g.add(this.root);this.head=new T.Group();this.root.add(this.head);
    this.cur=FP.gate.slice();this.gw=[0,0,0];this.fl=0;this.t=0;this.head.matrixAutoUpdate=false;this.d=null;this.boards={};this.eye=V(.1,1.6,0)}
  use(id,d){if(this.d)this.root.remove(this.d.g);if(this.board)this.root.remove(this.board);this.id=id;this.d=d;this.root.add(d.g);this.board=this.boards[id]||(this.boards[id]=this.mkBoard(d.c));this.board.matrixAutoUpdate=false;this.root.add(this.board);this.capAt=d.c.cap}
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
  solve(o={}){const d=this.d;if(!d)return;const c=this.cur,N=d.c.map,P=d.P,m=new T.Matrix4,rot=(p,r,t)=>new T.Matrix4().makeRotationY(t).multiply(new T.Matrix4().makeRotationZ(-p)).multiply(new T.Matrix4().makeRotationX(-r)),at=(M,x,y,z)=>V(x,y,z).applyMatrix4(M);
    // R は「もとの立ち姿勢から どれだけ回したか」。pos は 骨の根もとの場所
    // 自分視点では 腕を少し下げて、つけねの切れ目が見えないようにする
    const pos={},put=(n,R,p)=>{pos[n]=p;const a=P[n];d.by[n].matrix.makeTranslation(-a.x,-a.y,-a.z).premultiply(R).premultiply(m.makeTranslation(p.x,p.y,p.z)).multiply(d.bind[n])},fk=(n,from,R)=>P[n].clone().sub(P[from]).applyMatrix4(R).add(pos[from]);
    const Qa=new T.Quaternion,Qb=new T.Quaternion,mid=(A,B,t)=>new T.Matrix4().makeRotationFromQuaternion(Qa.setFromRotationMatrix(A).slerp(Qb.setFromRotationMatrix(B),t));
    const Rp=rot(c[3],c[4],c[5]),Rc=rot(c[6]+(o.dc||0),c[7],c[8]);
    const bm=new T.Matrix4().makeTranslation(c[13],c[14],0).multiply(new T.Matrix4().makeRotationX(c[11]+(o.bp||0))).multiply(new T.Matrix4().makeRotationZ(c[12]+(o.br||0)));this.board.matrix.copy(bm);const bR=new T.Matrix4().extractRotation(bm);
    const feet=[0,1].map(i=>{const s=i?1:-1,F=d.foot[i],ry=-s*.22,q=new T.Matrix4().multiplyMatrices(bm,new T.Matrix4().makeTranslation(0,.040,s*STANCE)).multiply(new T.Matrix4().makeRotationY(ry));return{R:new T.Matrix4().multiplyMatrices(bR,new T.Matrix4().makeRotationY(ry-d.toe[i])),a:at(q,-F.mid,F.h,0),d:V(1,.2,s*.22).transformDirection(bm)}});
    const ay=.04+(d.foot[0].h+d.foot[1].h)/2,H=V(c[0]*d.sL,ay+(c[1]-.125)*d.sL+(o.dy||0),c[2]*d.sL),off=N.th.map(n=>P[n].clone().sub(d.hip).applyMatrix4(Rp)),hj=i=>off[i].clone().add(H);
    for(let it=0;it<5;it++)for(let i=0;i<2;i++){const e=feet[i].a.clone().sub(hj(i)),L=e.length(),mx=(d.TH[i]+d.SH[i])*.996;if(L>mx)H.addScaledVector(e,(L-mx)/L*.7)}
    put(N.pel,Rp,P[N.pel].clone().sub(d.hip).applyMatrix4(Rp).add(H));let pr=N.pel,pR=Rp;N.sp.forEach((n,i)=>{const R=mid(Rp,Rc,(i+1)/(N.sp.length+1));put(n,R,fk(n,pr,pR));pr=n;pR=R});put(N.chest,Rc,fk(N.chest,pr,pR));
    const Rh=new T.Matrix4().makeRotationY(c[9]+(o.look||0)).multiply(new T.Matrix4().makeRotationZ(-c[10]-(o.nod||0))),Rn=mid(Rc,Rh,.45);put(N.neck,Rn,fk(N.neck,N.chest,Rc));put(N.head,Rh,fk(N.head,N.neck,Rn));
    this.head.matrix.copy(Rh).setPosition(pos[N.head]);this.eye.set(d.c.eye[0],d.c.eye[1],0).applyMatrix4(this.head.matrix);
    const Rth=[];for(let i=0;i<2;i++){const s=i?1:-1,j=hj(i),f=feet[i],pl=f.d.clone().add(V(.75,.45,-s*.10)),r=ik(j,f.a,d.TH[i],d.SH[i],pl);
      const A=basis(V(0,0,0),r.mid.clone().sub(j).normalize(),r.p,new T.Matrix4()).multiply(d.iTh[i]),B=basis(V(0,0,0),r.end.clone().sub(r.mid).normalize(),r.p,new T.Matrix4()).multiply(d.iSh[i]);Rth.push(A);
      put(N.th[i],A,j);put(N.sh[i],B,r.mid);put(N.ft[i],f.R,r.end);
      const q=15+i*3,h0=V(c[q]+(U.pov.value>.5?.16:0),U.pov.value>.5?Math.min(c[q+1]-.12,-.20):c[q+1],c[q+2]).multiplyScalar(d.sA),el=clamp(h0.y/(.5*d.sA)),Rl=new T.Matrix4().multiplyMatrices(Rc,new T.Matrix4().makeRotationX(-s*el*.32));
      put(N.clav[i],Rl,fk(N.clav[i],N.chest,Rc));const S=fk(N.ua[i],N.clav[i],Rl),h=at(Rc,h0.x,h0.y,h0.z).add(S);if(o.arm)h.y+=o.arm*s*.10;let gr=0;
      GP.forEach((g,k)=>{if(g[0]===i&&this.gw[k]>.001){const e=smooth(0,1,this.gw[k]);gr=e;h.lerp(at(bm,g[1],.075,g[2]),e)}});
      const a=ik(S,h,d.UA[i],d.FA[i],at(Rc,-.75,-.25,s*.8)),bx=a.p.clone().negate(),RA=basis(V(0,0,0),a.mid.clone().sub(S).normalize(),bx,new T.Matrix4()).multiply(d.iUa[i]),RB=basis(V(0,0,0),a.end.clone().sub(a.mid).normalize(),bx,new T.Matrix4()).multiply(d.iFa[i]);
      put(N.ua[i],RA,S);put(N.fa[i],RB,a.mid);put(N.hd[i],RB,a.end)}
    // 上着の すそは ももに合わせて ひらく。髪と すそは 風で ゆれる
    const w=this.fl,t=U.time.value;if(N.coat)N.coat.forEach((n,i)=>{const R=mid(Rp,Rth[i%2],i<2?.62:.30);R.multiply(m.makeRotationZ((i<2?1:-1)*w*(.10+.10*Math.sin(t*(17+i*2)+i*2))).clone());put(n,R,fk(n,N.pel,Rp))});
    d.sway.forEach((s,i)=>s.b.quaternion.copy(s.q).multiply(Qa.setFromAxisAngle(s.ax,Math.sin(t*(7+w*9)-i*.9)*(.03+w*.13))));
    if(d.curlK<0){d.curlK=1;for(const f of d.curl)f.b.quaternion.copy(f.q).multiply(Qa.setFromAxisAngle(f.ax,.38))}}
}
