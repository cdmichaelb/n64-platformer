import * as T from 'three';
import {Batch,cloud,cottage,flock,lighthouse,palm,skiff} from './scenery.js';
import {createHero} from './hero.js';
import {introSky} from './intro-sky.js';
import {introKite} from './intro-kite.js';
import {deck} from './intro-set.js';

const {sin,cos}=Math;
const {smoothstep}=T.MathUtils;

function jetty(b){
  for(let i=0;i<13;i++){
    const x=i*.44-1.14,z=1.28+.018*cos(i*4.3);
    const p=(u,v,h=0)=>[x+u,deck+h,z*v];
    b.quad(p(0,-1),p(.43,-1),p(.43,1),p(0,1),[0xffbc64,0xffce80,0xf9a657][i%3]);
    b.quad(p(0,-1),p(0,1),p(0,1,-.19),p(0,-1,-.19),0x9d5028);
    b.quad(p(0,1),p(.43,1),p(.43,1,-.19),p(0,1,-.19),0xbd582d);
    for(const side of [-1,1])b.lathe(x+.22,deck,side*1.02,7,[[0,.037,0x64382d],[.009,.035,0x72442d]]);
  }
  for(const x of [-.94,1.25,3.46])for(const z of [-1.24,1.24]){
    b.lathe(x,0,z,10,[[0,.128,0x8a4027],[deck+.15,.128,0xffcd6e],
      [deck+.24,.14,0xaa522c],[deck+.34,.13,0xffbf67]]);
  }
}

function headland(b){
  b.lathe(0,0,0,22,[[0,10,0x68f4ff],[.025,9.43,0xfffef2],[.05,8.7,0xffc55c],
    [.58,8.3,0xffe698],[.7,8,0x50a133],[1,7.88,0xb5ec48]],{stretch:.61});
  lighthouse(b,.7,1,-.4);
  cottage(b,-2.4,1,1.42,1);
  cottage(b,3.45,1,.91,.86);
  palm(b,-4.97,1,.59,1.34,-.8);
  palm(b,-3.4,1,-2,1.13,.96);
  palm(b,5.58,1,-.3,1.09,.97);
  for(let i=0;i<24;i++){
    const a=i*2.4,h=.28+.12*sin(i*5);
    b.lathe(6.18*cos(a),1,3.76*sin(a),6,[[0,h,0x4c9434],[h,h*.88,0x78c339],[h*1.57,h*.34,i%4?0xc3e834:0xff6741]]);
  }
}

export function createTitle(equipped){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,450);
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const model=build=>{
    const b=new Batch();
    build(b);
    return b.mesh(scene,paint);
  };
  const sky=introSky(scene),kite=introKite(scene,paint);
  const pip=createHero(),hand=new T.Vector3(),center=new T.Vector3();
  pip.setOutfit(equipped);
  scene.fog=new T.FogExp2(0xbaf3ff,.014);
  const sun=new T.DirectionalLight(0xffefce,2.21);
  sun.position.set(-3,6,4);
  const shade=new T.Mesh(new T.CircleGeometry(.52,24),
    new T.MeshBasicMaterial({color:0x742b29,opacity:.39,transparent:true}));
  shade.rotation.x=-Math.PI/2;
  shade.position.set(.056,deck+.013,.03);
  shade.scale.y=.61;
  scene.add(sun,new T.HemisphereLight(0xfff4e3,0xb9d8ff,1.97),pip.root,shade);
  pip.root.position.y=deck;
  pip.root.rotation.y=-1.39;
  const pier=model(jetty),isle=model(headland);
  pier.rotation.y=-.21;
  const boat=model(b=>skiff(b,0xff4945));
  const birds=flock(scene,paint,-11,9,-19);
  const clouds=model(b=>{
    for(let i=0;i<16;i++)cloud(b,-113+i*10,6+(i%4)*6+2*sin(i*4),-72-8*cos(i),
      .62+.45*cos(i*3.61),()=>.42+.36*sin(i*24));
  });
  clouds.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
  let t=0;
  function draw(renderer,dt,cheats){
    t+=dt;
    const w=innerWidth,h=innerHeight,aspect=w/h,stack=aspect<1.1;
    // Shift the lens to put Pip beside the menu, or between the logo and
    // buttons on phones. Keep the sea horizon level on both compositions.
    const invisible=cheats.enabled.has('invisible'),bigHead=!invisible && cheats.enabled.has('bigHead');
    const height=(stack?Math.max(5.55,2.58/aspect):3.11)*(bigHead?1.76:1);
    const eye=(stack?1.17:1.31)*(bigHead?1.68:1),depth=height/(2*Math.tan(Math.PI/10));
    const anchor=stack?.48:.727,horizon=stack?.405:.435;
    camera.position.set(0,deck+eye,depth);
    camera.setViewOffset(w,h,(.5-anchor)*w,(.5-horizon)*h,w,h);
    const widthAt=z=>height*(depth-z)/depth*aspect;
    const look=smoothstep(t%9,4.8,5.7)-smoothstep(t%9,6.4,7.45);
    const wave=smoothstep(t%9,.35,.94)-smoothstep(t%9,2.07,2.67);
    pip.update(dt,{time:t,vx:0,vy:0,grounded:true,facing:1,bigHead,invisible,fluff:cheats.enabled.has('fluff'),reduced:!dt});
    shade.visible=!invisible || cheats.shadow;
    pip.head.rotation.y+=.48+.53*look;
    pip.head.rotation.z+=.11*wave+.054*sin(t*1.87);
    pip.head.rotation.x-=.33*look;
    const [free,reach]=pip.arms;
    free.rotation.z-=wave*(1.64+.32*sin(12*t));
    free.rotation.x-=wave*.6;
    reach.rotation.z=1.28+.06*sin(2.2*t);
    reach.rotation.x=-.52;
    reach.localToWorld(hand.set(0,-.26,.145));
    // Give the kite enough sky to bank without clipping its wing tips.
    const kiteHeight=stack?Math.max(21,9.9/aspect):Math.max(13.5,18.5/aspect);
    const z=depth-kiteHeight/(2*Math.tan(Math.PI/10));
    center.set(widthAt(z)*(stack?.288:.147)+.21*sin(.84*t),
      deck+eye+kiteHeight*(stack?(aspect<.62?.116:.079):.254)+.15*sin(1.39*t),z);
    kite(t+18,center,hand,-.29+.14*sin(1.72*t),.22*cos(.91*t));
    isle.position.set(widthAt(-32)*(stack?-.35:-.195),0,-32);
    isle.scale.setScalar(stack?.52:.68);
    boat.scale.setScalar(stack?.35:Math.min(.53,.28*aspect));
    boat.rotation.z=.085*sin(1.93*t);
    boat.position.set(widthAt(-12)*(stack?.33:-.64)+.47*sin(.19*t),.045*sin(2.2*t),-12);
    clouds.position.x=6*sin(.094*t);
    birds(t);
    sky(22+t,camera);
    renderer.render(scene,camera);
  }
  return {draw,setOutfit:pip.setOutfit};
}
