// ちょうせいち（速さ・大きさ・難しさは ぜんぶ ここ）
export const VERSION='v2026-12-31h';
export const CFG={
  hits:6, // 1本で とぶ回数
  // パイプの形：flat=平らな所の半分, R=壁のまるみ, ang=ふちの角度, vert=まっすぐな所, slope=くだりの角度
  pipe:{flat:4,R:6.4,ang:83,vert:.5,slope:16.5,x0:16,gap:25,end:172,stop:212,far:250,deck:8.5},
  // g=壁での重さ（小さいほど ゆっくり横切る）
  ride:{g:7,vx:6.2,vMin:4.4,vMax:8.4,carveK:5},
  // 勢い(0〜1)で 高さ[m]と 空中の秒数が決まる
  amp:{start:.28,H:[1.9,8.2],T:[1.9,3.25],popMid:.45,pop:.25,just:.07,good:.03,none:-.03,rough:-.12,fall:.22,min:.12},
  // ふみきり：はなすのが ふちの何秒前か
  pop:{early:.55,sigma:.20,late:.12,auto:.5,none:.3,min:.38},
  air:{vx:3.9,below:1.1,out:.75,tilt:58,yaw:[285,345],flip:[225,255],gain:5.5,settle:330,settleF:300,save:470,saveF:620,k:6.5,assist:.22},
  land:{open:1.15,just:.5,failYaw:62,failFlip:58,rough:34},
  grab:{min:.22},
  fall:{time:1.9},
  drop:{T:1.0,below:1.6,back:1.15,vx:4},
  stop:{brake:8,vx:11},
  slowmo:{scale:.5,time:.2}
};
