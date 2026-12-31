// ちょうせいち（速さ・大きさ・難しさは ぜんぶ ここ）
export const VERSION='v2026-12-31a';
export const CFG={
  g:9.8,
  ride:{push:.80,mu:.03,drag:.0016,hold:.9,carve:.62,carveK:3.4,back:.11,width:9},
  // ふみきり：はなすのが 台の先の何秒前か。early より前は 小さなジャンプ
  pop:{early:.55,sigma:.20,late:.12,auto:.5,none:.3,min:.38,vMin:.6,vMax:2.6},
  air:{yaw:270,flip:225,gain:5.5,settle:330,settleF:300,save:470,saveF:620,k:6.5,assist:.10},
  land:{open:1.15,just:.5,failYaw:58,failFlip:58,rough:34},
  grab:{min:.22,max:1.6},
  fall:{time:1.9,speed:11},
  stop:{brake:8.5},
  slowmo:{scale:.5,time:.22}
};
