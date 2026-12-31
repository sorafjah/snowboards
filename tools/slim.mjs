// threejs の GLB → ゲーム用に軽くする（動きを外す・三角形をへらす・絵を webp・数を短く）
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {prune,dedup,weld,simplify,quantize,textureCompress,join,flatten} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
const S='/home/user/threejs/',O='/home/user/snowboards/model/';fs.mkdirSync(O,{recursive:true});await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
for(const[id,f,ratio,err]of[['jersey','jersey-boy/jersey-boy.glb',.8,.0006],['parka','megane-girl/megane-girl.glb',.6,.0008],['trainer','trainer/trainer.glb',.42,.0012],['ojisan','ojisan-game.glb',1,0]]){
 const d=await io.read(S+f),r=d.getRoot();r.listAnimations().forEach(a=>a.dispose());
 for(const m of r.listMeshes())for(const p of m.listPrimitives()){for(const s of p.listSemantics())if(/TANGENT|TEXCOORD_1/.test(s))p.setAttribute(s,null)}
 const t=[dedup(),weld()];if(ratio<1)t.push(simplify({simplifier:MeshoptSimplifier,ratio,error:err}));
 t.push(prune({keepLeaves:true}),textureCompress({encoder:sharp,targetFormat:'webp',quality:86,resize:[1024,1024]}),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:14,quantizeWeight:8}));
 await d.transform(...t);await io.write(O+id+'.glb',d);console.log(id,fs.statSync(O+id+'.glb').size)}
