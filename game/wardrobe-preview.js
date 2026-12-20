import * as T from 'three';
import {createHero} from './hero.js';
import {createDashTrail} from './dash-trail.js';
import {Batch} from './scenery.js';

// A small, independent stage keeps trying things on separate from both the
// course and the map. Reuse this canvas across visits to the wardrobe.
export function createPreview(canvas,buttons){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,1,-1,.1,30);
  const pip=createHero(),trail=createDashTrail(scene);
  const sun=new T.DirectionalLight(0xfff5dc,2.18);
  sun.position.set(-3,6,5);
  scene.add(sun,new T.HemisphereLight(0xfffaeb,0xbce5ff,2),pip.root);
  const base=new Batch();
  base.lathe(0,0,0,40,[[-.19,1.03,0x063657],[-.13,1.1,0xff8c11],[-.058,1.1,0xffd326],
    [-.02,1.07,0xfff4a0],[0,1.02,0xffc226],[0,.9,0xffe261]]);
  base.mesh(scene,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const shadow=new T.Mesh(new T.CircleGeometry(.48,24),
    new T.MeshBasicMaterial({color:0x732d38,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=.01;
  scene.add(shadow);

  const durations={run:2.45,jump:1.16,turn:3.6,dash:1.25};
  const poses=Object.keys(durations);
  let pose,time,age,angle,reduced,changed;
  function select(next){
    angle=next==='turn' && pose==='turn' ? angle+Math.PI/2 : Math.PI;
    pose=next;
    age=0;
    changed=true;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.pose===pose));
  }
  function next(){
    select(poses[(poses.indexOf(pose)+1)%poses.length]);
  }
  function show(equipped,slot,still){
    reduced=still;
    pip.setOutfit(equipped);
    trail.setTrail(equipped.trail);
    time=0;
    select(slot==='trail'?'dash':'run');
  }
  function draw(dt){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h)return;
    const ratio=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)){
      renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      const height=Math.max(3.07,4.15*h/w),width=height*w/h;
      Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2});
      camera.position.set(0,3.14,10);
      camera.lookAt(0,1.08,0);
      camera.updateProjectionMatrix();
    }else if(reduced && !changed)return;
    if(!reduced){
      time+=dt;
      age+=dt;
      if(age>=durations[pose])next();
    }
    const u=reduced ? .5 : age/durations[pose];
    const run=pose==='run',jump=pose==='jump',dash=pose==='dash';
    const glide=dash ? T.MathUtils.smoothstep(Math.min(u,1-u),0,.17) : 0;
    const lift=jump ? 2.1*u*(1-u) : .28*glide;
    const spin=pose!=='turn' ? 0 : reduced ? angle : Math.PI*2*T.MathUtils.smoothstep(u,0,1);
    const x=.18+.37*glide;
    const player={time,x,y:lift,grounded:!jump&&!dash,facing:1,reduced,showPack:pose==='turn',
      vx:run?5:0,vy:jump?8-16*u:0,dash:glide>.3 ? .16 : 0,stride:reduced ? .1 : time*9};
    pip.root.position.set(x,lift,0);
    // The first still turn faces the pack directly toward the camera.
    pip.root.rotation.y=spin+(reduced && pose==='turn'?-1.025:-.26)+.22*glide;
    pip.update(reduced?1:dt,player);
    trail.update(dt,player,reduced);
    shadow.position.x=x;
    shadow.material.opacity=.31-.29*lift;
    renderer.render(scene,camera);
    changed=false;
  }
  return {draw,show,select,next};
}
