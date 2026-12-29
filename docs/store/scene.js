// Art direction in normalized screen coordinates. The game supplies Pip, the
// sail, the ocean shader, the harbor models and the actual SVG title treatment.
import * as T from 'three';
import {createHero} from '../../game/hero.js';
import {introKite} from '../../game/intro-kite.js';
import {introSky} from '../../game/intro-sky.js';
import {surf} from '../../game/intro-set.js';
import {Batch,lighthouse,cottage,cloud,palm,skiff} from '../../game/scenery.js';

const layouts={
  // Each triple is x, y, size. Logo width is relative to width, models to height.
  main: {logo:[.292,.245,.565],fox:[.703,.409,.474],sail:[.903,.193,.269]},
  wide: {logo:[.317,.256,.611],fox:[.718,.42,.475],sail:[.915,.188,.293]},
  small: {logo:[.384,.473,.78],fox:[.869,.5,.636]},
  vertical: {logo:[.49,.145,1],fox:[.449,.526,.387],sail:[.828,.35,.222]},
  portrait: {logo:[.49,.144,1],fox:[.476,.526,.324],sail:[.811,.31,.21]},
  hero: {fox:[.552,.54,.262],sail:[.702,.215,.35]},
  icon: {fox:[.5,.66,.872]},
  background:{},
};
const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});

async function wordmark(html){
  const game=new DOMParser().parseFromString(html,'text/html');
  const defs=['ice','sun','first','second','word','wordmark','glints']
    .map(id=>game.getElementById(id).outerHTML).join('');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -7 868 221" width="3472" height="884">'+
    '<defs>'+defs+'</defs><use href="#wordmark"/><use href="#glints"/></svg>';
  const image=new Image();
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await image.decode();
  return image;
}

function harbor(aspect,type,material){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,aspect,.1,500);
  const tall=aspect<1,wide=type==='hero',icon=type==='icon';
  camera.position.y=7;
  camera.rotation.x=tall?.124:.058;
  camera.updateMatrixWorld();
  const sky=introSky(scene);
  sky(9.1,camera,wide?.17:1,tall?-.15:-.29,.14);
  if(icon)return {scene,camera};
  // Place the islands at sea level at a precise location in each crop.
  const ray=(x,y)=>new T.Vector3(2*x-1,1-2*y,.5).unproject(camera).sub(camera.position);
  function place(batch,[x,y,size],depth){
    const p=ray(x,y),q=ray(x,0);
    const scale=depth?depth/-p.z:-camera.position.y/p.y;
    const model=batch.mesh(scene,material);
    model.position.copy(p).multiplyScalar(scale).add(camera.position);
    model.scale.setScalar(scale*size*q.distanceTo(ray(x,1)));
  }
  const islet=new Batch();
  surf(islet,9);
  islet.lathe(0,0,0,28,[[0,9,0xffc34c],[.5,8.6,0xffefb0],[.66,8.1,0xb7633c],
    [.92,8,0x629a35],[1,8.1,0xb2e335],[1.28,8,0xc1ef54]],{stretch:.68});
  lighthouse(islet,0,1.28,0);
  cottage(islet,-3.3,1.28,1.5,1.17);
  cottage(islet,3.2,1.28,1,.93);
  for(const [x,z,s,lean] of [[-5.4,0,1.42,-1],[-4,-2,.92,-1],[4.3,-2,1.37,1.4],[6.4,1,.81,.81]])
    palm(islet,x,1.28,z,s,lean);
  for(let i=0;i<26;i++){
    const x=6.7*Math.sin(i*2.4),z=3.65*Math.cos(i*2.4),s=.27+.11*Math.cos(i*8);
    islet.lathe(x,1.28,z,6,[[0,s,0x268252],[s,s*.9,0x74b928],[s*1.6,.15,i%4?0x99d941:0xff6149]]);
  }
  place(islet,tall?[.116,.78,.0205]:wide?[.29,.756,.042]:[.199,.783,.032]);
  const boats=tall?[[.861,.906,.033]]:wide?
    [[.059,.818,.049],[.804,.763,.045],[.899,.645,.018]]:
    [[.447,.7,.025],[.914,.815,.044]];
  for(const [i,spec] of boats.entries()){
    const boat=new Batch();
    skiff(boat,i===1?0xffa41f:0xfe4345);
    place(boat,spec);
  }
  for(const [x,y,size] of [[.04,.166,.021],[.491,.077,.013],[.967,.4,.016],
    [.615,.47,.011],[.309,.505,.009],[.013,.47,.008],[.818,.528,.007]]){
    const bank=new Batch();
    cloud(bank,0,0,0,1,()=>.63);
    place(bank,[x,y,size],95);
  }
  return {scene,camera};
}

function flight(aspect,layout,icon,material){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,aspect,1,0,.1,10);
  camera.position.z=4;
  const sun=new T.DirectionalLight(0xffefcd,2.16);
  sun.position.set(-3,5,4);
  const rim=new T.DirectionalLight(0xffed97,2.2);
  rim.position.set(2,2,-3);
  const pip=createHero();
  const [x,y,s]=layout.fox;
  scene.add(sun,rim,new T.HemisphereLight(0xfff9e9,0xb5d0ff,1.98),pip.root);
  pip.update(.3,{time:2.69,vx:7,vy:9,jump:1,facing:1,grounded:false});
  pip.root.rotation.set(.02,icon?-1.04:-.29,icon?.036:-.224);
  pip.root.scale.setScalar(s);
  pip.head.rotation.y=icon?.038:-.49;
  pip.head.rotation.z=.236;
  pip.head.rotation.x=icon?.029:-.075;
  pip.arms[0].rotation.set(-.32,0,-1.64);
  pip.arms[1].rotation.set(.41,0,1.91);
  pip.boots[1].rotation.x=-.35;
  const focus=pip.head.getWorldPosition(new T.Vector3());
  pip.root.position.set(x*aspect,1-y,0).sub(focus);
  if(layout.sail){
    const group=new T.Group(),kite=introKite(group,material);
    const [u,v,size]=layout.sail;
    const hand=pip.arms[1].localToWorld(new T.Vector3(0,-.32,.054));
    group.scale.setScalar(size/3.5);
    const center=new T.Vector3(u*aspect,1-v,-.25);
    kite(18.54,group.worldToLocal(center),group.worldToLocal(hand),-.266,-.36);
    scene.add(group);
  }
  return {scene,camera};
}

// A pair of tapered wakes runs under the boots and back toward the harbor.
function breeze(ctx,w,h,[x,y,s]){
  ctx.save();
  ctx.translate(x*w,y*h);
  ctx.scale(h*s,h*s);
  const mist=ctx.createLinearGradient(-1.89,0,0,0);
  mist.addColorStop(0,'#ddffff00');
  mist.addColorStop(.67,'#c1fffeae');
  mist.addColorStop(1,'#fffde6');
  ctx.fillStyle=mist;
  ctx.fill(new Path2D('M-1.97 .74Q-1.38 1.148 -.1 .63Q-1.46 1.231 -1.97 .74 M-1.63 .928Q-1.04 1.052 -.04 .642Q-1.07 1.113 -1.63 .928'));
  for(const [cx,cy,r] of [[-1.25,.877,.072],[-1.41,.76,.03],[-1.1,.973,.043],
    [-.917,.75,.054],[-.619,.69,.037],[-.885,.608,.025]]){
    ctx.save();
    ctx.translate(cx,cy);
    ctx.scale(r,r);
    ctx.fillStyle='#fffef2';
    ctx.fill(new Path2D('M0 -1L.19 -.18L.82 0L.19 .18L0 1L-.19 .18L-.82 0L-.19 -.18Z'));
    ctx.restore();
  }
  ctx.restore();
}

function dispose(scene,shared){
  scene.traverse(obj=>{
    if(obj.isInstancedMesh)obj.dispose();
    obj.geometry?.dispose();
    if(obj.material!==shared)obj.material?.dispose();
  });
}

function preview(images){
  const page=canvas(1500,1080),ctx=page.getContext('2d');
  ctx.fillStyle='#14263f';
  ctx.fillRect(0,0,page.width,page.height);
  ctx.imageSmoothingQuality='high';
  function show(type,x,y,w){
    const img=images.get(type);
    ctx.drawImage(img,x,y,w,w*img.height/img.width);
  }
  show('main',22,22,664);
  show('wide',22,424,664);
  show('vertical',710,22,350);
  show('portrait',1080,22,398);
  show('small',710,463,350);
  show('icon',710,617,117);
  show('small',849,617,120);
  show('icon',996,617,32);
  show('logo',1080,640,366);
  show('hero',22,758,928);
  show('background',971,758,507);
  return page;
}

export async function prepare(html){
  const logo=await wordmark(html);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const images=new Map();
  return (w,h,type)=>{
    if(type==='preview')return preview(images);
    if(images.get(type)?.width===w)return images.get(type);
    const output=canvas(w,h),ctx=output.getContext('2d');
    ctx.imageSmoothingQuality='high';
    if(type==='logo'){
      ctx.drawImage(logo,0,0,w,h);
    }else{
      const aspect=w/h,layout=layouts[type];
      renderer.setSize(w*(w<1500?2:1),h*(w<1500?2:1),false);
      function layer({scene,camera}){
        renderer.render(scene,camera);
        ctx.drawImage(renderer.domElement,0,0,w,h);
        dispose(scene,material);
      }
      layer(harbor(aspect,type,material));
      if(layout.sail)breeze(ctx,w,h,layout.fox);
      if(layout.fox)layer(flight(aspect,layout,type==='icon',material));
      if(layout.logo){
        const [x,y,scale]=layout.logo;
        const width=w*scale,height=width*logo.height/logo.width;
        ctx.save();
        ctx.translate(x*w,y*h);
        ctx.rotate(-.088);
        ctx.shadowColor='#10326080';
        ctx.shadowBlur=.014*width;
        ctx.shadowOffsetY=.018*width;
        ctx.drawImage(logo,-width/2,-height/2,width,height);
        ctx.restore();
      }
    }
    images.set(type,output);
    return output;
  };
}
