// 技の名前と点数。node だけでも動く
import {clamp} from './course.js?v=20261231h';
export const GRABS=[{id:'indy',name:'インディ'},{id:'method',name:'メソッド'},{id:'tail',name:'テール'}];
const ZEN=['','ダブル','トリプル'];
// spin=体が回った角度（＋が右まわり。壁では 何もしなくても 180度 向きが変わる） flip=宙がえり grabs=[秒,秒,秒] order=つかんだ順
// alley=坂の上へ向かって回った sw=逆向きで ふみきった h=ふちからの高さ[m]
export function judge({spin,flip,grabs,order,alley,sw,q,rough,min,h}){
  const deg=Math.round(Math.abs(spin)/180)*180,n=Math.max(0,deg/180-1),f=Math.round(Math.abs(flip)/360),gs=order.filter((g,i)=>grabs[g]>=min&&order.indexOf(g)===i);
  let core='';if(f&&n)core=`${ZEN[Math.min(2,f-1)]}コーク${deg}`;else if(f)core=`${ZEN[Math.min(2,f-1)]}${flip>0?'バック':'フロント'}フリップ`;else if(n)core=''+deg;else if(!deg)core='フェイキー';else if(alley)core='アーリーウープ';
  const g=gs.map(i=>GRABS[i].name),name=(core&&g.length?core+' ':core)+g.join('→')||'ストレートエア';
  const sub=[sw?'スイッチ':'',alley&&n?'アーリーウープ':'',n?((spin>0)!==!!sw?'バックサイド':'フロントサイド'):''].filter(Boolean).join('・');
  const kinds=(n?1:0)+(f?1:0)+gs.length;
  let p=60+h*45+(n?110*n+24*n*n:0)+(f?480*f+170*(f-1):0)+gs.reduce((s,i)=>s+150+200*clamp(grabs[i],0,1.4),0)+(sw?60:0)+(alley&&n?80:0);
  p*=1+.25*Math.max(0,kinds-1);p*=rough?.8:q>=1?1.4:q>=.7?1.2:1;
  return{name,sub,kinds,deg:n?deg:0,flips:f,grabs:gs,pts:Math.round(p/10)*10}}
