import {T,U} from './gfx.js?v=20261231a';
import {CFG,VERSION} from './cfg.js?v=20261231a';
import {build,clamp,lerp,smooth} from './course.js?v=20261231a';
import {Sim,GRABS} from './sim.js?v=20261231a';
import {makeStage,ground,solid} from './stage.js?v=20261231a';
import {Rider,CHARS,loadChar} from './rider.js?v=20261231a';
import {Snow,Flakes,Trail} from './fx.js?v=20261231a';
import {Sound} from './audio.js?v=20261231a';
const $=q=>document.querySelector(q),QS=new URLSearchParams(location.search),small=Math.min(screen.width,screen.height)<600;
const Q=QS.has('q')?+QS.get('q'):(matchMedia('(pointer:fine)').matches?2:1);
const R=new T.WebGLRenderer({canvas:$('#cv'),antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.80;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
let pr=Math.min(devicePixelRatio||1,Q>1?2:small?2:1.6);
const cam=new T.PerspectiveCamera(60,1,.08,9000),course=build('line3');
await(document.fonts?Promise.race([document.fonts.load('bold 40px "BIZ UDPGothic"'),new Promise(r=>setTimeout(r,1200))]):0);
const st=makeStage(R,course,Q),S=st.S,man=new Rider();S.add(man.g);
const IDS=Object.keys(CHARS);let who=IDS.includes(QS.get('c'))?QS.get('c'):'jersey',wait='';
try{man.use(who,await loadChar(who))}catch(e){console.error(e);$('#load').innerHTML='うまく 読みこめませんでした。<br>もう一度 開いてください';throw e}
const snow=new Snow(S,Q>1?1500:1000),flakes=new Flakes(S,Q>1?460:300),trails=[0,1,2,3].map(()=>new Trail(S,460)),snd=new Sound(),sim=new Sim(course);
// 雪玉
const ball=new T.Mesh(new T.SphereGeometry(1,40,26),new T.MeshStandardMaterial({color:'#f2f6fc',roughness:.95}));{const p=ball.geometry.attributes.position,v=new T.Vector3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+.06*Math.sin(v.x*5+1)*Math.sin(v.y*6)*Math.sin(v.z*5+2)+.03*Math.sin(v.x*13)*Math.sin(v.z*12+v.y*9);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}ball.geometry.computeVertexNormals()}
ball.castShadow=true;ball.visible=false;S.add(ball);
const cap=new T.Mesh(new T.SphereGeometry(.13,18,10,0,6.3,0,1.35),new T.MeshStandardMaterial({color:'#f6f9ff',roughness:.95}));cap.visible=false;man.head.add(cap);
// 真下の かげ（高さの目安）
const blob=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{a:{value:0}},vertexShader:'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float a;void main(){float r=length(v);gl_FragColor=vec4(.05,.16,.36,a*smoothstep(1.,.35,r));}'}));blob.renderOrder=3;S.add(blob);
const VIEWS=['うしろ','前から','よこ','自分'];let view=0,shown=false,paused=true,best=0,runs=0,scale=1,slowT=0,slowS=1,frames=0,T0=0,seenTricks=new Set;
const V=(x,y,z)=>new T.Vector3(x,y,z),pos=V(0,0,0),cp=V(0,0,0),ct=V(0,0,0),pv=V(0,0,0),UP=V(0,1,0);let camCut=true,fov=60,cutId='',dip=0,dipV=0,shake=0;
const vib=n=>{if(navigator.vibrate)try{navigator.vibrate(n)}catch(e){}};
// ---------- 入力：左がスティック、右がボタン
const ptr=new Map,stick=$('#stick'),knob=$('#knob');let sk=null;
const live=()=>!paused&&!shown;
function setStick(x,y){knob.style.transform=`translate(${x*34}px,${-y*34}px)`}
function mainDown(){snd.init();if(!live())return;sim.press()}
const hitG=(x,y)=>{for(let i=0;i<3;i++){const r=$('#g'+i).getBoundingClientRect(),m=6;if(Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)<r.width/2+m)return i}return-1};
const hitM=(x,y)=>{const r=$('#main').getBoundingClientRect();return Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)<r.width/2+8};
addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#tools,#help,#res'))return;snd.init();if(!live())return;const x=e.clientX,y=e.clientY;
  if(x<innerWidth*.5){if(sk)return;const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,near=Math.hypot(x-cx,y-cy)<r.width*.62;
    sk={id:e.pointerId,x:near?cx:x,y:near?cy:y,r:r.width*.34};if(!near){stick.style.transform=`translate(${x-cx}px,${y-cy}px)`}stick.classList.add('on');ptr.set(e.pointerId,'s');moveStick(x,y);return}
  const g=sim.phase==='air'&&!sim.hop?hitG(x,y):-1;if(g>=0){ptr.set(e.pointerId,'g');sim.grabOn(g);return}
  // ボタンの外でも 右がわなら ジャンプ（空中では ボタンの上だけ）
  if(sim.phase!=='air'||hitM(x,y)){ptr.set(e.pointerId,'m');mainDown()}else ptr.set(e.pointerId,'g')});
function moveStick(x,y){let a=(x-sk.x)/sk.r,b=-(y-sk.y)/sk.r;const m=Math.hypot(a,b);if(m>1){a/=m;b/=m}sk.v=[a,b];setStick(a,b)}
addEventListener('pointermove',e=>{const k=ptr.get(e.pointerId);if(!k)return;if(k==='s')moveStick(e.clientX,e.clientY);
  else if(sim.phase==='air'&&!sim.hop&&live()){const x=e.clientX,y=e.clientY,g=hitG(x,y); // 指をすべらせて 持ちかえ・着地も できる
    if(k==='g'){if(g>=0&&g!==sim.grab)sim.grabOn(g);else if(g<0&&hitM(x,y)&&sim.ttc<CFG.land.open){ptr.set(e.pointerId,'m');sim.grabOff();sim.press()}}
    else if(k==='m'&&g>=0&&sim.prep===null){sim.hold=false;ptr.set(e.pointerId,'g');sim.grabOn(g)}}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{const k=ptr.get(e.pointerId);ptr.delete(e.pointerId);if(k==='s'){sk=null;setStick(0,0);stick.classList.remove('on');stick.style.transform=''}else if(k==='g')sim.grabOff();else if(k==='m')sim.release()});
const K={},GK={z:0,x:1,c:2,Z:0,X:1,C:2};
addEventListener('keydown',e=>{const k=e.key;if([' ','Enter'].includes(k)||k.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;K[k]=1;snd.init();
  if(k===' '||k==='Enter'){if(paused)start();else if(shown){if(performance.now()-shownAt>500)again()}else sim.press();return}
  if(k in GK&&live())sim.grabOn(GK[k]);if(k==='v'||k==='V')nextView();if((k==='r'||k==='R')&&!paused)again();if(k==='m')$('#bS').click();if(k>='1'&&k<='4'&&(paused||shown))pick(IDS[k-1])});
addEventListener('keyup',e=>{K[e.key]=0;if(e.key===' '||e.key==='Enter')sim.release();if(e.key in GK&&sim.grab===GK[e.key])sim.grabOff()});
let kx=0,ky=0;
function inputs(dt){if(api.auto)return;if(sk){sim.steer(sk.v[0],sk.v[1]);return}
  const x=(K.ArrowRight||K.d?1:0)-(K.ArrowLeft||K.a?1:0),y=(K.ArrowUp||K.w?1:0)-(K.ArrowDown||K.s?1:0),k=Math.min(1,dt*16);kx=x?kx+(x-kx)*k:0;ky=y?ky+(y-ky)*k:0;sim.steer(kx,ky);if(!ptr.size)setStick(kx*.8,ky*.8)}
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest('.scroll'))e.preventDefault()},{passive:false});
let lt=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lt<300&&!(e.target.closest&&e.target.closest('#tools button,#help button,#res button')))e.preventDefault();lt=n},{passive:false});document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden)snd.hush(true);else if(!paused){snd.c&&snd.c.resume();snd.hush(false);last=0}});
// ---------- 画面
function nextView(){view=(view+1)%4;camCut=true;$('#vn').textContent=VIEWS[view];snd.play('tap');if(live()){const t=$('#vt');t.textContent='視点：'+VIEWS[view];t.className='';void t.offsetWidth;t.className='on'}}
$('#bV').onclick=e=>{nextView();e.currentTarget.blur()};$('#bQ').onclick=e=>{e.currentTarget.blur();paused=true;snd.hush(true);$('#help').classList.add('on')};
$('#bS').onclick=e=>{snd.init();snd.set(!snd.on);const b=$('#bS');b.classList.toggle('off',!snd.on);b.blur()};
$('#bR').onclick=e=>{e.currentTarget.blur();again()};
// キャラえらび（はじめの画面と 結果の画面。読みこみずみなら すぐ替わる）
function pick(id){snd.play('tap');wait=id;mark();loadChar(id).then(d=>{if(wait!==id)return;who=id;wait='';if(man.id!==id){man.use(id,d);man.solve({});man.g.updateMatrixWorld(true)}mark()}).catch(()=>{if(wait===id)wait='';mark()})}
function mark(){for(const b of document.querySelectorAll('.who button')){const on=b.dataset.c===(wait||who);b.classList.toggle('on',on);b.classList.toggle('wait',b.dataset.c===wait&&!!wait);b.setAttribute('aria-pressed',on)}}
for(const e of document.querySelectorAll('.who')){e.innerHTML=IDS.map(i=>`<button data-c="${i}" aria-label="${CHARS[i].name}"><img src="img/${i}.webp?v=20261231a" alt="" draggable="false"><span>${CHARS[i].label||CHARS[i].name}</span></button>`).join('');e.addEventListener('click',v=>{const b=v.target.closest('button');if(b){snd.init();pick(b.dataset.c);b.blur()}})}
mark();
function start(){snd.init();snd.hush(false);snd.play('tap');$('#help').classList.remove('on');paused=false;last=0;document.body.classList.add('play');document.activeElement&&document.activeElement.blur()}
$('#go').onclick=start;$('#again').onclick=()=>again();let shownAt=0;
function again(){Lt.length=0;snd.play('tap');shown=false;document.body.classList.remove('shown');$('#res').classList.remove('on');sim.reset();man.root.visible=true;man.pose('gate',1);man.gw=[0,0,0];ball.visible=false;cap.visible=false;snow.clear();trails.forEach(t=>t.clear());tr=0;lastTr=null;camCut=true;cutId='';said='';popT=0;$('#pop').className='';U.cheer.value=0;cheerT=0;slowT=0;scale=1;dip=dipV=shake=0;gate0=T0;shownPts=0;fallYaw=0;bYaw=0;endA=.05;drawDots()}
let said='',gate0=0;function say(t,cls=''){if(said===t+cls)return;said=t+cls;const e=$('#say');e.innerHTML=t;e.className=cls+(t?' on':'')}
const rb=(a,b)=>`<ruby>${a}<rt>${b}</rt></ruby>`;
let popT=0;function pop(a,b,c,cls=''){$('#pn').textContent=a;$('#pn').style.fontSize=a.length>11?'clamp(24px,8.6vh,52px)':'';$('#ps').textContent=b;$('#pp').textContent=c;const e=$('#pop');e.className='';void e.offsetWidth;e.className='on '+cls;popT=2.1}
function drawDots(){[...$('#dots').children].forEach((d,i)=>{const r=sim.log[i];d.className=r?(r.fell?'ng':'ok'):i===sim.ji?'now':''})}
let shownPts=0;
function tipFor(r){const L=r.log,fell=L.find(x=>x.fell);if(fell)return fell.why==='flip'?'宙がえりは、早めにスティックを離すと足から降りられます。':'黄色く光ったら着地ボタン。向きが自動でそろいます。';
  if(!L.some(x=>x.grabs&&x.grabs.length))return'空中で、右の小さなボタンを押しつづけてみましょう。';if(!L.some(x=>x.deg||x.flips))return'空中で、スティックを横にたおすと回ります。';
  if(!L.some(x=>x.flips))return'スティックを下にたおすとバックフリップ。';if(L.some(x=>x.q<.7))return'着地ボタンも押すと、点が1.2倍から1.4倍に。';if(!L.some(x=>x.flips&&x.deg))return'スティックをななめにたおすと、コークになります。';
  if(!L.some(x=>x.grabs.length>1))return'指をすべらせて持ちかえると、グラブが2つつながります。';return'いい一本。スイッチ（逆向き）で踏み切ると、おまけの点がつきます。'}
function result(r){shown=true;shownAt=performance.now();runs++;const nb=r.total>best,old=best;if(nb)best=r.total;let nw=0;for(const x of r.log)if(!x.fell&&!seenTricks.has(x.name)){seenTricks.add(x.name);nw++}
  $('#sum').innerHTML=`${r.total.toLocaleString()}<small>点</small>`;$('#tag').textContent=nb&&old?'自己ベスト！':r.log.every(x=>!x.fell&&x.q>=1&&!x.rough)?'ぜんぶ きれいな着地！':nw>1&&old?`はじめて決めた技 ${nw}つ`:'';
  $('#rows').innerHTML=r.log.map(x=>`<div class="row"><b>${x.name}</b>${x.fell?'':`<i>${x.airT.toFixed(1)}秒</i>`}<em>${x.fell?'—':x.pts.toLocaleString()}</em></div>`).join('');
  $('#best').textContent=`今日のベスト ${best.toLocaleString()}点　決めた技 ${seenTricks.size}種類`;$('#tip').textContent=tipFor(r);
  document.body.classList.add('shown');setTimeout(()=>{if(shown){$('#res').classList.add('on');if(nb&&old)snd.play('best')}},250)}
// ---------- できごと
const Lt=[],after=(t,f)=>Lt.push([t,f]);let cheerT=0,tr=0,lastTr=null;
function onEv(n,d){
  if(n==='go')snd.play('go');
  if(n==='pop'){snd.play('prep')}
  if(n==='jump'){snd.play('lip',d);slowT=CFG.slowmo.time*(.5+.8*d);slowS=CFG.slowmo.scale;burst(26,d);vib(18);lastTr=null}
  if(n==='ollie'){snd.play('ollie');for(let i=0;i<14;i++)snow.add(pos.x+rnd(.6),pos.y+.05,pos.z+rnd(.2),sim.v*.6,1+Math.random()*1.5,rnd(1),.08+Math.random()*.15,.5+Math.random()*.4,.5);lastTr=null}
  if(n==='hopland'){snd.play('hopland');plume(.25)}
  if(n==='tick'){snd.play('tick',d);const e=$('#ln');e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}
  if(n==='grab'){snd.play('grab',d);vib(10)}
  if(n==='prep')snd.play('prep');
  if(n==='land'){const k=clamp(d.pts/3500);snd.play('land',{cl:5+d.j*2,q:d.q});if(!d.rough&&d.q>=.7)after(.05,()=>snd.play('chord',d.q));cheerT=1.2+k*2.4;after(.22,()=>snd.play('cheer',.25+.6*k));
    plume(d.rough?.8:d.q>=1?1.25+d.j*.12:.85);dipV=-(d.q>=1?3.2:2.4);shake=d.rough?.5:d.q>=1?.35:.2;if(d.q>=1&&!d.rough){slowT=.10;slowS=.22}vib(d.q>=1?[25,30,45]:28);tr=Math.min(3,d.j+1);lastTr=null;
    pop(d.name,[d.rough?'ぎりぎり！':d.q>=1?'ぴったり着地':d.q>=.7?'きれいな着地':'',d.sub].filter(Boolean).join('　'),'+'+d.pts.toLocaleString());drawDots()}
  if(n==='fall'){snd.play('puff');after(.1,()=>snd.play('aww'));plume(1.2);shake=.3;fallYaw=0;tr=Math.min(3,d.j+1);lastTr=null;pop('ころりん','だいじょうぶ、すぐ起きます','','ng');drawDots()}
  if(n==='up'){snd.play('pop');cheerT=Math.max(cheerT,1);after(.3,()=>snd.play('cheer',.2));for(let i=0;i<60;i++){const a=Math.random()*6.28,s=1+Math.random()*3.5;snow.add(pos.x,pos.y+.6,pos.z,sim.v*.8+Math.cos(a)*s,1+Math.random()*3,Math.sin(a)*s,.25+Math.random()*.3,.8+Math.random()*.7,.6)}man.pose('absorbS',1)}
  if(n==='stop'){snd.play('stop');cheerT=Math.max(cheerT,3);snd.play('cheer',clamp(sim.log.reduce((s,r)=>s+r.pts,0)/9000)*.8+.15)}
  if(n==='done')result(d)}
const rnd=(a=1)=>(Math.random()*2-1)*a;
function burst(n,q){const j=sim.jump;for(let i=0;i<n*(1+q);i++){const f=Math.random();snow.add(j.lip-f*2.4,j.y-f*.9+.05,sim.z+rnd(.35),sim.v0*(.35+.35*Math.random()),sim.vy0*.35+Math.random()*2.6,rnd(1.6),.10+Math.random()*.2,.6+Math.random()*.8,.55)}
  for(let i=0;i<50;i++)snow.add(j.lip-Math.random()*1.5,j.y,sim.z+rnd(.3),sim.v0*(.4+.5*Math.random()),sim.vy0*.2+Math.random()*3.4,rnd(2),.012+Math.random()*.016,.5+Math.random()*.5,.9,1)}
function plume(k){const th=sim.th,c=Math.cos(th),s=Math.sin(th),v=sim.v;for(let i=0;i<150*k;i++){const f=v*(.35+.6*Math.random()),u=.5+Math.random()**1.4*7.5*k,z=rnd(1);snow.add(sim.x-.4+rnd(.8),sim.y+.1+Math.random()*.2,sim.z+z*.4,c*f-s*u*(1-.5*Math.abs(z)),s*f+c*u*(1-.35*Math.abs(z)),z*(4+4*Math.random()),.16+Math.random()*.36,.8+Math.random()*1.1,.18+.30*Math.abs(z))}
  for(let i=0;i<110*k;i++){const f=v*(.4+.6*Math.random()),u=1+Math.random()*5*k;snow.add(sim.x+rnd(.6),sim.y+.1,sim.z+rnd(.4),c*f-s*u,s*f+c*u,rnd(3.8),.012+Math.random()*.02,.6+Math.random()*.7,.95,1)}}
let em=0;
function sprays(dt){const p=sim.phase,v=sim.v;if(p==='ride'&&v>2){const b=sim.brake,e=Math.min(1,Math.abs(sim.lean)*1.7),side=-Math.sign(sim.lean),th=sim.th,c=Math.cos(th),s=Math.sin(th);em+=dt*v*(1.6+e*6+b*15);while(em>1){em--;const z=rnd(1);
      if(Math.random()<b){const g=Math.random()<.4;snow.add(sim.x+.3+rnd(.3),sim.y+.08,sim.z+z*.9,c*v*(.7+.5*Math.random()),1+Math.random()*(1.6+v*.24),z*2,g?.014+Math.random()*.02:.16+Math.random()*.3,.6+Math.random()*.9,g?.95:.55,g?1:0)}
      else{const g=Math.random()<.35*e;snow.add(sim.x-.5+rnd(.4),sim.y+.05,sim.z+z*.18,c*v*.6,s*v*.6+.5+Math.random()*(1.4+e*2.4),z*.8+side*e*(2+Math.random()*4),g?.014+Math.random()*.02:.09+Math.random()*(.12+.2*e),.5+Math.random()*.7,(g?.95:.24+.3*e)*clamp(v/10),g?1:0)}}}
  else if(p==='fall'&&v>1){em+=dt*v*3;while(em>1){em--;snow.add(pos.x+rnd(.5),pos.y+.1,pos.z+rnd(.6),v*.5,sim.th*v*.4+1+Math.random()*2.4,rnd(2.4),.18+Math.random()*.3,.7+Math.random()*.8,.5)}}}
// ---------- ボーダーの姿勢
const q1=new T.Quaternion,q2=new T.Quaternion,AX=V(1,0,0),AZ=V(0,0,1),Qt=new T.Quaternion,Qa=(ax,a)=>q2.setFromAxisAngle(ax,a),COM=V(0,.78,0),tv=V(0,0,0);let pitch=0,bYaw=0,fallYaw=0,airP=0;
function pose(dt){const p=sim.phase,o={};let t='ride',k=8,lean=0,off=1;pos.set(sim.x,sim.y,sim.z);man.fl=.12+.5*clamp(sim.v/28);
  let yaw=sim.yaw,flip=0,yk=0,gp=sim.th;const n=Math.sin(T0*2.1);
  if(p==='gate'){t='gate';k=6;o.look=Math.sin(T0*.9)*.10;o.dy=Math.sin(T0*2)*.008;o.arm=Math.sin(T0*2)*.05;yk=-1;man.fl=.08}
  else if(p==='ride'){const c=sim.crouch;t=Rider.mix('ride','crouch',c);k=10;lean=sim.lean;const L=sim.landT;yk=sim.pt<1.1&&sim.x<20?-(1-smooth(.1,1,sim.pt)):0;
    if(L<.16){t=sim.landQ>=1?'absorb':'absorbS';k=26}else if(L<.42){t=sim.landQ>=1?'absorb':'absorbS';k=12}
    else if(L<1.7&&!sim.hold){if(sim.landQ<=.2){t='wob';o.arm=Math.sin(T0*13)*1.4*(1-smooth(.4,1.4,L));lean+=Math.sin(T0*9)*.14*(1-smooth(.3,1.4,L))}else if(sim.landQ>=.7){t='joy';k=7;o.arm=Math.sin(T0*9)*.3}else t='ride'}
    if(sim.popped!==null){t='pop';k=14}
    if(sim.brake>0){t='brake';k=8;yk=-smooth(.05,.8,sim.brake);lean=0}
    o.dy=Math.sin(T0*3.1)*.010*(1-c);o.br=-Math.abs(sim.lean)*.12}
  else if(p==='air'&&sim.hop){t=Rider.mix('pop','air',smooth(0,.25,sim.airT));k=14}
  else if(p==='air'){const a=sim.airT,g=sim.grab,s=clamp(sim.wy/200,-1,1),f=clamp(sim.wf/200,-1,1);flip=sim.flip;
    if(sim.prep!==null||sim.ttc<.22){t='prep';k=9}else if(g>=0){t=GRABS[g].id;k=9}
    else{t=Rider.mix('air',s>0?'spinR':'spinL',Math.abs(s));if(Math.abs(f)>.05)t=Rider.mix(t,f>0?'flipB':'flipF',Math.abs(f)*.85);k=a<.22?12:6.5;if(a<.16)t='pop'}
    const fl=smooth(.3,1,a);o.arm=Math.sin(T0*2.6)*.28*fl*(1-Math.abs(s));o.dy=Math.sin(T0*1.9)*.02*fl;
    gp=lerp(sim.jump.th*.8,course.th(sim.x),smooth(.15,1,a/sim.T));if(a/sim.T<.75)gp=lerp(sim.jump.th*.8,-.18,smooth(0,.5,a/sim.T));else gp=lerp(-.18,course.th(sim.jump.lip+sim.jump.d[1]*.9),smooth(.75,.98,a/sim.T));man.fl=.55+.35*clamp(sim.v/28)}
  else if(p==='fall'){t='ball';k=16;gp=-sim.spin}
  else{t=sim.log.some(r=>!r.fell)&&sim.log.reduce((s,r)=>s+r.pts,0)>=900?CHARS[man.id].end:'end0';k=5;yk=-1;o.look=Math.sin(T0*.8)*.06;o.dy=Math.sin(T0*2)*.008;if(t==='endFist'||t==='endWave')o.arm=Math.sin(T0*6)*.3*Math.exp(-Math.max(0,sim.pt-1.5)*.7);man.fl=.08}
  man.pose(t,1-Math.exp(-dt*k));for(let i=0;i<3;i++)man.gw[i]+=((sim.grab===i&&sim.gt>.06?1:0)-man.gw[i])*(1-Math.exp(-dt*(sim.grab===i?11:13)));
  // yk=-1 で カメラのほう（坂の下）を向く
  bYaw+=(yk*(sim.sw?-90:90)-bYaw)*(1-Math.exp(-dt*(p==='gate'?99:9)));
  const rolling=p==='fall';if(rolling)pitch=gp;else{const w=p==='air'?9:p==='ride'?18:10;if(Math.abs(pitch-gp)>3)pitch=gp;pitch+=(gp-pitch)*(1-Math.exp(-dt*w))}
  Qt.setFromAxisAngle(AZ,pitch);q1.copy(Qt);Qt.multiply(Qa(UP,-sim.head));if(lean)Qt.multiply(Qa(AX,lean*.85));if(flip)Qt.multiply(Qa(AZ,flip*Math.PI/180));Qt.multiply(Qa(UP,-(yaw+bYaw)*Math.PI/180));
  man.g.quaternion.copy(Qt);man.g.position.copy(pos);man.solve(o);
  if(p==='air'){const a=tv.copy(COM).applyQuaternion(q1);man.g.position.add(a);man.g.position.sub(a.copy(COM).applyQuaternion(Qt))}
  if(rolling){const r=.35+sim.ball*.6;const c=V(0,.55,0).applyQuaternion(Qt);man.g.position.set(pos.x-c.x,pos.y+r*.9-c.y,pos.z-c.z);ball.visible=true;ball.position.set(pos.x,pos.y+r*.85,pos.z);ball.scale.setScalar(r*smooth(0,.10,sim.ball));ball.rotation.z=-sim.spin}else ball.visible=false;
  cap.position.set(man.capAt[0],man.capAt[1],0);cap.visible=sim.snowy>.05;cap.scale.setScalar(.6+.4*Math.min(1,sim.snowy*2));man.g.updateMatrixWorld(true)}
// ---------- カメラ
function camera(dt){const p=sim.phase,v=sim.v;U.pov.value=0;let k=10,f=58,id=view+'';const P=V(0,0,0),L=V(0,0,0),body=V(pos.x,pos.y+.85,pos.z);
  const ending=p==='stop'||p==='done'||p==='ride'&&sim.brake>.35;let vw=view;if(vw===3&&(p==='gate'||p==='fall'||ending))vw=0;
  if(vw===0){
    // 角度 a：0=うしろ 180=正面（カメラ目線）
    const go=p==='gate'?0:smooth(0,1.5,sim.pt+(sim.x>25?9:0));
    if(p==='gate'||p==='ride'&&go<1&&sim.x<=25){const a=lerp(2.72,.10,go),D=lerp(3.5,5.2,go),h=lerp(1.25,2.2,go);P.set(pos.x-Math.cos(a)*D,0,pos.z+Math.sin(a)*D);P.y=Math.max(pos.y+h-Math.cos(a)*D*Math.tan(sim.th)*.9,ground(P.x,P.z)+1.0);const l=smooth(.3,1,go);L.set(pos.x+l*7,pos.y+lerp(.92,.9,l)+l*7*Math.tan(sim.th)*.9,pos.z);f=lerp(44,62,go);k=30}
    else if(ending){endA+=(2.62+Math.sin(T0*.14)*.2-endA)*(1-Math.exp(-dt*2.4));const e=smooth(.1,2.4,endA),D=lerp(4.9,4.1,e);P.set(pos.x-Math.cos(endA)*D,0,pos.z+Math.sin(endA)*D);P.y=Math.max(pos.y+lerp(2.2,1.3,e),ground(P.x,P.z)+.9);const l=1-e;L.set(pos.x+l*6,pos.y+.92-l*.3,pos.z);f=lerp(60,46,e);k=lerp(5,22,smooth(.02,.5,e))}
    else if(p==='air'&&!sim.hop){const u=sim.airT/sim.T,b=Math.sin(Math.PI*clamp(u*1.02)),D=lerp(4.5,4.8+sim.ji*.35,b)-smooth(.8,1,u)*.3,sd=(1.2+sim.ji*.4)*b*(sim.ji%2?-1:1);const lt=smooth(.72,1,u);P.set(pos.x-D,pos.y+lerp(1.6,2.2,smooth(0,.35,u))+lt*.7,pos.z+sd);P.y=Math.max(P.y,solid(P.x,P.z)+.8);L.set(pos.x+3.2,pos.y+lerp(.6,-.55,smooth(.1,.5,u))-lt*.8,pos.z*.9);f=lerp(62,56,b)+lt*5;k=9}
    else{const c=sim.crouch,D=lerp(4.7,4.3,c)+(p==='fall'?.8:0),h=lerp(2.25,1.75,c);const th=sim.th*.8+pitchCam;P.set(pos.x-D*Math.cos(th)-h*-Math.sin(th)*-1*0,pos.y-D*Math.sin(th)*.75+h,pos.z*.86-sim.head*1.2);P.y=Math.max(P.y,solid(P.x,P.z)+.9);L.set(pos.x+7,pos.y+7*Math.tan(th)*.72+.7,pos.z*.94+sim.head*3);f=lerp(60,72,clamp((v-8)/22));k=9}}
  else if(vw===1){const u=p==='air'?1:0;if(ending){P.set(pos.x+4.2,0,pos.z+1.6);P.y=ground(P.x,P.z)+1.2;L.copy(body);f=46;k=5}else{const D=p==='gate'?3.6:p==='air'?6.4:5.6;P.set(pos.x+D,pos.y+(p==='air'?-.4:1.2)+D*Math.tan(Math.min(0,sim.th))*(p==='air'?.25:1),pos.z+1.5);{let m=-1e9;for(let d=-7;d<=4;d++)m=Math.max(m,solid(P.x+d,P.z));P.y=Math.max(P.y,m+.7)}L.copy(body);f=54;k=p==='air'?7:12}}
  else if(vw===2){if(ending){P.set(pos.x+3,0,pos.z+4.6);P.y=ground(P.x,P.z)+1.3;L.copy(body);f=44;k=4}
    else{const u=p==='air'&&!sim.hop?Math.sin(Math.PI*clamp(sim.airT/sim.T)):0;P.set(pos.x+lerp(2.4,3.6,u),pos.y+lerp(1.3,-1.2-sim.ji*.8,u)+2.4*Math.tan(sim.th)*(1-u)*.8,lerp(6.2,8.2,u));P.y=Math.max(P.y,solid(P.x,P.z)+.8);L.copy(body);f=lerp(54,46,u);k=10}}
  else{U.pov.value=1;const e=man.eye.clone().applyMatrix4(man.root.matrixWorld);const w=p==='air'?.0:0;P.copy(e);const d=p==='air'?V(1,lerp(-.1,-.62,smooth(.1,.8,sim.airT/sim.T)),0):V(1,Math.tan(sim.th)*.8-.12,sim.head);L.copy(P).add(d.multiplyScalar(10));
    if(p==='air'&&!sim.hop){const f1=sim.flip*Math.PI/180*1,y1=-(sim.yaw-sim.y0)*Math.PI/180;const D=V(1,-.25,0).applyAxisAngle(UP,y1).applyAxisAngle(AZ,f1).applyAxisAngle(AZ,pitch*.6);L.copy(P).addScaledVector(D,10)}{const g=L.clone().sub(P).normalize(),u=V(0,1,0).applyQuaternion(Qt);const s=g.multiplyScalar(.30).addScaledVector(u,.10);P.add(s);L.add(s)}f=lerp(76,86,clamp(v/27));k=99}
  cutId=id;
  if(camCut){cp.copy(P);ct.copy(L);fov=f;camCut=false}else{const m=tv.copy(pos).sub(pv);if(m.length()<8){cp.add(m);ct.add(m)}const e=1-Math.exp(-dt*k);cp.lerp(P,e);ct.lerp(L,e);fov+=(f-fov)*(1-Math.exp(-dt*3.5))}
  pv.copy(pos);dipV+=(-dip*140-dipV*13)*dt;dip+=dipV*dt;shake=Math.max(0,shake-dt*1.3);const sh=shake*shake*.35;
  cam.position.copy(cp);if(vw!==3){cam.position.y+=dip+Math.sin(T0*61)*sh;cam.position.z+=Math.sin(T0*53+1)*sh;const mn=solid(cam.position.x,cam.position.z)+.3;if(cam.position.y<mn)cam.position.y=mn}
  cam.up.set(0,1,0);if(vw===0)cam.up.set(0,1,sim.phase==='ride'?sim.lean*.14:0);if(vw===3&&p==='air'&&!sim.hop){cam.up.set(0,1,0).applyAxisAngle(AZ,sim.flip*Math.PI/180)}
  cam.lookAt(ct);
  // 結果を出しているときは、人が右がわに 見えるように ずらす
  const tx=shown&&cam.aspect>1.2?-.16:0;const ty=shown?cam.aspect<=1.2?.17:innerHeight<420?.067:.032:0;shY+=(ty-shY)*(1-Math.exp(-dt*4));shX+=(tx-shX)*(1-Math.exp(-dt*4));
  let ff=fov;if(cam.aspect<1.2)ff=Math.min(88,2*Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1.5,1.25/cam.aspect))*57.3);cam.fov=ff;if(Math.abs(shX)+shY>.002)cam.setViewOffset(innerWidth,innerHeight,shX*innerWidth,shY*innerHeight,innerWidth,innerHeight);else if(cam.view)cam.clearViewOffset();cam.updateProjectionMatrix()}
let shX=0,shY=0,endA=.05;const pitchCam=0;
// ---------- 表示
let mState='',lnS='',lgS='';const mt=$('#mt'),mb=$('#main'),ring=$('#main circle');
function hud(dt){const p=sim.phase,a=p==='air'&&!sim.hop,B=document.body.classList;B.toggle('air',a&&sim.prep===null&&sim.airT>.05);
  for(let i=0;i<3;i++)$('#g'+i).classList.toggle('on',sim.grab===i);
  const tot=sim.log.reduce((s,r)=>s+r.pts,0);if(shownPts<tot){shownPts=Math.min(tot,shownPts+Math.max(10,(tot-shownPts)*dt*6));$('#pt').textContent=(Math.round(shownPts/10)*10).toLocaleString()}else if(tot===0&&shownPts===0)$('#pt').textContent='0';
  let s,cls='',rg=0;if(a){if(sim.prep!==null){s='よし！';cls='done'}else if(sim.ttc<CFG.land.open){s='着地';cls='land';rg=sim.ttc/CFG.land.open}else{s='着地';cls='dim'}}else if(p==='gate')s='スタート';else if(p==='ride'&&sim.jump){s=sim.hold?'はなす':'ジャンプ';cls=sim.hold?'down':''}else{s='ジャンプ';cls='dim'}
  if(mState!==s+cls){mState=s+cls;mt.textContent=s;mb.className=cls;mb.setAttribute('aria-label',s)}ring.style.strokeDashoffset=289*(1-rg);
  // 空中の技
  const n=a?Math.round((Math.abs(sim.yaw-sim.y0)-68)/180):0,fl=a?Math.floor((Math.abs(sim.flip)+70)/360):0,deg=Math.max(0,Math.floor((Math.abs((sim.yaw||0)-(sim.y0||0))+12)/180))*180;
  let ln='',lg='';if(a){if(fl)ln=(fl>1?fl+'回 ':'')+(sim.flip>0?'バックフリップ':'フロントフリップ');if(deg)ln=fl?`コーク${deg}`:''+deg;const seen=[];for(const g of sim.order)if(!seen.includes(g)&&sim.grabs[g]>=CFG.grab.min)seen.push(g);lg=seen.map(g=>GRABS[g].name).join('→')}
  if(ln!==lnS)$('#ln').textContent=lnS=ln;$('#ln').style.fontSize=ln.length>5?'clamp(30px,11vh,64px)':'';if(lg!==lgS)$('#lg').textContent=lgS=lg;$('#live').classList.toggle('on',a&&!!(ln||lg));
  if(popT>0){popT-=dt;if(popT<=0||a&&sim.airT>.1){popT=0;$('#pop').className='off'}}
  const nov=runs<1,l=sim.left;
  if(paused||shown)say('');else if(p==='gate')say(`${rb('右','みぎ')}の ボタンで スタート`);
  else if(p==='ride'&&sim.jump&&!sim.brake){if(sim.popped!==null)say('');else if(sim.hold&&l<.32)say('はなす！','hot');else if(!sim.hold&&l<2.6&&l>.25&&popT<=0)say(`ジャンプを ${rb('押','お')}したまま`);else if(sim.hold&&l<2.4&&nov)say('まだ…');else if(nov&&sim.ji===0&&sim.pt>.8&&sim.x>8&&l>2.6)say('スティックで すべる');else say('')}
  else if(a){if(sim.prep===null&&sim.ttc<.62)say('着地！','hot');else if(nov&&sim.airT>.45&&sim.ttc>1.1&&!lg&&sim.grab<0&&!ln&&!sim.ax&&!sim.ay)say(sim.ji===0?`スティック ←→ で ${rb('回','まわ')}る`:sim.ji===1?`${rb('小','ちい')}さな ボタンを ${rb('長','なが')}く ${rb('押','お')}す`:`スティック ↑↓ で ${rb('宙','ちゅう')}がえり`);else say('')}else say('')}
// ---------- 進める
function stepAll(dt){inputs(dt);if(slowT>0){slowT-=dt;scale+=(slowS-scale)*Math.min(1,dt*30)}else scale+=(1-scale)*Math.min(1,dt*5);
  const s=dt*scale;T0+=s;U.time.value=T0;const n=Math.max(1,Math.ceil(s/(1/200)));for(let i=0;i<n;i++){sim.step(s/n);while(sim.ev.length){const e=sim.ev.shift();onEv(e[0],e[1])}}
  for(let i=Lt.length-1;i>=0;i--)if((Lt[i][0]-=dt)<=0)Lt.splice(i,1)[0][1]();
  pose(s);sprays(s);snow.step(s);const p=sim.phase,air=p==='air';
  if((p==='ride'||p==='fall')&&(lastTr===null||sim.x-lastTr>.5)){lastTr=sim.x;const b=sim.brake,e=Math.abs(sim.lean),w=p==='fall'?.3+sim.ball*.25:lerp(.17,.09,clamp(e*1.6))+b*.62;const z=sim.z;trails[tr].put([[sim.x,course.surf(sim.x)+.035,z,w,-sim.head]])}
  cheerT=Math.max(0,cheerT-dt);const near=.12+.88*smooth(430,560,sim.x)+.25*(sim.ji<3?smooth(20,60,sim.x-(sim.jump?sim.jump.lip:0)):0),big=air&&!sim.hop&&(sim.n180>=3||Math.abs(sim.flip)>300)?.8:0;U.cheer.value+=((cheerT>0?1:big*.35)-U.cheer.value)*Math.min(1,dt*4);
  camera(dt);
  const f=man.g.position,sq=U.sun.value,h=air&&!sim.hop?sim.h:0;st.sun.target.position.set(pos.x-h*.45*sq.x*1.2,pos.y+.6-h*.35,pos.z-h*.45*sq.z*1.2);st.sun.position.copy(st.sun.target.position).addScaledVector(sq,32);
  st.sun.target.updateMatrixWorld();const ex=Math.max(4,3.2+h*.62),sc=st.sun.shadow.camera;if(Math.abs(sc.right-ex)>.25){sc.left=sc.bottom=-ex;sc.right=sc.top=ex;sc.updateProjectionMatrix()}
  blob.material.uniforms.a.value=h>.6?.34*smooth(.6,2,h)*(1-.5*smooth(5,22,h)):0;blob.visible=h>.6;if(blob.visible){blob.position.set(pos.x,ground(pos.x,pos.z)+.06,pos.z);blob.rotation.z=course.base(pos.x);blob.scale.setScalar(.75+h*.045)}
  flakes.u.uC.value.copy(cam.position).add(tv.set(6,0,0));const mv=view===2?0:1;flakes.u.uV.value.set(sim.v*Math.cos(sim.th)*mv*(p==='gate'?0:1),sim.v*Math.sin(sim.th)*mv,0);
  st.sky.position.copy(cam.position);st.lift(T0);
  const gust=Math.sin(T0*1.7)*.5+Math.sin(T0*4.1+1)*.3+Math.sin(T0*.6)*.4;
  snd.update({v:p==='gate'?0:sim.v,slide:p==='ride'||p==='fall',ice:false,crouch:sim.crouch,air:air&&!sim.hop,airT:sim.airT,h:sim.h,lean:.35+.3*Math.min(1,Math.abs(sim.wy)/300),eff:.55+(sim.grab>=0?.45:0),landing:sim.prep!==null,brake:Math.max(sim.brake,Math.min(1,Math.abs(sim.lean)*1.5)*.55),gust,near,ooh:big?.7:0});
  hud(dt)}
function resize(){const w=innerWidth,h=innerHeight;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();document.body.classList.toggle('ask',w<h&&w<600)}
addEventListener('resize',resize);resize();
let last=0,manual=false,acc=0,cnt=0;
function loop(t){requestAnimationFrame(loop);if(manual)return;const raw=last?(t-last)/1000:1/60;last=t;const dt=Math.min(1/30,raw),on=!paused&&!document.body.classList.contains('ask')&&!document.hidden;
  if(on)stepAll(dt);else{T0+=dt*.4;U.time.value=T0;pose(dt*.4)}
  R.render(S,cam);frames++;
  // おそい端末では 解像度を下げる
  if(on&&raw<.25){acc+=raw;cnt++;if(acc>1.6){const f=cnt/acc;if(f<48&&pr>.75){pr=Math.max(.75,pr*.86);resize()}acc=cnt=0}}}
const api={auto:false,manual(b=true){manual=b;last=0},start,again,pick:async id=>{const d=await loadChar(id);who=id;man.use(id,d);mark()},tick(n=1,dt=1/60){for(let i=0;i<n;i++)stepAll(dt);frames++},draw(){R.render(S,cam)},view(i){view=i;camCut=true;$('#vn').textContent=VIEWS[i]},press:mainDown,release:()=>sim.release(),steer:(x,y)=>sim.steer(x,y),grab:i=>i<0?sim.grabOff():sim.grabOn(i),
  get(){return{phase:sim.phase,hop:sim.hop,x:sim.x,y:sim.y,z:sim.z,v:sim.v,h:sim.h,left:sim.left,ttc:sim.ttc,airT:sim.airT,T:sim.T,ji:sim.ji,yaw:sim.yaw,flip:sim.flip,grab:sim.grab,prep:sim.prep,log:sim.log,result:sim.result,shown}},info:()=>({...R.info.render,pr})};
stepAll(1/60);camCut=true;stepAll(1/60);drawDots();
$('#ver').textContent=VERSION;$('#load').remove();$('#help').classList.add('on');
window.__game={get state(){return sim},sim,cam,man,scene:S,R,snow,snd,CFG,course,entities:[man],get frames(){return frames},api};
requestAnimationFrame(loop);
// のこりの3人は うしろで じゅんに読みこむ
(async()=>{for(const i of IDS)await loadChar(i).catch(()=>0)})();
