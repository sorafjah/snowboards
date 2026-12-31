// 遊びの中身。画面なしで動く（node で試算できる）
// p=いま向かっている壁(side)へ どれだけ進んだか。0が まん中、c.sLip が ふち。－は 降りてきた壁
import {CFG} from './cfg.js?v=20261231h';
import {clamp,lerp,smooth} from './course.js?v=20261231h';
import {judge,GRABS} from './tricks.js?v=20261231h';
const near=(a,m)=>Math.round(a/m)*m,D=180/Math.PI;
export class Sim{
  constructor(course){this.c=course;this.reset()}
  reset(){Object.assign(this,{phase:'gate',t:0,pt:0,x:0,y:0,z:0,v:0,vx:0,u:0,ul:0,th:0,p:0,side:1,te:0,beta:180,lean:0,sx:0,sy:0,ax:0,ay:0,hold:false,crouch:0,
    ji:0,E:CFG.amp.start,popped:null,yaw:0,flip:0,wy:0,wf:0,sw:false,ty:null,tf:null,airT:0,T:1,ttc:9,h:0,H:0,prep:null,grab:-1,grabs:[0,0,0],order:[],al:0,alT:0,W:0,pick:false,
    log:[],ev:[],spin:0,ball:0,snowy:0,landT:9,landQ:0,brake:0,result:null,n180:0,pace:1,q:0});
    const c=this.c;this.z=c.zLip+CFG.drop.back;this.y=c.yb(0)+c.hLip}
  emit(n,d){this.ev.push([n,d])}
  get out(){return this.ji>=CFG.hits}
  H_(E){return lerp(...CFG.amp.H,E)} T_(E){return lerp(...CFG.amp.T,E)}
  U(p){const c=this.c;return Math.sqrt(this.ul*this.ul+2*CFG.ride.g*Math.max(0,c.hLip-c.Y(p)))*this.pace}
  get left(){if(this.phase!=='ride'||this.out)return 99;const n=16,ds=(this.c.sLip-this.p)/n;let t=0;for(let i=0;i<n;i++)t+=ds/Math.max(1,this.U(this.p+ds*(i+.5)));return t}
  // 入力：steer(-1..1, -1..1) 右が＋・上が＋
  steer(x,y){this.sx=clamp(x,-1,1);this.sy=clamp(y,-1,1);let a=this.sx,b=this.sy;const m=Math.hypot(a,b);if(m<.22)a=b=0;else{if(Math.abs(a)<Math.abs(b)*.42)a=0;if(Math.abs(b)<Math.abs(a)*.42)b=0}this.ax=a;this.ay=b}
  press(){this.hold=true;if(this.phase==='gate'){this.phase='drop';this.pt=0;this.hold=false;this.emit('go')}
    else if(this.phase==='air'&&this.prep===null&&this.ttc<CFG.land.open){this.prep=this.ttc;this.grabOff();this.emit('prep')}}
  release(){if(!this.hold)return;this.hold=false;if(this.phase!=='ride'||this.out||this.crouch<.12)return;const P=CFG.pop,e=this.left;
    if(e<P.early){const k=Math.max(0,e-.10)/P.sigma;this.popped=Math.max(P.min,Math.exp(-k*k*.5));this.emit('pop',this.popped)}else this.emit('early')}
  grabOn(i){if(this.phase!=='air'||this.prep!==null||this.grab===i)return;this.grab=i;this.order.push(i);this.gt=0;this.emit('grab',i)}
  grabOff(){if(this.grab<0)return;const g=this.grab;this.grab=-1;this.emit('ungrab',g)}
  step(dt){this.t+=dt;this.pt+=dt;this.landT+=dt;this.snowy=Math.max(0,this.snowy-dt*.12);
    if(this.phase==='ride')this.ride(dt);else if(this.phase==='air')this.air(dt);else if(this.phase==='fall')this.fall(dt);else if(this.phase==='drop')this.drop(dt);
    else if(this.phase==='stop'&&this.pt>1.3)this.finish()}
  drop(dt){const c=this.c,F=CFG.drop,t=Math.min(1,this.pt/F.T),s1=c.sLip-F.below,g=8,vy=(-F.below+.5*g*F.T*F.T)/F.T,tt=t*F.T;this.vx=F.vx*smooth(0,.8,t);this.x+=this.vx*dt;
    this.y=c.yb(this.x)+c.hLip+vy*tt-.5*g*tt*tt;this.z=lerp(c.zLip+F.back,c.Z(s1),1-(1-t)**1.6);this.te=c.TM*smooth(.15,.95,t);this.beta=180-22*smooth(.2,1,t);this.h=Math.max(0,this.y-c.yb(this.x)-c.hLip);this.v=2+6*t;
    if(t>=1){this.ul=5.2;this.side=-1;this.p=-s1;this.beta=180-this.beta;this.phase='ride';this.pt=0;this.landT=.05;this.landQ=.4;this.place();this.emit('dropland')}}
  place(){const c=this.c,s=this.p*this.side,w=c.wall(this.x);this.y=c.yb(this.x)+c.Y(s)*w;this.z=c.Z(s);this.te=c.ang(this.p)*w;this.th=c.th(this.x)}
  ride(dt){const R=CFG.ride,c=this.c,out=this.out;this.crouch+=((this.hold&&!out?1:0)-this.crouch)*(1-Math.exp(-dt*(this.hold?7:14)));
    this.pace+=(1-this.pace)*(1-Math.exp(-dt*2.6));this.ul+=(4*this.H_(this.E)/this.T_(this.E)-this.ul)*(1-Math.exp(-dt*1.2));
    let u=this.U(this.p),want;if(out){u*=clamp(-this.p/8);if(this.x>c.stop){this.brake=Math.min(1,this.brake+dt*2.4);this.vx=Math.max(0,this.vx-CFG.stop.brake*this.brake*dt)}else this.vx+=(CFG.stop.vx-this.vx)*(1-Math.exp(-dt*.9))}
    else{const L=this.left;want=clamp((c.lipX(this.ji)-this.x)/Math.max(.35,L),R.vMin,R.vMax)+this.ay*1.1;this.vx+=(want-this.vx)*(1-Math.exp(-dt*3))}
    this.u=u;this.p+=u*dt;this.x+=this.vx*dt;this.v=Math.hypot(u,this.vx);
    const b=Math.atan2(this.vx+(out?.02:0),u)*D;this.beta+=(b-this.beta)*(1-Math.exp(-dt*R.carveK));
    this.lean+=(clamp(this.ax*.30*-this.side*0+this.ax*.22,-.4,.4)-this.lean)*(1-Math.exp(-dt*7));
    const Y0=near(this.yaw,180);this.yaw+=(Y0-this.yaw)*(1-Math.exp(-dt*9));this.flip=0;
    if(!out&&this.p>=c.sLip){this.launch();return}
    this.place();
    if(this.brake>0&&this.vx<=.2){this.vx=this.v=0;this.phase='stop';this.pt=0;this.emit('stop')}}
  launch(){const P=CFG.pop,A=CFG.amp;let q=this.popped;if(q===null)q=this.hold?P.auto:P.none;this.wait=this.hold&&this.popped===null;this.E0=this.E;
    this.phase='air';this.pt=0;this.airT=0;this.p=this.c.sLip;this.yaw=((near(this.yaw,180)/180)%2+2)%2*180;this.sw=this.yaw>0;this.y0=this.yaw;this.flip=0;this.wy=this.wf=0;this.ty=this.tf=null;
    this.prep=null;this.grab=-1;this.grabs=[0,0,0];this.order=[];this.n180=0;this.al=this.alT=0;this.pick=false;this.W=0;this.b0=this.beta;this.lift(q);this.emit('jump',q)}
  lift(q){const A=CFG.amp;this.q=q;this.E=clamp(this.E0+(q-A.popMid)*A.pop,A.min,1);this.H=this.H_(this.E);this.T=this.T_(this.E);
    // 高さHまで上がり、T秒で ふちの少し下へ もどる
    const d=CFG.air.below,T=this.T,H=this.H;const r=Math.sqrt(H/(H+d)),up=T*r/(1+r);this.g=2*H/(up*up);this.vy0=this.g*up;this.ttc=T-this.airT}
  // 何もしないときの 体の向きの変わり方（0→1）
  base(k){return lerp(k,smooth(0,1,k),.6)}
  air(dt){const c=this.c,A=CFG.air;this.airT+=dt;
    // 指が すこし おくれても 高くとべる
    if(this.wait&&!this.hold){this.wait=false;if(this.airT<CFG.pop.late){this.lift(.85);this.emit('jump',.85)}}
    const t=this.airT,k=clamp(t/this.T),bell=Math.sin(Math.PI*k);
    this.vx+=(A.vx-this.vx)*(1-Math.exp(-dt*3));this.x+=this.vx*dt;const Yl=c.hLip+this.vy0*t-.5*this.g*t*t;this.y=c.yb(this.x)+Yl;this.h=Math.max(0,Yl-c.hLip);
    this.z=this.side*(lerp(c.zLip,c.Z(c.sLip-A.below),k)-A.out*bell);this.u=Math.abs(this.vy0-this.g*t);this.v=Math.hypot(this.u,this.vx);this.crouch*=Math.exp(-dt*9);this.lean*=Math.exp(-dt*6);
    this.te=c.TM-A.tilt/D*smooth(0,.34,k)*smooth(1,.72,k);this.th=c.th(this.x);this.ttc=Math.max(0,this.T-t);
    this.turn(dt);const b=this.base(k);this.al+=(this.alT-this.al)*(1-Math.exp(-dt*7));if(k>.6)this.al=this.alT;
    this.beta=this.b0+((180-2*this.b0)-360*this.al)*b;this.W=-this.side*180*(1-2*this.al)*b+(this.yaw-this.y0);
    if(this.grab>=0){this.gt+=dt;this.grabs[this.grab]+=dt;if(this.ttc<.14)this.grabOff()}
    const n=Math.floor((Math.abs(this.W)+14)/180);if(n>this.n180){this.n180=n;if(n>1)this.emit('tick',n-1)}
    if(t>=this.T)this.touch()}
  turn(dt){const A=CFG.air,m=1-Math.exp(-dt*A.gain),pr=this.prep!==null,help=this.ttc<A.assist,Y=lerp(...A.yaw,this.E),F=lerp(...A.flip,this.E);
    const go=(ang,w,inp,full)=>{const k=pr||help?0:inp;if(!k)return null;w+=(k*full-w)*m;return[ang+w*dt,w,null]};
    // はじめに たおした向きで、坂の下まわり・上まわり（アーリーウープ）が決まる
    if(!this.pick&&this.ax&&!pr){this.pick=true;if(this.airT<this.T*.33&&Math.sign(this.ax)===this.side)this.alT=1}
    let r=go(this.yaw,this.wy,this.ax,Y);if(r)[this.yaw,this.wy,this.ty]=r;else{
      if(this.ty===null)this.ty=near(this.yaw+this.wy*.2,180);const lim=pr?A.save:A.settle,w=clamp((this.ty-this.yaw)*A.k,-lim,lim);this.wy+=(w-this.wy)*(1-Math.exp(-dt*13));this.yaw+=this.wy*dt}
    r=go(this.flip,this.wf,-this.ay,F);if(r)[this.flip,this.wf,this.tf]=r;else{
      if(this.tf===null){const b=near(this.flip,360),o=this.flip-b,s=Math.sign(this.wf)||Math.sign(o);const n=Math.floor(Math.abs(this.flip)/360),rest=Math.abs(this.flip)-n*360;this.tf=Math.sign(this.flip)*360*(rest>75&&s===Math.sign(this.flip)?n+1:rest>180?n+1:n)}
      const need=Math.abs(this.tf-this.flip)/Math.max(.15,this.ttc-.12),lim=pr?A.saveF:clamp(need,A.settleF,A.saveF*.8),w=clamp((this.tf-this.flip)*A.k,-lim,lim);this.wf+=(w-this.wf)*(1-Math.exp(-dt*13));this.flip+=this.wf*dt}}
  touch(){const L=CFG.land,A=CFG.amp,c=this.c;this.grabOff();const T=near(this.yaw,180),ry=Math.abs(this.yaw-T),rf=Math.abs(this.flip-near(this.flip,360)),j=this.ji;
    this.ul=Math.min(this.vy0,9);this.beta=180-this.beta;this.beta=((this.beta+180)%360+360)%360-180;this.p=-(c.sLip-CFG.air.below);this.side=-this.side;this.ji++;this.popped=null;this.hold=false;this.crouch=0;this.pace=1;this.place();
    if(ry>L.failYaw||rf>L.failFlip){const e={fell:true,name:'転倒',sub:'',pts:0,why:rf>L.failFlip?'flip':'yaw',j};this.log.push(e);this.E=Math.min(this.E,A.fall);this.phase='fall';this.pt=0;this.ball=0;this.spin=0;this.emit('fall',e);return}
    const rough=ry>L.rough||rf>L.rough,q=this.prep===null?.4:this.prep<=L.just?1:.75;
    const spin=Math.round((-(-this.side)*180*(1-2*this.alT)+T-this.y0)/180)*180;
    const r=judge({spin,flip:near(this.flip,360),grabs:this.grabs,order:this.order,alley:!!this.alT,sw:this.sw,q,rough,min:CFG.grab.min,h:this.H});
    r.again=this.log.some(o=>o.name===r.name&&!o.fell);if(r.again)r.pts=Math.round(r.pts*.06)*10;
    Object.assign(r,{q,rough,j,airT:this.airT,h:this.H,popQ:this.q});this.log.push(r);this.E=clamp(this.E+(rough?A.rough:q>=1?A.just:q>=.7?A.good:A.none),A.min,1);
    this.yaw=T;this.landQ=rough?.2:q;this.landT=0;this.flip=0;this.phase='ride';this.pt=9;this.emit('land',r)}
  fall(dt){const F=CFG.fall;this.ball=Math.min(1,this.ball+dt*1.1);const u=lerp(1.6,8,smooth(1.5,7,-this.p));this.u=u;this.p+=u*dt;this.vx+=(5-this.vx)*(1-Math.exp(-dt*2));this.x+=this.vx*dt;this.v=Math.hypot(u,this.vx);this.beta+=(Math.atan2(this.vx,u)*D-this.beta)*(1-Math.exp(-dt*6));this.place();this.spin+=this.v/(.35+this.ball*.7)*dt;
    if(this.pt>F.time){this.phase='ride';this.pt=9;this.yaw=near(this.yaw,360);this.sw=false;this.flip=0;this.snowy=1;this.hold=false;this.landT=9;this.pace=.3;this.ul=5;this.emit('up')}}
  finish(){if(this.result)return;this.phase='done';const total=this.log.reduce((s,r)=>s+r.pts,0);this.result={total,log:this.log};this.emit('done',this.result)}
}
export {GRABS};
