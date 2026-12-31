import {T,U} from './gfx.js?v=20261231h';
import {CFG,VERSION} from './cfg.js?v=20261231h';
import {build,clamp,lerp,smooth} from './course.js?v=20261231h';
import {Sim,GRABS} from './sim.js?v=20261231h';
import {makeStage,ground,solid} from './stage.js?v=20261231h';
import {Rider,CHARS,loadChar} from './rider.js?v=20261231h';
import {Snow,Flakes,Trail} from './fx.js?v=20261231h';
import {Sound} from './audio.js?v=20261231h';
const $=q=>document.querySelector(q),QS=new URLSearchParams(location.search),small=Math.min(screen.width,screen.height)<600;
const Q=QS.has('q')?+QS.get('q'):(matchMedia('(pointer:fine)').matches?2:1);
const R=new T.WebGLRenderer({canvas:$('#cv'),antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.80;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
let pr=Math.min(devicePixelRatio||1,Q>1?2:small?2:1.6);
const cam=new T.PerspectiveCamera(60,1,.08,9000),course=build();
await(document.fonts?Promise.race([document.fonts.load('bold 40px "BIZ UDPGothic"'),new Promise(r=>setTimeout(r,1200))]):0);
const st=makeStage(R,course,Q),S=st.S,man=new Rider();S.add(man.g);
const IDS=Object.keys(CHARS);let who=IDS.includes(QS.get('c'))?QS.get('c'):'jersey',wait='';
try{man.use(who,await loadChar(who))}catch(e){console.error(e);$('#load').innerHTML='うまく 読みこめませんでした。<br>もう一度 開いてください';throw e}
const snow=new Snow(S,Q>1?1500:1000),flakes=new Flakes(S,Q>1?460:300),trails=Array.from({length:CFG.hits+1},()=>new Trail(S,190)),snd=new Sound(),sim=new Sim(course);
// 雪玉
const ball=new T.Mesh(new T.SphereGeometry(1,40,26),new T.MeshStandardMaterial({color:'#f2f6fc',roughness:.95}));{const p=ball.geometry.attributes.position,v=new T.Vector3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+.06*Math.sin(v.x*5+1)*Math.sin(v.y*6)*Math.sin(v.z*5+2)+.03*Math.sin(v.x*13)*Math.sin(v.z*12+v.y*9);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}ball.geometry.computeVertexNormals()}
ball.castShadow=true;ball.visible=false;S.add(ball);
const cap=new T.Mesh(new T.SphereGeometry(.13,18,10,0,6.3,0,1.35),new T.MeshStandardMaterial({color:'#f6f9ff',roughness:.95}));cap.visible=false;man.head.add(cap);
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
  const g=sim.phase==='air'?hitG(x,y):-1;if(g>=0){ptr.set(e.pointerId,'g');sim.grabOn(g);return}
  // ボタンの外でも 右がわなら ジャンプ（空中では ボタンの上だけ）
  if(sim.phase!=='air'||hitM(x,y)){ptr.set(e.pointerId,'m');mainDown()}else ptr.set(e.pointerId,'g')});
function moveStick(x,y){let a=(x-sk.x)/sk.r,b=-(y-sk.y)/sk.r;const m=Math.hypot(a,b);if(m>1){a/=m;b/=m}sk.v=[a,b];setStick(a,b)}
addEventListener('pointermove',e=>{const k=ptr.get(e.pointerId);if(!k)return;if(k==='s')moveStick(e.clientX,e.clientY);
  else if(sim.phase==='air'&&live()){const x=e.clientX,y=e.clientY,g=hitG(x,y); // 指をすべらせて 持ちかえ・着地も できる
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
for(const e of document.querySelectorAll('.who')){e.innerHTML=IDS.map(i=>`<button data-c="${i}" aria-label="${CHARS[i].name}"><img src="../img/${i}.webp?v=20261231h" alt="" draggable="false"><span>${CHARS[i].label||CHARS[i].name}</span></button>`).join('');e.addEventListener('click',v=>{const b=v.target.closest('button');if(b){snd.init();pick(b.dataset.c);b.blur()}})}
mark();
function start(){snd.init();snd.hush(false);snd.play('tap');$('#help').classList.remove('on');paused=false;last=0;document.body.classList.add('play');document.activeElement&&document.activeElement.blur()}
$('#go').onclick=start;$('#again').onclick=()=>again();let shownAt=0;
function again(){Lt.length=0;snd.play('tap');shown=false;document.body.classList.remove('shown');$('#res').classList.remove('on');sim.reset();man.root.visible=true;man.pose('gate',1);man.gw=[0,0,0];ball.visible=false;cap.visible=false;snow.clear();trails.forEach(t=>t.clear());tr=0;lastTr=null;camCut=true;cutId='';said='';popT=0;$('#pop').className='';U.cheer.value=0;cheerT=0;slowT=0;scale=1;dip=dipV=shake=0;shownPts=0;bYaw=0;swL=0;endA=.05;drawDots()}
let said='',gate0=0;function say(t,cls=''){if(said===t+cls)return;said=t+cls;const e=$('#say');e.innerHTML=t;e.className=cls+(t?' on':'')}
const rb=(a,b)=>`<ruby>${a}<rt>${b}</rt></ruby>`;
let popT=0;function pop(a,b,c,cls=''){$('#pn').textContent=a;$('#pn').style.fontSize=a.length>11?'clamp(24px,8.6vh,52px)':'';$('#ps').textContent=b;$('#pp').textContent=c;const e=$('#pop');e.className='';void e.offsetWidth;e.className='on '+cls;popT=2.1}
function drawDots(){[...$('#dots').children].forEach((d,i)=>{const r=sim.log[i];d.className=r?(r.fell?'ng':'ok'):i===sim.ji?'now':''})}
let shownPts=0;
function tipFor(r){const L=r.log,fell=L.find(x=>x.fell);if(fell)return fell.why==='flip'?'宙がえりは、早めにスティックを離すと足から降りられます。':'黄色く光ったら着地ボタン。向きが自動でそろいます。';
  if(!L.some(x=>x.grabs&&x.grabs.length))return'空中で、右の小さなボタンを押しつづけてみましょう。';if(!L.some(x=>x.deg||x.flips))return'空中で、スティックを横にたおすと回ります。';
  if(L.some(x=>x.again))return'同じ技は点が6割に。回る向きや、つかむ所を変えてみましょう。';if(L.reduce((s,x)=>s+(x.popQ||0),0)/L.length<.75)return'ふちの黄色い目印に着く直前にはなすと、高く飛べます。';
  if(!L.some(x=>x.flips))return'スティックを下にたおすとバックフリップ。';if(L.some(x=>x.q<.7))return'着地ボタンも押すと、次のジャンプの勢いが増えます。';if(!L.some(x=>x.flips&&x.deg))return'スティックをななめにたおすと、コークになります。';
  if(!L.some(x=>x.grabs.length>1))return'指をすべらせて持ちかえると、グラブが2つつながります。';return'いい一本。坂の上へ向かって回る「アーリーウープ」には、おまけの点がつきます。'}
function result(r){shown=true;shownAt=performance.now();runs++;const nb=r.total>best,old=best;if(nb)best=r.total;let nw=0;for(const x of r.log)if(!x.fell&&!seenTricks.has(x.name)){seenTricks.add(x.name);nw++}
  $('#sum').innerHTML=`${r.total.toLocaleString()}<small>点</small>`;$('#tag').textContent=nb&&old?'自己ベスト！':r.log.every(x=>!x.fell&&x.q>=1&&!x.rough)?'ぜんぶ きれいな着地！':nw>1&&old?`はじめて決めた技 ${nw}つ`:'';
  $('#rows').innerHTML=r.log.map(x=>`<div class="row"><b>${x.name}</b>${x.fell?'':`<i>${x.h.toFixed(1)}m</i>`}<em>${x.fell?'—':x.pts.toLocaleString()}</em></div>`).join('');
  $('#best').textContent=`今日のベスト ${best.toLocaleString()}点　決めた技 ${seenTricks.size}種類`;$('#tip').textContent=tipFor(r);
  document.body.classList.add('shown');setTimeout(()=>{if(shown){$('#res').classList.add('on');if(nb&&old)snd.play('best')}},250)}
// ---------- できごと
const Lt=[],after=(t,f)=>Lt.push([t,f]);let cheerT=0,tr=0,lastTr=null;
function onEv(n,d){
  if(n==='go')snd.play('go');
  if(n==='dropland'){snd.play('hopland');plume(.35);dipV=-1.6}
  if(n==='pop')snd.play('prep');
  if(n==='jump'){snd.play('lip',d);slowT=CFG.slowmo.time*(.5+.8*d);slowS=CFG.slowmo.scale;burst(d);vib(18);lastTr=null}
  if(n==='tick'){snd.play('tick',d);const e=$('#ln');e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}
  if(n==='grab'){snd.play('grab',d);vib(10)}
  if(n==='prep')snd.play('prep');
  if(n==='land'){const k=clamp(d.pts/3000),last=sim.out;snd.play('land',{cl:4+d.h*.6,q:d.q});if(!d.rough&&d.q>=.7)after(.05,()=>snd.play('chord',d.q,d.j));cheerT=1+k*2.2+(last?2:0);after(.2,()=>snd.play('cheer',.2+.6*k+(last?.2:0)));
    plume(d.rough?.7:d.q>=1?.9+d.h*.06:.7);dipV=-(d.q>=1?2.8:2.1);shake=d.rough?.45:d.q>=1?.30:.18;if(d.q>=1&&!d.rough){slowT=.09;slowS=.24}vib(d.q>=1?[25,30,45]:28);tr=sim.ji;lastTr=null;
    pop(d.name,[d.rough?'ぎりぎり！':d.q>=1?'ぴったり着地':d.q>=.7?'きれいな着地':'',d.sub,d.again?'くり返し':'',`高さ ${d.h.toFixed(1)}m`].filter(Boolean).join('　'),'+'+d.pts.toLocaleString());drawDots()}
  if(n==='fall'){snd.play('puff');after(.1,()=>snd.play('aww'));plume(1);shake=.3;tr=sim.ji;lastTr=null;pop('ころりん','だいじょうぶ、すぐ起きます','','ng');drawDots()}
  if(n==='up'){snd.play('pop');cheerT=Math.max(cheerT,1);after(.3,()=>snd.play('cheer',.2));for(let i=0;i<60;i++){const a=Math.random()*6.28,s=1+Math.random()*3.5;snow.add(pos.x,pos.y+.6,pos.z,sim.vx*.8+Math.cos(a)*s,1+Math.random()*3,Math.sin(a)*s,.25+Math.random()*.3,.8+Math.random()*.7,.6)}man.pose('absorbS',1)}
  if(n==='stop'){snd.play('stop');cheerT=Math.max(cheerT,3);snd.play('cheer',clamp(sim.log.reduce((s,r)=>s+r.pts,0)/14000)*.8+.15)}
  if(n==='done')result(d)}
const rnd=(a=1)=>(Math.random()*2-1)*a;
// 板の向き H・雪面からの向き N・板の右 W（sim の角度から作る）
const XD=V(1,0,0),TU=V(0,1,0),H=V(0,0,-1),Nn=V(0,1,0),Rw=V(1,0,0),mB=new T.Matrix4;
function axes(){const s=sim.side,c=Math.cos(sim.te),d=Math.sin(sim.te),b=sim.beta*Math.PI/180;XD.set(Math.cos(sim.th),Math.sin(sim.th),0);TU.set(0,d,s*c);Nn.set(0,c,-s*d);Nn.addScaledVector(XD,-Nn.dot(XD)).normalize();H.copy(TU).multiplyScalar(Math.cos(b)).addScaledVector(XD,Math.sin(b));H.addScaledVector(Nn,-H.dot(Nn)).normalize();Rw.crossVectors(H,Nn)}
// 雪：板の向きの速さ f, 雪面から はなれる速さ u, よこ w
const emit=(b,sd,f,u,w,size,life,al,g=0)=>snow.add(pos.x+H.x*b+Rw.x*sd+Nn.x*.06,pos.y+H.y*b+Rw.y*sd+Nn.y*.06,pos.z+H.z*b+Rw.z*sd+Nn.z*.06,H.x*f+Nn.x*u+Rw.x*w,H.y*f+Nn.y*u+Rw.y*w,H.z*f+Nn.z*u+Rw.z*w,size,life,al,g);
function burst(q){axes();const v=sim.v;for(let i=0;i<34*(.6+q);i++)emit(-Math.random()*1.6,rnd(.35),v*(.25+.5*Math.random()),.3+Math.random()*1.8,rnd(1.8),.10+Math.random()*.2,.6+Math.random()*.8,.55);for(let i=0;i<55;i++)emit(-Math.random(),rnd(.3),v*(.4+.6*Math.random()),Math.random()*2,rnd(2),.012+Math.random()*.016,.5+Math.random()*.6,.9,1)}
function plume(k){axes();const v=sim.v;for(let i=0;i<120*k;i++){const z=rnd(1),u=.4+Math.random()**1.4*5*k;emit(rnd(.8),z*.4,v*(.3+.6*Math.random()),u*(1-.4*Math.abs(z)),z*(3+4*Math.random()),.14+Math.random()*.32,.7+Math.random(),.16+.28*Math.abs(z))}
  for(let i=0;i<100*k;i++)emit(rnd(.6),rnd(.4),v*(.4+.6*Math.random()),1+Math.random()*4*k,rnd(3.6),.012+Math.random()*.02,.6+Math.random()*.7,.95,1)}
let em=0;
function sprays(dt){const p=sim.phase,v=sim.v;if(p==='ride'&&v>2){const b=sim.brake,e=Math.min(1,.28+Math.abs(sim.lean)*1.4)*smooth(3,10,v);em+=dt*v*(1.2+e*5+b*15);const sd=sim.side;while(em>1){em--;const z=rnd(1);
      if(Math.random()<b){const g=Math.random()<.4;snow.add(pos.x+.3+rnd(.3),pos.y+.08,pos.z+z*.9,v*(.7+.5*Math.random()),1+Math.random()*(1.6+v*.24),z*2,g?.014+Math.random()*.02:.16+Math.random()*.3,.6+Math.random()*.9,g?.95:.55,g?1:0)}
      else{const g=Math.random()<.45;emit(-.55+rnd(.3),z*.15,v*.45,.3+Math.random()*(1+e*1.6),z*.7-sd*0+(XD.dot(Rw)<0?1:-1)*e*(1+Math.random()*3),g?.012+Math.random()*.018:.08+Math.random()*(.10+.14*e),.4+Math.random()*.6,(g?.95:.18+.26*e)*clamp(v/9),g?1:0)}}}
  else if(p==='fall'&&v>1){em+=dt*v*3;while(em>1){em--;snow.add(pos.x+rnd(.5),pos.y+.1,pos.z+rnd(.6),sim.vx*.6,1+Math.random()*2.4,rnd(2.4),.18+Math.random()*.3,.7+Math.random()*.8,.5)}}}
// ---------- ボーダーの姿勢
const q1=new T.Quaternion,q2=new T.Quaternion,AX=V(1,0,0),AZ=V(0,0,1),Qt=new T.Quaternion,Qs=new T.Quaternion,Qa=(ax,a)=>q2.setFromAxisAngle(ax,a),COM=V(0,.78,0),tv=V(0,0,0);let bYaw=0,swL=0,qs1=true;
const isSw=()=>((Math.round(sim.yaw/180)%2)+2)%2===1;
function pose(dt){const p=sim.phase,o={};let t='ride',k=8,lean=0;pos.set(sim.x,sim.y,sim.z);man.fl=.12+.5*clamp(sim.v/20);axes();
  let flip=0,yk=0,sl=0;const c=sim.crouch;
  if(p==='gate'){t='gate';k=6;o.look=Math.sin(T0*.9)*.10;o.dy=Math.sin(T0*2)*.008;o.arm=Math.sin(T0*2)*.05;man.fl=.08}
  else if(p==='drop'){t=sim.pt<.22?'crouch':sim.pt<.7?'air':'prep';k=9}
  else if(p==='ride'){t=Rider.mix('ride','crouch',c);k=10;lean=sim.lean;const L=sim.landT;sl=isSw()?1:0;
    if(L<.16){t=sim.landQ>=1?'absorb':'absorbS';k=26}else if(L<.42){t=sim.landQ>=1?'absorb':'absorbS';k=12}
    else if(L<1.4&&!sim.hold){if(sim.landQ<=.2){t='wob';o.arm=Math.sin(T0*13)*1.4*(1-smooth(.4,1.3,L));lean+=Math.sin(T0*9)*.14*(1-smooth(.3,1.3,L))}else if(sim.landQ>=.7&&(sim.out||L<.95)){t='joy';k=7;o.arm=Math.sin(T0*9)*.3}}
    else if(!sim.hold&&!sim.out)t=Rider.mix('ride','crouch',.35*smooth(7,3,Math.abs(sim.p))); // 平らな所で しずんで、壁で のびる
    if(sim.popped!==null){t='pop';k=14}
    if(sim.brake>0){t='brake';k=8;yk=-smooth(.05,.8,sim.brake);lean=0;sl=0}
    o.dy=Math.sin(T0*3.1)*.010*(1-c);o.br=-Math.abs(sim.lean)*.12}
  else if(p==='air'){const a=sim.airT,g=sim.grab,s=clamp(sim.wy/220,-1,1),f=clamp(sim.wf/200,-1,1);flip=sim.flip;
    if(sim.prep!==null||sim.ttc<.22){t='prep';k=9;sl=isSw()?1:0}else if(g>=0){t=GRABS[g].id;k=9}
    else{t=Rider.mix('air',s>0?'spinR':'spinL',Math.abs(s));if(Math.abs(f)>.05)t=Rider.mix(t,f>0?'flipB':'flipF',Math.abs(f)*.85);k=a<.22?12:6.5;if(a<.16)t='pop'}
    const fl=smooth(.3,1,a);o.arm=Math.sin(T0*2.6)*.28*fl*(1-Math.abs(s));o.dy=Math.sin(T0*1.9)*.02*fl;man.fl=.5+.3*clamp(sim.v/12)}
  else if(p==='fall'){t='ball';k=16}
  else{t=sim.log.some(r=>!r.fell)&&sim.log.reduce((s,r)=>s+r.pts,0)>=1800?CHARS[man.id].end:'end0';k=5;yk=-1;o.look=Math.sin(T0*.8)*.06;o.dy=Math.sin(T0*2)*.008;if(t==='endFist'||t==='endWave')o.arm=Math.sin(T0*6)*.3*Math.exp(-Math.max(0,sim.pt-1.5)*.7);man.fl=.08}
  man.pose(t,1-Math.exp(-dt*k));for(let i=0;i<3;i++)man.gw[i]+=((sim.grab===i&&sim.gt>.06?1:0)-man.gw[i])*(1-Math.exp(-dt*(sim.grab===i?11:13)));
  swL+=(sl-swL)*(1-Math.exp(-dt*8));o.look=(o.look||0)-2.5*swL; // 逆向きのときも 進むほうを見る
  // yk=-1 で カメラのほう（坂の下）を向く
  bYaw+=(yk*(isSw()?-90:90)-bYaw)*(1-Math.exp(-dt*9));
  mB.makeBasis(H,Nn,Rw);q1.setFromRotationMatrix(mB);if(camCut||p==='gate')Qs.copy(q1);else Qs.slerp(q1,1-Math.exp(-dt*30));q1.copy(Qs);
  const rolling=p==='fall';if(rolling)q1.setFromAxisAngle(tv.set(-H.z,0,H.x).normalize(),0).premultiply(Qa(tv.set(H.z,0,-H.x).normalize(),sim.spin)).multiply(Qs);
  Qt.copy(q1);if(lean)Qt.multiply(Qa(AX,lean*.85));if(flip)Qt.multiply(Qa(AZ,flip*Math.PI/180));Qt.multiply(Qa(UP,-(sim.yaw+bYaw)*Math.PI/180));
  const lift=p==='ride'?.055*smooth(.02,.12,Math.abs(sim.te))*Math.cos(sim.beta*Math.PI/180)**2:0;man.g.quaternion.copy(Qt);man.g.position.copy(pos).addScaledVector(Nn,lift);man.solve(o); // まるい壁に 板の先が うまらないように
  if(p==='air'){const a=tv.copy(COM).applyQuaternion(q1);man.g.position.add(a);man.g.position.sub(a.copy(COM).applyQuaternion(Qt))}
  if(rolling){const r=.35+sim.ball*.6,b=tv.copy(pos).addScaledVector(Nn,r*.88);ball.visible=true;ball.position.copy(b);ball.scale.setScalar(r*smooth(0,.10,sim.ball));ball.quaternion.copy(Qt);const c=V(0,.55,0).applyQuaternion(Qt);man.g.position.copy(b).sub(c)}else ball.visible=false;
  cap.position.set(man.capAt[0],man.capAt[1],0);cap.visible=sim.snowy>.05;cap.scale.setScalar(.6+.4*Math.min(1,sim.snowy*2));man.g.updateMatrixWorld(true)}
// ---------- カメラ
const zl=course.zLip,hl=course.hLip;let hA=0;
function camera(dt){const p=sim.phase;U.pov.value=0;let k=8,f=60;const P=V(0,0,0),L=V(0,0,0),body=V(pos.x,pos.y,pos.z).addScaledVector(Nn,.85),yb=course.yb,air=p==='air';
  const ending=p==='stop'||p==='done'||p==='ride'&&sim.brake>.35;let vw=view;if(vw===3&&(p==='gate'||p==='drop'||p==='fall'||ending))vw=0;const u=air?clamp(sim.airT/sim.T):0,bell=Math.sin(Math.PI*u);
  // ふちから 体が どれだけ出たか（0〜）で、カメラも いっしょに上がる
  const rel=pos.y-yb(pos.x);hA+=(Math.max(0,rel-hl*.75)-hA)*(1-Math.exp(-dt*7));
  if(ending){endA+=(2.62+Math.sin(T0*.14)*.2-endA)*(1-Math.exp(-dt*2.4));const e=smooth(.1,2.4,endA),D=lerp(5.4,4.1,e);
    if(vw===1||vw===2){P.set(pos.x+4.0,0,pos.z+(vw===1?1.4:3.4));P.y=ground(P.x,P.z)+1.2;L.copy(pos);L.y+=.88;f=46;k=5}
    else{P.set(pos.x-Math.cos(endA)*D,0,pos.z+Math.sin(endA)*D);P.y=Math.max(pos.y+lerp(2.4,1.3,e),ground(P.x,P.z)+.9);const l=1-e;L.set(pos.x+l*6,pos.y+.92-l*.3,pos.z);f=lerp(60,46,e);k=lerp(5,22,smooth(.02,.5,e))}}
  else if(vw===0){
    if(p==='gate'||p==='drop'||p==='ride'&&sim.ji===0&&sim.pt<1.1&&sim.t<9&&sim.x<14){
      // カメラ目線から、うしろへ まわりこんで いっしょに落ちる
      const go=p==='gate'?0:p==='drop'?smooth(.05,1.35,sim.pt):smooth(.05,1.35,sim.pt+1),a=lerp(2.62,.0,go),D=lerp(3.7,6.1,go);P.set(pos.x-Math.cos(a)*D,0,pos.z-Math.sin(a)*D-go*pos.z*.36);P.y=lerp(pos.y+1.05,yb(P.x)+hl*.62+2.2,go);const l=smooth(.2,1,go);L.set(pos.x+l*2.5,pos.y+lerp(.95,.8,l),pos.z*lerp(1,.86,l));f=lerp(44,62,go);k=p==='gate'?30:9}
    else{const D=lerp(4.7,4.6,smooth(0,3,hA)),z=pos.z*lerp(.58,.70,smooth(0,4,hA));P.set(pos.x-D,0,z);const low=2.7+rel*.24;P.y=yb(P.x)+Math.max(low,low+hA*.92);if(sim.out){const e=smooth(-9,-2,sim.p);P.x=pos.x-lerp(D,5.2,e);P.y=lerp(P.y,yb(P.x)+2.3,e)}
      L.set(pos.x+2.2,lerp(body.y,yb(pos.x+2)+2.6,lerp(.20,-.03,smooth(1,5,hA)))+smooth(1,5,hA)*.35,body.z*.90);f=lerp(61,57,bell);k=7}}
  else if(vw===1){P.set(pos.x+5.6,0,pos.z*.62);P.y=yb(P.x)+2.3+hA*.80+rel*.2;L.copy(body);L.z*=.93;f=56;k=7}
  else if(vw===2){P.set(pos.x+4.6,0,-pos.z*.42);P.y=yb(P.x)+2.4+hA*.80;L.copy(body);f=lerp(52,34,smooth(2,zl,Math.abs(pos.z)));k=7}
  else{U.pov.value=1;const e=man.eye.clone().applyMatrix4(man.root.matrixWorld),d=V(1,0,0);P.copy(e);
    if(air){d.set(1,-.42,0).applyQuaternion(tv2.copy(q1).multiply(Qa(AZ,sim.flip*Math.PI/180)).multiply(Qa(UP,-(sim.yaw-sim.y0)*Math.PI/180)))}else d.copy(H).addScaledVector(XD,.45).addScaledVector(Nn,-.05).normalize();
    upv.set(0,1,0).applyQuaternion(Qt);P.addScaledVector(d,.30).addScaledVector(upv,.10);L.copy(P).addScaledVector(d,10);f=80;k=99}
  if(camCut){cp.copy(P);ct.copy(L);fov=f;camCut=false}else{const m=tv.copy(pos).sub(pv);if(m.length()<8&&vw!==3){m.y*=.6;m.z*=vw===0?.5:.4;if(p==='gate')m.set(0,0,0);cp.add(m);m.copy(pos).sub(pv);ct.add(m)}const e=1-Math.exp(-dt*k);cp.lerp(P,e);ct.lerp(L,vw===3?e:1-Math.exp(-dt*(k+3)));fov+=(f-fov)*(1-Math.exp(-dt*3.5))}
  pv.copy(pos);dipV+=(-dip*140-dipV*13)*dt;dip+=dipV*dt;shake=Math.max(0,shake-dt*1.3);const sh=shake*shake*.35;
  cam.position.copy(cp);if(vw!==3){cam.position.y+=dip+Math.sin(T0*61)*sh;cam.position.z+=Math.sin(T0*53+1)*sh;const rl=cam.position.y-yb(cam.position.x),w=course.wall(cam.position.x);
    if(rl<hl*w&&Math.abs(cam.position.z)<zl+1&&p!=='gate')cam.position.z=clamp(cam.position.z,-zl+1.7,zl-1.7);const mn=ground(cam.position.x,cam.position.z)+.35;if(cam.position.y<mn)cam.position.y=mn}
  if(vw===3)cam.up.copy(upv);else cam.up.set(0,1,vw===0&&!ending?-pos.z*.006:0);
  cam.lookAt(ct);
  // 結果を出しているときは、人が右がわに 見えるように ずらす
  const tx=shown&&cam.aspect>1.2?-.16:0;const ty=shown?cam.aspect<=1.2?.26:innerHeight<420?.067:.032:0;shY+=(ty-shY)*(1-Math.exp(-dt*4));shX+=(tx-shX)*(1-Math.exp(-dt*4));
  let ff=fov;if(cam.aspect<1.2)ff=Math.min(88,2*Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1.5,1.25/cam.aspect))*57.3);cam.fov=ff;if(Math.abs(shX)+shY>.002)cam.setViewOffset(innerWidth,innerHeight,shX*innerWidth,shY*innerHeight,innerWidth,innerHeight);else if(cam.view)cam.clearViewOffset();cam.updateProjectionMatrix()}
let shX=0,shY=0,endA=.05;const upv=V(0,1,0),tv2=new T.Quaternion;
// ---------- 表示
let mState='',lnS='',lgS='';const mt=$('#mt'),mb=$('#main'),ring=$('#main circle');
function hud(dt){const p=sim.phase,a=p==='air',B=document.body.classList;B.toggle('air',a&&sim.prep===null&&sim.airT>.05);
  for(let i=0;i<3;i++)$('#g'+i).classList.toggle('on',sim.grab===i);
  const tot=sim.log.reduce((s,r)=>s+r.pts,0);if(shownPts<tot){shownPts=Math.min(tot,shownPts+Math.max(10,(tot-shownPts)*dt*6));$('#pt').textContent=(Math.round(shownPts/10)*10).toLocaleString()}else if(tot===0&&shownPts===0)$('#pt').textContent='0';
  const ride=p==='ride'&&!sim.out;
  let s,cls='',rg=0;if(a){if(sim.prep!==null){s='よし！';cls='done'}else if(sim.ttc<CFG.land.open){s='着地';cls='land';rg=sim.ttc/CFG.land.open}else{s='着地';cls='dim'}}else if(p==='gate')s='スタート';else if(ride){s=sim.hold?'はなす':'ジャンプ';cls=sim.hold?'down':''}else{s='ジャンプ';cls='dim'}
  if(mState!==s+cls){mState=s+cls;mt.textContent=s;mb.className=cls;mb.setAttribute('aria-label',s)}ring.style.strokeDashoffset=289*(1-rg);
  // 空中の技
  const fl=a?Math.floor((Math.abs(sim.flip)+70)/360):0,d0=a?Math.floor((Math.abs(sim.W)+14)/180)*180:0,deg=d0>=360?d0:0;
  let ln='',lg='';if(a){if(fl)ln=(fl>1?fl+'回 ':'')+(sim.flip>0?'バックフリップ':'フロントフリップ');if(deg)ln=fl?`コーク${deg}`:''+deg;const seen=[];for(const g of sim.order)if(!seen.includes(g)&&sim.grabs[g]>=CFG.grab.min)seen.push(g);lg=seen.map(g=>GRABS[g].name).join('→')}
  if(ln!==lnS)$('#ln').textContent=lnS=ln;$('#ln').style.fontSize=ln.length>5?'clamp(30px,11vh,64px)':'';if(lg!==lgS)$('#lg').textContent=lgS=lg;$('#live').classList.toggle('on',a&&!!(ln||lg));
  if(popT>0){popT-=dt;if(popT<=0||a&&sim.airT>.1){popT=0;$('#pop').className='off'}}
  const nov=runs<1,l=sim.left;
  if(paused||shown)say('');else if(p==='gate')say(`${rb('右','みぎ')}の ボタンで スタート`);
  else if(ride){if(sim.popped!==null)say('');else if(sim.hold&&l<.36)say('はなす！','hot');else if(!sim.hold&&l<1.7&&l>.2)say(`ジャンプを ${rb('押','お')}したまま`);else if(sim.hold&&l<2&&nov)say(`${rb('黄色','きいろ')}い ${rb('目印','めじるし')}で はなす`);else say('')}
  else if(a){if(sim.prep===null&&sim.ttc<.62)say('着地！','hot');else if(nov&&sim.airT>.35&&sim.ttc>1.1&&!lg&&sim.grab<0&&!ln&&!sim.ax&&!sim.ay)say(sim.ji%3===0?`スティック ←→ で ${rb('回','まわ')}る`:sim.ji%3===1?`${rb('小','ちい')}さな ボタンを ${rb('長','なが')}く ${rb('押','お')}す`:`スティック ↑↓ で ${rb('宙','ちゅう')}がえり`);else say('')}else say('');
  // ふちの目印
  const m=st.mark,vis=ride&&l<2.2&&!shown;m.visible=vis;if(vis){const x=sim.x+sim.vx*l,hot=l<.36;m.position.set(x,course.yb(x)+hl+.10,sim.side*(zl+.12));m.rotation.z=course.th(x);const q=hot?1.5:1;m.scale.set(hot?1.25:1,q,q);m.material.color.setRGB(hot?4:1.8,hot?2.6:1.15,.12);m.material.opacity=smooth(2.2,1.6,l)}}
// ---------- 進める
function stepAll(dt){inputs(dt);if(slowT>0){slowT-=dt;scale+=(slowS-scale)*Math.min(1,dt*30)}else scale+=(1-scale)*Math.min(1,dt*5);
  const s=dt*scale;T0+=s;U.time.value=T0;const n=Math.max(1,Math.ceil(s/(1/200)));for(let i=0;i<n;i++){sim.step(s/n);while(sim.ev.length){const e=sim.ev.shift();onEv(e[0],e[1])}}
  for(let i=Lt.length-1;i>=0;i--)if((Lt[i][0]-=dt)<=0)Lt.splice(i,1)[0][1]();
  pose(s);sprays(s);snow.step(s);const p=sim.phase,air=p==='air';
  if((p==='ride'||p==='fall')&&(lastTr===null||tv.copy(pos).sub(lastTr).length()>.5)){lastTr=(lastTr||V(0,0,0)).copy(pos);const w=p==='fall'?.3+sim.ball*.25:.13+sim.brake*.62;trails[tr].put(tv.copy(pos).addScaledVector(Nn,.035),Rw,w)}
  cheerT=Math.max(0,cheerT-dt);const near=.22+.5*smooth(120,210,sim.x)+.2*(Math.abs(sim.z)/zl)**3,big=air&&(sim.n180>=4||Math.abs(sim.flip)>300||sim.H>7)?.8:0;U.cheer.value+=((cheerT>0?1:big*.35)-U.cheer.value)*Math.min(1,dt*4);
  camera(dt);
  const sq=U.sun.value,h=air||p==='drop'?sim.h:0;st.sun.target.position.set(pos.x-h*.2*sq.x,pos.y+.5-h*.4,pos.z-h*.2*sq.z);st.sun.position.copy(st.sun.target.position).addScaledVector(sq,30);
  st.sun.target.updateMatrixWorld();const ex=Math.max(4,3.4+h*.5),sc=st.sun.shadow.camera;if(Math.abs(sc.right-ex)>.25){sc.left=sc.bottom=-ex;sc.right=sc.top=ex;sc.updateProjectionMatrix()}
  flakes.u.uC.value.copy(cam.position).add(tv.set(6,0,0));flakes.u.uV.value.set(view===2?0:sim.vx,0,0);
  st.sky.position.copy(cam.position);
  const gust=Math.sin(T0*1.7)*.5+Math.sin(T0*4.1+1)*.3+Math.sin(T0*.6)*.4;
  snd.update({v:p==='gate'?0:sim.v*1.55,slide:p==='ride'||p==='fall',ice:false,crouch:sim.crouch,air,airT:sim.airT,h:sim.h,lean:.35+.3*Math.min(1,Math.abs(sim.wy)/300),eff:.55+(sim.grab>=0?.45:0),landing:sim.prep!==null,brake:Math.max(sim.brake,p==='ride'?.16+.3*smooth(4,9,Math.abs(sim.p))*smooth(4,9,sim.v):0),gust,near,ooh:big?.7:0});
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
  get(){return{phase:sim.phase,side:sim.side,out:sim.out,p:sim.p,W:sim.W,x:sim.x,y:sim.y,z:sim.z,v:sim.v,h:sim.h,left:sim.left,ttc:sim.ttc,airT:sim.airT,T:sim.T,ji:sim.ji,yaw:sim.yaw,flip:sim.flip,grab:sim.grab,prep:sim.prep,log:sim.log,result:sim.result,shown}},info:()=>({...R.info.render,pr})};
stepAll(1/60);camCut=true;stepAll(1/60);drawDots();
$('#ver').textContent=VERSION;$('#load').remove();$('#help').classList.add('on');
window.__game={get state(){return sim},sim,cam,man,scene:S,R,snow,snd,CFG,course,entities:[man],get frames(){return frames},api};
requestAnimationFrame(loop);
// のこりの3人は うしろで じゅんに読みこむ
(async()=>{for(const i of IDS)await loadChar(i).catch(()=>0)})();