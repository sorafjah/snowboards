// 遊びの中身。画面なしで動く（node で試算できる）
import {CFG} from './cfg.js?v=20261230a';
import {clamp,lerp,smooth} from './course.js?v=20261230a';
import {judge,GRABS} from './tricks.js?v=20261230a';
const near=(a,m)=>Math.round(a/m)*m;
export class Sim{
  constructor(course){this.c=course;this.reset()}
  reset(){Object.assign(this,{phase:'gate',t:0,pt:0,x:0,y:0,z:0,v:0,vx:0,vy:0,vz:0,th:0,head:0,lean:0,sx:0,sy:0,ax:0,ay:0,hold:false,crouch:0,
    ji:0,popped:null,popT:9,yaw:0,flip:0,wy:0,wf:0,sw:false,sw0:false,ty:null,tf:null,airT:0,ttc:9,h:0,prep:null,grab:-1,grabs:[0,0,0],order:[],
    log:[],ev:[],spin:0,ball:0,crashAir:false,snowy:0,landT:9,landQ:0,hop:false,brake:0,result:null,seen:0,n180:0,lastFell:false});this.place()}
  emit(n,d){this.ev.push([n,d])}
  place(){this.y=this.c.surf(this.x);this.th=this.c.th(this.x)}
  get jump(){return this.c.jumps[this.ji]}
  get left(){const j=this.jump;return j?(j.lip-this.x)/Math.max(1,this.v):99}
  // 入力：steer(-1..1, -1..1) 右が＋・上が＋
  steer(x,y){this.sx=clamp(x,-1,1);this.sy=clamp(y,-1,1);let a=this.sx,b=this.sy;const m=Math.hypot(a,b);if(m<.22)a=b=0;else{if(Math.abs(a)<Math.abs(b)*.42)a=0;if(Math.abs(b)<Math.abs(a)*.42)b=0}this.ax=a;this.ay=b}
  press(){this.hold=true;if(this.phase==='gate'){this.phase='ride';this.pt=0;this.v=2.5;this.emit('go')}
    else if(this.phase==='air'&&!this.hop&&this.prep===null&&this.ttc<CFG.land.open){this.prep=this.ttc;this.grabOff();this.emit('prep',this.ttc<=CFG.land.just?1:.75)}}
  release(){if(!this.hold)return;this.hold=false;if(this.phase!=='ride'||this.crouch<.12)return;const P=CFG.pop,e=this.left;
    if(e<P.early){const k=Math.max(0,e-.10)/P.sigma;this.popped=Math.max(P.min,Math.exp(-k*k*.5));this.popErr=e;this.emit('pop',this.popped)}
    else if((e>1.1||!this.jump)&&(this.ji||this.pt>1.3))this.ollie()}
  ollie(){if(this.c.kick(this.x)||this.c.kick(this.x+this.v*.75))return;this.hop=true;this.phase='air';this.airT=0;this.hy=2.6+1.2*this.crouch;this.ho=0;this.ttc=9;this.emit('ollie')}
  grabOn(i){if(this.phase!=='air'||this.hop||this.prep!==null)return;if(this.grab===i)return;this.grab=i;this.order.push(i);this.gt=0;this.emit('grab',i)}
  grabOff(){if(this.grab<0)return;const g=this.grab;this.grab=-1;this.emit('ungrab',g)}
  step(dt){this.t+=dt;this.pt+=dt;this.landT+=dt;this.snowy=Math.max(0,this.snowy-dt*.12);
    if(this.phase==='ride')this.ride(dt);else if(this.phase==='air')this.hop?this.hopping(dt):this.air(dt);else if(this.phase==='fall')this.fall(dt);
    else if(this.phase==='stop'&&this.pt>1.3)this.finish()}
  steerGround(dt){const R=CFG.ride,j=this.jump,d=j?j.lip-j.len-this.x:99,c=smooth(34,8,d);
    let want=this.ax*R.carve*(1-c);const lim=smooth(R.width-3.5,R.width,Math.abs(this.z));if(want*this.z>0)want*=1-lim;want-=clamp(this.z*R.back,-.4,.4)*Math.max(c,lim*.8);
    const h0=this.head;this.head+=(want-this.head)*(1-Math.exp(-dt*R.carveK));const rate=(this.head-h0)/dt;
    this.lean+=(clamp(rate*this.v*.055+this.ax*(1-c)*.22,-.75,.75)-this.lean)*(1-Math.exp(-dt*8));this.vz=this.v*Math.sin(this.head);this.z+=this.vz*dt}
  ride(dt){const R=CFG.ride,j=this.jump;this.steerGround(dt);
    this.crouch+=((this.hold?1:0)-this.crouch)*(1-Math.exp(-dt*(this.hold?7:14)));this.popT+=dt;
    let a=CFG.g*R.push*(Math.sin(-this.th)-R.mu)-R.drag*this.v*this.v-Math.abs(this.lean)*1.5;
    if(j){const need=j.lip-this.x;a+=(j.v-this.v)*(1.6*smooth(60,14,need)+.25);if(this.v<7&&this.pt>.5)a+=5}
    else if(this.x>this.c.stop){this.brake=Math.min(1,this.brake+dt*2.4);a=-CFG.stop.brake*this.brake}
    this.v=Math.max(0,this.v+a*dt);if(!this.brake)this.v=Math.max(2,this.v);const px=this.x;this.x+=this.v*Math.cos(this.th)*Math.cos(this.head)*dt;
    // 向きは いつも板の まっすぐへ もどる
    const T=near(this.yaw,180);this.yaw+=(T-this.yaw)*(1-Math.exp(-dt*9));this.flip=0;
    if(j&&px<=j.lip&&this.x>j.lip){this.launch(j);return}
    this.place();
    if(this.brake>0&&this.v<=.2){this.v=0;this.phase='stop';this.pt=0;this.emit('stop')}}
  launch(j){const P=CFG.pop;let q=this.popped;if(q===null)q=this.hold?P.auto:P.none;this.q=q;this.wait=this.hold&&this.popped===null;
    this.x=j.lip+.001;this.y=j.y;this.th=j.th;this.phase='air';this.pt=0;this.airT=0;this.yaw=((near(this.yaw,180)/180)%2+2)%2*180;this.sw=this.yaw>0;this.y0=this.yaw;this.flip=0;this.wy=this.wf=0;this.ty=this.tf=null;
    this.prep=null;this.grab=-1;this.grabs=[0,0,0];this.order=[];this.n180=0;this.vz*=.25;this.lift(j,q);this.emit('jump',q)}
  lift(j,q){const P=CFG.pop,D=lerp(j.d[0],j.d[1],q),T=lerp(j.T[0],j.T[1],q),v0=this.v*Math.cos(j.th),K=2.2;
    this.T=T;this.ttc=T-this.airT;this.f={x:this.x,y:this.y,t:this.airT};this.vL=(D-(v0-0)/K*(1-Math.exp(-K*T)))/(T-(1-Math.exp(-K*T))/K);this.v0=v0;this.K=K;
    this.vy0=this.v*Math.sin(j.th)+lerp(P.vMin,P.vMax,q);const yL=this.c.y(j.lip+D);this.ga=2*(this.vy0*T-(yL-this.y))/(T*T)}
  air(dt){const A=CFG.air,j=this.jump;this.airT+=dt;const T=this.airT;
    // 指が すこし おくれても 高くとべる
    if(this.wait&&!this.hold){this.wait=false;if(T<CFG.pop.late){this.q=.85;const sv=this.airT;this.airT=0;this.lift(j,.85);this.airT=sv;this.emit('jump',.85)}}
    const px=this.x,py=this.y;this.x=this.f.x+this.vL*T+(this.v0-this.vL)/this.K*(1-Math.exp(-this.K*T));this.y=this.f.y+this.vy0*T-.5*this.ga*T*T;this.z+=this.vz*dt;
    this.vx=(this.x-px)/dt;this.vy=(this.y-py)/dt;this.v=Math.hypot(this.vx,this.vy);this.th=Math.atan2(this.vy,this.vx);this.crouch*=Math.exp(-dt*9);
    this.h=this.y-this.c.y(this.x);this.ttc=Math.max(0,this.T-T);
    this.turn(dt);
    if(this.grab>=0){this.gt+=dt;this.grabs[this.grab]+=dt;if(this.ttc<.14)this.grabOff()}
    const n=Math.floor((Math.abs(this.yaw-this.y0)+12)/180);if(n>this.n180){this.n180=n;this.emit('tick',n)}
    if(this.h<=0||T>=this.T)this.touch()}
  turn(dt){const A=CFG.air,m=1-Math.exp(-dt*A.gain),pr=this.prep!==null,help=this.ttc<A.assist;
    const go=(ang,w,inp,full,lim,save,step,over)=>{let k=pr||help?0:inp;
      if(k){w+=(k*full-w)*m;return[ang+w*dt,w,null]}return null};
    let r=go(this.yaw,this.wy,this.ax,A.yaw);if(r)[this.yaw,this.wy,this.ty]=r;else{
      if(this.ty===null)this.ty=near(this.yaw+this.wy*.2,180);const lim=pr?A.save:A.settle,w=clamp((this.ty-this.yaw)*A.k,-lim,lim);this.wy+=(w-this.wy)*(1-Math.exp(-dt*13));this.yaw+=this.wy*dt}
    r=go(this.flip,this.wf,-this.ay,A.flip);if(r)[this.flip,this.wf,this.tf]=r;else{
      if(this.tf===null){const b=near(this.flip,360),o=this.flip-b,s=Math.sign(this.wf)||Math.sign(o);const n=Math.floor(Math.abs(this.flip)/360),rest=Math.abs(this.flip)-n*360;this.tf=Math.sign(this.flip)*360*(rest>75&&s===Math.sign(this.flip)?n+1:rest>180?n+1:n)}
      const need=Math.abs(this.tf-this.flip)/Math.max(.15,this.ttc-.12),lim=pr?A.saveF:clamp(need,A.settleF,A.saveF*.8),w=clamp((this.tf-this.flip)*A.k,-lim,lim);this.wf+=(w-this.wf)*(1-Math.exp(-dt*13));this.flip+=this.wf*dt}}
  touch(){const L=CFG.land,j=this.jump;this.grabOff();const T=near(this.yaw,180),ry=Math.abs(this.yaw-T),rf=Math.abs(this.flip-near(this.flip,360));
    this.y=this.c.y(this.x);this.th=this.c.th(this.x);const v=Math.max(12,this.vx*Math.cos(this.th)+this.vy*Math.sin(this.th));this.v=v;this.head=0;this.ji++;this.popped=null;this.hold=false;this.crouch=0;
    if(ry>L.failYaw||rf>L.failFlip){const e={fell:true,name:'転倒',sub:'',pts:0,why:rf>L.failFlip?'flip':'yaw',j:j.i};this.log.push(e);this.lastFell=true;this.phase='fall';this.pt=0;this.ball=0;this.v=Math.min(v,CFG.fall.speed+3);this.spin=0;this.emit('fall',e);return}
    const rough=ry>L.rough||rf>L.rough,q=this.prep===null?.4:this.prep<=L.just?1:.75;
    const r=judge({spin:T-this.y0,flip:near(this.flip,360),grabs:this.grabs,order:this.order,sw:this.sw,q,rough,min:CFG.grab.min});
    Object.assign(r,{q,rough,j:j.i,airT:this.airT,dist:this.x-j.lip,popQ:this.q});this.log.push(r);this.lastFell=false;
    this.sw=((T/180)%2+2)%2===1;this.landQ=rough?.2:q;this.landT=0;this.flip=0;this.phase='ride';this.pt=9;this.emit('land',r)}
  hopping(dt){this.airT+=dt;this.steerGround(dt);this.hy-=11*dt;this.ho+=this.hy*dt;this.x+=this.v*Math.cos(this.th)*dt;this.turnHop(dt);this.place();this.h=this.ho;this.crouch*=Math.exp(-dt*9);
    if(this.ho<=0){this.ho=this.h=0;this.hop=false;this.phase='ride';this.pt=9;this.hold=false;const T=near(this.yaw,180);this.sw=((T/180)%2+2)%2===1;this.landT=.12;this.landQ=.4;this.emit('hopland')}else this.y+=this.ho}
  turnHop(dt){this.wy+=(this.ax*330-this.wy)*(1-Math.exp(-dt*7));this.yaw+=this.wy*dt}
  fall(dt){const F=CFG.fall,j=this.jump;this.ball=Math.min(1,this.ball+dt*1.1);this.v+=(F.speed*(1-.25*smooth(1,F.time,this.pt))-this.v)*(1-Math.exp(-dt*2));this.x+=this.v*Math.cos(this.th)*dt;this.z*=1-dt*.4;this.place();this.spin+=this.v/(.35+this.ball*.7)*dt;
    if(this.pt>F.time||j&&j.lip-this.x<48){this.phase='ride';this.pt=9;this.yaw=near(this.yaw,360);this.sw=false;this.flip=0;this.snowy=1;this.hold=false;this.landT=9;this.emit('up')}}
  finish(){if(this.result)return;this.phase='done';const total=this.log.reduce((s,r)=>s+r.pts,0);this.result={total,log:this.log};this.emit('done',this.result)}
}
export {GRABS};
