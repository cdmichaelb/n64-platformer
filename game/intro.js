import * as T from 'three';
import {createHero} from './hero.js';
import {introSet,deck} from './intro-set.js';
import {introKite} from './intro-kite.js';

export const introDuration=30;
const {sin,cos,exp,max,min}=Math;
const {lerp,smoothstep}=T.MathUtils;

// A single continuous path for Pip across all the camera cuts. Integrating
// the acceleration gives the stride and the camera the same takeoff point.
function animatePip(t,hero,shadow,dt,hand){
  const run=max(0,t-10.5),air=max(0,t-14.5),grip=smoothstep(t,14.55,15.03);
  const speed=6*min(1,run/.55)+4*(1-exp(-air));
  const x=run<.55 ? 3*run*run/.55 : 6*(run-.275)+4*(air+exp(-air)-1);
  const y=deck+3.6*(1-exp(-air*2))+11.3*smoothstep(air,.5,4.4)+10*smoothstep(t,21.5,25.3)+
    2.15*sin(1.18*air)*smoothstep(air,2,5);
  const turn=smoothstep(t,20.8,23);
  hero.update(dt,{time:t,vx:speed,vy:7.2*exp(-2*air)*Number(air>0),
    grounded:!air,facing:1,stride:x/.58});
  hero.root.position.set(x,y,0);
  hero.root.rotation.set(.09*sin(2.1*air)*grip,-.53*(1-smoothstep(t,8.2,10))-.35*grip-.25*turn,
    (.19+.12*sin(2.36*air))*grip);
  // Spot the approaching kite, follow it overhead, then nod before the run.
  hero.head.rotation.y+=-.76+.76*smoothstep(t,6.36,8.9)+.21*turn;
  hero.head.rotation.x+=-.52*smoothstep(t,6.46,7.9)+.43*smoothstep(t,8.9,9.84)
    +.27*sin(Math.PI*smoothstep(t,9.7,10.38));
  hero.head.rotation.z+=.18*sin(Math.PI*smoothstep(t,7,9));
  const [free,reach]=hero.arms;
  const wave=smoothstep(t,21.45,21.94)-smoothstep(t,22.86,23.52);
  reach.rotation.z=lerp(reach.rotation.z,2.27,grip);
  reach.rotation.x=lerp(reach.rotation.x,.45,grip);
  free.rotation.z=lerp(free.rotation.z,-1.49-.21*sin(3*air),grip)-wave*(.69+.32*sin(12*t));
  free.rotation.x=lerp(free.rotation.x,-.55,wave);
  reach.localToWorld(hand.set(0,-.26,.112));
  shadow.visible=!air;
  shadow.position.set(x,deck+.012,0);
}

// Frame the flight with some room ahead of the nose. Recompose the last
// shot vertically on narrow screens to leave sky for the title above Pip.
function shot(camera,t,{x,y}){
  const aspect=camera.aspect=innerWidth/innerHeight;
  const wide=smoothstep(aspect,.82,1.48);
  const pad=max(1,.78/aspect);
  const frame=(fov,cx,cy,cz,tx,ty,tz=0,bank=0)=>{
    camera.fov=2*Math.atan(Math.tan(fov*Math.PI/360)*pad)*180/Math.PI;
    camera.updateProjectionMatrix();
    camera.position.set(cx,cy,cz);
    camera.lookAt(tx,ty,tz);
    camera.rotateZ(bank);
  };
  if(t<6){
    const u=t/6;
    frame(39,-13+12*u,2.15+3*u,34-20*u,-13+13*u+4*(1-wide)*(1-u),
      5.4-.76*u+1.21*wide*sin(Math.PI*u));
  } else if(t<10.5){
    const u=(t-6)/4.5;
    frame(34,1.65-u*1.36,2.39+.42*u,4.65-1.02*u,.31*wide,deck+1.02+.046*u);
  } else if(t<12.16){
    const u=(t-10.5)/1.66;
    frame(33,x+2.5-1.72*u,deck+.38,4.6+.89*u,x+.34*wide,deck+.93);
  } else if(t<17.65){
    const u=smoothstep(t,12.16,15.83),lift=smoothstep(t,14.5,17.65);
    frame(39,x-2.9+5*lift,y+2.74+2.04*lift,11.46+2.23*u,
      x+1.17+.58*wide,y+2.35+.37*u,0,.072*sin(Math.PI*lift));
  } else if(t<21.5){
    const u=(t-17.65)/3.85;
    frame(41,x-8+11*u,y+11.5-3*u,11.4+1.1*u,x+1.7+1.6*wide,y+1.27,
      0,.102*cos(Math.PI*u));
  } else {
    const u=smoothstep(t,21.5,24.92),drift=smoothstep(t,25,30);
    const stacked=aspect<=1.4;
    const distance=lerp(3.94,stacked?max(12.2,15.6/pad):12.25,u)+.52*drift;
    const offset=stacked?0:2.08*min(1.34,aspect/1.65);
    frame(36,x+2.25-2.31*u,y+1.32+.54*u,distance,
      x+.12+u*(.54-offset),y+1.16+u*(stacked?3.11:2.02),0,-.088*(1-u));
  }
}

export function createIntro(equipped){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.08,450);
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const animate=introSet(scene,paint),kite=introKite(scene,paint);
  const pip=createHero();
  pip.setOutfit(equipped);
  const shadow=new T.Mesh(new T.CircleGeometry(.53,20),
    new T.MeshBasicMaterial({color:0x692538,transparent:true,opacity:.39}));
  shadow.rotation.x=-Math.PI/2;
  shadow.scale.y=.59;
  scene.add(pip.root,shadow);
  const hand=new T.Vector3(),center=new T.Vector3(),loose=new T.Vector3();
  const approach=new T.CatmullRomCurve3([
    [-28,8,23],[-22,5.4,19],[-16.6,4.72,16],[-11.1,5.12,13],
    [-7,6.13,10],[-3.7,6.88,7],[-1.48,6,3],[-.35,6.2,-.11],
    [1.6,6.83,-.5],[3.35,6.7,-.34],[5.32,6.17,-.6]
  ].map(p=>new T.Vector3(...p)));
  function draw(renderer,t,dt){
    animatePip(t,pip,shadow,dt,hand);
    const pos=pip.root.position;
    const chase=smoothstep(t,11,15.3);
    const roll=-.4-.19*sin(2.33*t)+.17*sin(t*1.53);
    if(t<10)approach.getPoint(t/10,center);
    else center.set(pos.x+lerp(5.32,1.81,chase)+.24*sin(t*2.4)*chase,
      pos.y+4.73+.35*sin(2.18*t)*chase,-.6+.24*sin(2*t)*chase);
    loose.set(center.x-2.6+1.95*chase+.22*sin(t*4),center.y-3.42+.26*cos(3*t),center.z+.21);
    hand.lerpVectors(loose,hand,smoothstep(t,14.46,14.97));
    kite(t,center,hand,roll,.16*sin(t*2.5));
    shot(camera,t,pos);
    animate(t,camera);
    renderer.render(scene,camera);
  }
  function dispose(){
    const resources=new Set();
    scene.traverse(obj=>{
      if(obj.isInstancedMesh)resources.add(obj);
      if(obj.geometry)resources.add(obj.geometry);
      if(obj.material)resources.add(obj.material);
    });
    for(const resource of resources)resource.dispose();
  }
  return {draw,dispose};
}
