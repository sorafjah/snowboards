// 音：ぜんぶ その場で合成する
import {clamp,lerp,smooth} from './course.js?v=20261231h';
const SR=32000;
export class Sound{
  constructor(){this.on=true;this.c=null;this.prep()}
  init(ctx){if(this.c){this.c.resume&&this.c.resume();return}
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
    const c=this.c=ctx||new(window.AudioContext||window.webkitAudioContext)();c.resume&&c.resume();const sr=c.sampleRate;
    const G=(v,to)=>{const g=c.createGain();g.gain.value=v;to&&g.connect(to);return g};
    this.out=G(this.on?.82:0,c.destination);const cp=c.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;cp.attack.value=.004;cp.release.value=.22;cp.connect(this.out);const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=42;hp.connect(cp);
    this.mix=G(.9,hp);const rv=c.createConvolver();rv.buffer=this.ir(sr);this.rv=G(.5);this.rv.connect(rv);rv.connect(this.mix);
    const mkB=a=>{const b=c.createBuffer(a.length,a[0].length,SR);a.forEach((d,q)=>b.getChannelData(q).set(d));return b},W=this.W,white=mkB(W.white),pink=mkB(W.pink),icy=mkB(W.icy);
    const src=(b,to,rate=1)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(0,Math.random()*2);return s};
    const flt=(t,f,q,to)=>{const b=c.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;to&&b.connect(to);return b};
    const pan=(p,to)=>{if(!c.createStereoPanner){return to}const x=c.createStereoPanner();x.pan.value=p;x.connect(to);return x};
    const N=this.N={};
    // すべる音
    N.slide=G(0,this.mix);N.slLP=flt('lowpass',9000,.5,N.slide);
    N.sB=G(1,N.slLP);N.sBf=flt('bandpass',240,.8,N.sB);src(pink,N.sBf);
    N.sM=G(1,N.slLP);N.sMf=flt('bandpass',1300,.7,N.sM);src(white,N.sMf);
    N.sH=G(.2,N.slLP);N.sHf=flt('highpass',5200,.5,N.sH);src(white,N.sHf,.93);
    N.ice=G(0,this.mix);N.iceS=src(icy,N.ice);
    N.rum=G(0,this.mix);const rl=flt('lowpass',120,1.2,N.rum);N.rumS=src(pink,rl,.6);
    N.scr=G(0,this.mix);N.scrF=flt('bandpass',900,1.1,N.scr);src(white,N.scrF,.8);const sg=G(0,this.rv);N.scr.connect(sg);sg.gain.value=.25;
    // 風
    N.wind=G(0,this.mix);N.w=[-1,1].map((s,i)=>{const g=G(1,pan(s*.75,N.wind)),f=flt('bandpass',400,.55,g);src(pink,f,.83+i*.21);return{g,f}});
    N.air=G(0,this.mix);N.airF=flt('highpass',2600,.4,N.air);src(white,N.airF,.7);
    // うまく乗れているときの すんだ ひびき
    N.sing=G(0,this.mix);N.sing.connect(G(.8,this.rv));N.tones=[293.7,440,587.3,880].map((f,i)=>{const g=G([1,.8,.55,.22][i]*7,pan([-.4,.4,-.2,.3][i],N.sing)),b=flt('bandpass',f,48,g),b2=flt('bandpass',f*1.003,30,b);src(white,b2,.9+i*.06);return b});
    // 服のはためき
    N.fl=G(0,this.mix);const fa=G(0,N.fl),ff=flt('bandpass',620,.6,fa);src(pink,ff,1.1);const lf=c.createOscillator();lf.type='sawtooth';lf.frequency.value=23;const lg=G(.8,fa.gain);lf.connect(lg);lf.start();N.lf=lf;
    // お客さん
    N.crowd=G(0,this.mix);N.crF=flt('lowpass',900,.4,N.crowd);const cv=G(.35,this.rv);N.crF.connect(cv);
    N.mur=G(.5,N.crF);N.ooh=G(0,N.crF);
    this.B={white,pink};this.src=src;this.G=G;this.flt=flt;this.pan=pan;
    src(mkB(W.mur),N.mur);N.oohS=src(mkB(W.ooh),N.ooh);this.B.cheer=mkB(W.cheer);this.B.clap=mkB(W.clap);
  }
  // 重い音づくりは 読みこみ中に すませる
  prep(){const W=this.W={},sr=SR;
    const buf=(n,f,ch=1)=>{const b=[];for(let q=0;q<ch;q++){const d=new Float32Array(n*sr|0);f(d,q);b.push(d)}return b};
    const loopFix=(d,k)=>{const n=d.length;for(let i=0;i<k;i++){const t=i/k;d[i]=d[i]*Math.sqrt(t)+d[n-k+i]*Math.sqrt(1-t)}};
    W.white=buf(3,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1});
    W.pink=buf(5.3,d=>{let a=0,b=0,e=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;a=.997*a+w*.029;b=.963*b+w*.12;e=.57*e+w*.55;d[i]=(a*1.6+b+e*.35)*.55}});
    W.icy=buf(3.1,d=>{const n=d.length;for(let k=0;k<620;k++){const p=Math.random()*n|0,a=Math.random()**3,f=1400+Math.random()*4200,dc=.0012+Math.random()*.003;for(let i=0;i<sr*.014&&p+i<n;i++){const t=i/sr;d[p+i]+=a*Math.exp(-t/dc)*Math.sin(6.283*f*t)}}});
    const lp=a=>a.map(d=>{const k=sr*.6|0;loopFix(d,k);return d.slice(0,d.length-k)});
    W.mur=lp(this.voices(sr,4.2,46,0));W.ooh=lp(this.voices(sr,3.6,34,1));W.cheer=this.voices(sr,5.2,60,2);
    W.clap=buf(4.6,(d)=>{const n=d.length;for(let p=0;p<70;p++){let t=Math.random()*.7;const r=.17+Math.random()*.10,a=.25+Math.random()*.75,f=900+Math.random()*1500;while(t<4.5){const e=a*smooth(0,.4,t)*(1-smooth(2.6,4.5,t));const i0=t*sr|0;for(let i=0;i<sr*.012&&i0+i<n;i++){const k=i/sr;d[i0+i]+=e*Math.exp(-k/.0024)*(Math.random()*2-1)*(.6+.4*Math.sin(6.28*f*k))*.30}t+=r*(.9+Math.random()*.2)}}},2);
  }
  ir(sr){const n=sr*2.6|0,b=this.c.createBuffer(2,n,sr);for(let q=0;q<2;q++){const d=b.getChannelData(q);let lp=0;for(let i=0;i<n;i++){const t=i/sr;lp+=((Math.random()*2-1)-lp)*lerp(.55,.08,clamp(t/2));d[i]=lp*Math.exp(-t*2.1)*(t<.03?t/.03:1)*.5}
      for(const[t0,a]of[[.31+q*.05,.8],[.74-q*.06,.55],[1.22+q*.09,.35]]){const k=t0*sr|0;for(let i=0;i<sr*.09;i++)d[k+i]+=(Math.random()*2-1)*a*Math.exp(-i/sr/.03)*.25}}return b}
  // 声のあつまり mode 0=ざわざわ 1=おおー 2=わあっ
  voices(sr,len,nv,mode){const n=sr*len|0,out=[new Float32Array(n),new Float32Array(n)],R=Math.random;
    for(let v=0;v<nv;v++){const fem=R()<.45,f0=(fem?230:125)*(.8+R()*.5)*(mode===2?1.45:mode===1?1.1:1),yeah=mode===2&&R()<.5;const F1=mode===1?430+R()*90:yeah?520+R()*120:640+R()*180,F2=mode===1?800+R()*140:yeah?1750+R()*400:1080+R()*250;
      const st=mode===2?R()*.35+(R()<.3?R()*1.5:0):0,du=mode===2?1.3+R()*2.4:len,a=(.5+R()*.5)*(mode===0?.7:1),pL=Math.sqrt(R()),pR=Math.sqrt(1-pL*pL*.9);
      let ph=R(),y1=0,y2=0,z1=0,z2=0;const r1=Math.exp(-3.14*110/sr),r2=Math.exp(-3.14*170/sr),k1=2*r1*Math.cos(6.283*F1/sr),k2=2*r2*Math.cos(6.283*F2/sr),vr=4.5+R()*2,vp=R()*6,sy=2.2+R()*2.6,sp=R()*6;
      const i0=st*sr|0,i1=Math.min(n,(st+du)*sr|0);let jit=0;
      for(let i=i0;i<i1;i++){const t=(i-i0)/sr,T=t/du;if((i&63)===0)jit+=(R()-.5)*.02-jit*.05;let f=f0*(1+.02*Math.sin(vr*6.28*t+vp)+jit);let e=1;
        if(mode===2){f*=.82+.30*Math.min(1,t*4)-.22*T*T;e=Math.min(1,t*14)*(1-T)**.8}else if(mode===0){const s=Math.sin(sy*6.28*t+sp)+.4*Math.sin(sy*2.7*t+vp);e=s>0?s:0}
        ph+=f/sr;if(ph>1)ph-=1;const x=(ph<.12?1:-.13)+(R()-.5)*(mode===2?.5:.3);
        const o1=x+k1*y1-r1*r1*y2;y2=y1;y1=o1;const o2=x+k2*z1-r2*r2*z2;z2=z1;z1=o2;const o=(o1*.035+o2*.028)*e*a;out[0][i]+=o*pL;out[1][i]+=o*pR}}
    let m=0;for(const d of out)for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));for(const d of out)for(let i=0;i<n;i++)d[i]*=.8/m;return out}
  set(on){this.on=on;if(this.c)this.out.gain.setTargetAtTime(on?.82:0,this.c.currentTime,.03)}
  hush(h){if(this.c)this.mix.gain.setTargetAtTime(h?.0:.9,this.c.currentTime,.08)}
  one(b,o={}){const c=this.c;if(!c)return;const t=c.currentTime+(o.at||0),s=c.createBufferSource();s.buffer=b;s.playbackRate.value=o.rate||1;const g=c.createGain();const a=o.a||.003,d=o.d||.3,v=o.v||.5;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);if(o.hold)g.gain.setValueAtTime(v,t+a+o.hold);g.gain.exponentialRampToValueAtTime(.0004,t+a+(o.hold||0)+d);
    let to=g;if(o.type){const f=c.createBiquadFilter();f.type=o.type;f.frequency.setValueAtTime(o.f,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+a+(o.hold||0)+d);f.Q.value=o.q||.7;s.connect(f);f.connect(g)}else s.connect(g);
    to=o.pan&&c.createStereoPanner?this.pan(o.pan,this.mix):this.mix;g.connect(to);if(o.rv){const r=c.createGain();r.gain.value=o.rv;g.connect(r);r.connect(this.rv)}
    s.start(t,o.off??Math.random()*.5);s.stop(t+a+(o.hold||0)+d+.05)}
  tone(f,f2,d,v,o={}){const c=this.c;if(!c)return;const t=c.currentTime+(o.at||0),s=c.createOscillator(),g=c.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(f2)s.frequency.exponentialRampToValueAtTime(f2,t+d*(o.sw||.6));g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.003));g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(g);g.connect(this.mix);if(o.rv){const r=c.createGain();r.gain.value=o.rv;g.connect(r);r.connect(this.rv)}s.start(t);s.stop(t+d+.03)}
  play(n,p=1,j=0){if(!this.c)return;const{white:w,pink:k,cheer,clap}=this.B;
    if(n==='tap')this.tone(660,880,.08,.07);
    else if(n==='go'){this.one(w,{type:'bandpass',f:500,f2:1500,q:.8,v:.10,a:.16,d:.32});this.one(w,{type:'bandpass',f:1500,f2:500,v:.22,a:.01,d:.2,at:.34});this.tone(150,70,.16,.25,{at:.34});this.bell(.05,3)}
    else if(n==='lip'){ // 台をけって 空へ。一瞬の しずけさは update で作る
      this.tone(120+p*20,38,.42,.55+.35*p,{rv:.35});this.one(w,{type:'bandpass',f:2600,f2:500,q:.6,v:.35+.35*p,a:.002,d:.16,rv:.5});this.one(w,{type:'highpass',f:3000,v:.16+.2*p,a:.001,d:.05});
      this.one(k,{type:'bandpass',f:300,f2:1500,q:.8,v:.55*p,a:.18,d:.55,at:.05})}
    else if(n==='cross')this.one(w,{type:'bandpass',f:900,f2:3000,q:1,v:.05,a:.01,d:.1});
    else if(n==='land'){const h=clamp(p.cl/9);this.tone(95,34,.34,.65+.3*h,{rv:.2});this.one(w,{type:'bandpass',f:1700,q:.7,v:.75,a:.001,d:.07,rv:.35});this.one(w,{type:'bandpass',f:2100,q:.8,v:.5,a:.001,d:.05,at:p.q>=.45?.045:.012});
      this.one(k,{type:'lowpass',f:3400,f2:500,v:.8,a:.012,d:.75});this.one(w,{type:'highpass',f:4200,v:.13,a:.05,d:.9})}
    else if(n==='cheer'){this.one(cheer,{v:.25+.55*p,a:.03,hold:2.0+p,d:1.9,off:0,rate:.96+Math.random()*.07,rv:.25});this.one(clap,{v:.35+.45*p,a:.05,hold:2.3,d:1.8,off:0,rv:.2});for(let i=0;i<2+p*4;i++)this.bell(.03+.03*Math.random(),5,.2+Math.random()*1.6,(Math.random()-.5)*1.6)}
    else if(n==='aww'){this.one(cheer,{v:.22,a:.08,hold:.3,d:.9,off:.1,rate:.62,rv:.3})}
    else if(n==='wall'){this.tone(130,46,.38,.8);this.one(k,{type:'lowpass',f:700,f2:160,v:.9,a:.004,d:.45});for(let i=0;i<3;i++)this.tone(210-i*30,120-i*18,.16,.16/(i+1),{at:.16+i*.15,type:'triangle'});this.one(k,{type:'lowpass',f:1500,f2:400,v:.4,a:.1,d:.5,at:.75})}
    else if(n==='puff'){this.one(k,{type:'lowpass',f:1600,f2:260,v:.8,a:.008,d:.45});this.tone(150,60,.2,.4)}
    else if(n==='pop'){this.tone(320,760,.12,.22,{type:'triangle'});this.one(k,{type:'lowpass',f:2400,f2:500,v:.55,a:.004,d:.4})}
    else if(n==='best'){[587.3,740,880,1174.7].forEach((f,i)=>this.tone(f,0,.7,.07,{at:i*.09,rv:.6,type:'triangle'}))}
    else if(n==='tick'){const f=[587.3,659.3,740,880,987.8,1174.7,1318.5,1480,1760][Math.min(8,p-1)];this.tone(f,0,.5,.085,{type:'triangle',rv:.6});this.tone(f*2,0,.22,.03,{rv:.6});this.one(w,{type:'bandpass',f:500,f2:1500,q:.9,v:.20,a:.05,d:.18})}
    else if(n==='grab'){this.one(w,{type:'bandpass',f:2400,f2:900,q:1,v:.30,a:.002,d:.07});this.tone(210,120,.09,.24,{type:'triangle'});this.tone([440,493.9,370][p],0,.6,.07,{type:'triangle',rv:.6})}
    else if(n==='prep'){this.one(w,{type:'bandpass',f:700,f2:1700,q:.9,v:.16,a:.02,d:.14})}
    else if(n==='chord'){const L=p>=1?[293.7,440,587.3,740,1174.7]:[293.7,440,587.3];const k=[1,1.3348,1.4983,1.1225,1.3348,2][j%6];L.forEach((f,i)=>this.tone(f*k,0,1.3,.10-.012*i,{at:i*.022,type:'triangle',rv:.7}))}
    else if(n==='ollie'){this.tone(160,70,.12,.3);this.one(w,{type:'bandpass',f:1800,f2:600,v:.3,a:.002,d:.1})}
    else if(n==='hopland'){this.tone(100,45,.16,.38);this.one(k,{type:'lowpass',f:2600,f2:500,v:.45,a:.004,d:.25})}
    else if(n==='stop'){this.one(w,{type:'highpass',f:2500,v:.12,a:.01,d:.5})}}
  bell(v,n,at=0,pan=0){for(let i=0;i<n;i++){const f=560+Math.random()*30,t=at+i*(.17+Math.random()*.05);this.tone(f,0,.35,v,{at:t,type:'square',rv:.3});this.tone(f*1.51,0,.22,v*.6,{at:t,type:'square'});}}
  // まいフレーム
  update(q){if(!this.c)return;const N=this.N,t=this.c.currentTime,s=(p,v,k=.05)=>p.setTargetAtTime(v,t,k),v=q.v,r=clamp(v/26);
    const on=q.slide,ice=q.ice;
    s(N.slide.gain,on?(ice?.62:.50)*Math.pow(r,1.25)+.02*Math.min(1,v):0,on?.05:.012);
    s(N.slLP.frequency,ice?2500+r*9500:900+r*3400);s(N.sBf.frequency,130+v*13);s(N.sB.gain,.8);s(N.sMf.frequency,(ice?700:420)+v*(ice?85:42));s(N.sM.gain,ice?.62+.2*q.crouch:.55);s(N.sH.gain,ice?.05+.22*r*r:.05);
    s(N.ice.gain,on&&ice?.16*r+.05*Math.min(1,v/3):0,.03);s(N.iceS.playbackRate,.45+r*1.5);s(N.rum.gain,on?(ice?.55:.35)*r:0,.03);
    s(N.scr.gain,on?q.brake*.75*Math.pow(r,.7):0,.05);s(N.scrF.frequency,380+v*46);
    // 踏み切った直後だけ風をひかえ、そこから ふくらませる
    const sw=q.air?lerp(.10,1,smooth(.12,1.15,q.airT)):1,wv=(q.air?1.05+.5*Math.min(1,q.h/8):.34*(ice?1-.3*q.crouch:1))*Math.pow(r,1.7)*sw+.022;
    s(N.wind.gain,wv*(1+.22*q.gust),q.air?.07:.12);N.w.forEach((w,i)=>{s(w.f.frequency,190+v*17+(q.air?q.lean*330:0)+q.gust*(i?90:-90),.1);s(w.g.gain,1+(i?1:-1)*q.gust*.35,.15)});
    s(N.air.gain,q.air?.055*r*sw:.012*r,.1);
    s(N.sing.gain,q.air?.55*q.eff*smooth(.3,1.4,q.airT)*(q.landing?.3:1):0,q.air?.28:.18);
    s(N.fl.gain,q.air?(.10+.75*(1-q.eff))*r*sw:.05*r,.09);s(N.lf.frequency,15+v*.35+q.lean*6);
    const near=q.near;s(N.crowd.gain,.10+near*.42,.2);s(N.crF.frequency,500+near*5200,.2);s(N.ooh.gain,q.ooh*1.1,.25);s(N.oohS.playbackRate,.86+q.ooh*.40,.25);s(N.mur.gain,.5-q.ooh*.25,.3)}
}
