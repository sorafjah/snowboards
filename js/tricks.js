// 技の名前と点数。node だけでも動く
import {clamp} from './course.js?v=20261231a';
export const GRABS=[{id:'indy',name:'インディ'},{id:'method',name:'メソッド'},{id:'tail',name:'テール'}];
const ZEN=['','ダブル','トリプル','クワッド'];
// spin=度（＋が右まわり） flip=度（＋がバックフリップ） grabs=[秒,秒,秒] order=つかんだ順 sw=逆向きで ふみきった
export function judge({spin,flip,grabs,order,sw,q,rough,min}){
  const n=Math.round(Math.abs(spin)/180),f=Math.round(Math.abs(flip)/360),deg=n*180,gs=order.filter((g,i)=>grabs[g]>=min&&order.indexOf(g)===i);
  let core='';if(f&&n)core=`${ZEN[Math.min(3,f-1)]}コーク${deg}`;else if(f)core=`${ZEN[Math.min(3,f-1)]}${flip>0?'バック':'フロント'}フリップ`;else if(n)core=''+deg;
  const g=gs.map(i=>GRABS[i].name),name=(core&&g.length?core+' ':core)+g.join('→')||'ストレート';
  const sub=[sw?'スイッチ':'',n?((spin>0)!==!!sw?'バックサイド':'フロントサイド'):''].filter(Boolean).join('・');
  const kinds=(n?1:0)+(f?1:0)+gs.length;
  let p=100+(n?90*n+22*n*n:0)+(f?450*f+150*(f-1):0)+gs.reduce((s,i)=>s+150+200*clamp(grabs[i],0,1.6),0)+(sw?60:0);
  p*=1+.25*Math.max(0,kinds-1);p*=rough?.8:q>=1?1.4:q>=.7?1.2:1;
  return{name,sub,kinds,deg,flips:f,grabs:gs,pts:Math.round(p/10)*10}}
