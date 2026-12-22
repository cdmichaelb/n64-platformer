import * as T from 'three';
import {Batch,cloud,cottage,flock,lighthouse,palm,skiff} from './scenery.js';
import {sporelight,frostbell} from './map-wilds.js';
import {windmillRidge,lanternMarket} from './map-voyage.js';
import {canopyFalls} from './map-jungle.js';
import {caldera} from './map-skyline.js';
import {introSky} from './intro-sky.js';

const {sin,cos,PI}=Math;
export const deck=1.44;

export function surf(b,r,x=0,z=0) {
  const edge=(i,s)=>{
    const a=i*PI/24,w=r*(s+.032*sin(5*a)+.017*cos(9*a));
    return [x+w*cos(a),.024,z+w*.73*sin(a)];
  };
  for(let i=0;i<48;i++){
    for(const [s,t,c] of [[.86,1.04,0xfffee6],[1.04,1.12,0x76ffef],[1.12,1.21,0x25e1da]])
      b.quad(edge(i,s),edge(i+1,s),edge(i+1,t),edge(i,t),c);
    if(i%7<4)b.quad(edge(i,1.245),edge(i+1,1.245),edge(i+1,1.26),edge(i,1.26),0xacffff);
  }
}

export function port(b){
  surf(b,10,-10,-3);
  b.lathe(-10,0,-3,28,[[0,10,0xffc85b],[.42,9.75,0xffed9a],[.54,9,0xc06d44],
    [1,8.88,0x599524],[1.1,9.02,0x9acb25],[deck-.04,8.83,0xb6e644]],{stretch:.73});
  lighthouse(b,-8,deck-.04,-3);
  cottage(b,-12,deck-.04,-.7,1.45);
  cottage(b,-5.3,deck-.04,-5,.97);
  for(const [x,z,s] of [[-16,-3,1.66],[-14,.5,1.13],[-5.9,.34,1.29],[-3.8,-2.9,.97],[-10.1,-5,1.38]])
    palm(b,x,deck-.04,z,s,x<-8?-1.3:1.5);
  for(let i=0;i<38;i++) {
    const a=i*2.4,r=6.7+.83*sin(7*i),s=.27+.16*cos(i*8);
    b.lathe(-10+r*cos(a),deck-.04,-3+.67*r*sin(a),6,[
      [0,s,0x228648],[s,.85*s,0x57af2e],[s*1.6,.36*s,i%4?0x99d941:0xff6149]
    ]);
  }
  // Long jetty, with beveled planks, pegs and rope-wrapped bollards.
  for(let i=-6;i<45;i++){
    const x=i*.5,z=1.25+.035*sin(i*7);
    const p=(a,d,h)=>[x+a,deck+h,d*z];
    b.quad(p(0,-1,0),p(.487,-1,0),p(.487,1,0),p(0,1,0),[0xffc478,0xf6a65a,0xffb96a][(i+6)%3]);
    b.quad(p(0,1,0),p(.487,1,0),p(.487,1,-.18),p(0,1,-.18),0xb65b32);
    b.quad(p(.487,-1,0),p(.487,1,0),p(.487,1,-.18),p(.487,-1,-.18),0x7c4228);
    for(const s of [-1,1]){
      b.lathe(x+.24,deck,1.04*s,6,[[0,.035,0x884432],[.009,.036,0x854432]]);
      if(i%6===2 || i===44) {
        b.lathe(x+.24,0,1.31*s,8,[[0,.15,0x76412c],[deck-.27,.151,0xb26032],
          [deck+.15,.15,0xffd574],[deck+.31,.16,0x82432c],[deck+.44,.155,0xf5b566]]);
      }
    }
  }
  for(const x of [-2,5,12]) {
    b.lathe(x,0,-1.41,7,[[0,.11,0xb26432],[deck+.57,.11,0xefac62],[deck+3.61,.064,0xffb12a],
      [deck+3.73,.125,0xffdc51],[deck+3.86,.01,0]]);
    if(x===12)break;
    const p=(u,h=0)=>[x+u*7,deck+3.56-3.1*u*(1-u)+h,-1.41];
    for(let i=0;i<11;i++){
      b.quad(p(i/11),p((i+1)/11),p((i+1)/11,.037),p(i/11,.037),0x4a3941);
      b.tri(p((i+.1)/11),p((i+.9)/11),p((i+.35)/11,-.6),[0xf9383f,0xffce10,0x00bfa9,0xfff3cd][i%4]);
    }
  }
}

export function introSet(scene,material){
  const sky=introSky(scene);
  const morning=new T.Color(0xffdbac),day=new T.Color(0xb6f0ff);
  scene.fog=new T.FogExp2(morning,.012);
  const harbor=new Batch(),clouds=new Batch();
  port(harbor);
  harbor.mesh(scene,material);
  const updates=[];
  // Reuse the moving island models on the map at different depths so that
  // sails, trees and peaks slide past each other during the flight.
  for(const [model,x,z,scale] of [
    [windmillRidge,14,-37,2.4],[canopyFalls,46,-56,2.8],[sporelight,42,-13,1.74],
    [frostbell,66,-35,3.65],[lanternMarket,77,-8,1.65],[caldera,105,-37,3.1],
    [windmillRidge,125,-17,2.32],[canopyFalls,147,-40,3.15],[frostbell,189,-52,3.14]
  ]){
    const b=new Batch(),island=new T.Group();
    surf(b,5);
    const animate=model(b,island,material);
    if(animate)updates.push(animate);
    b.mesh(island,material);
    island.position.set(x,0,z);
    island.scale.setScalar(scale);
    scene.add(island);
  }
  for(const [x,z,s] of [[-15,9,1.35],[4,-10,.8],[28,-18,.94],[53,-24,1.4],[63,-4,1.1],[96,-12,1.4]]){
    const b=new Batch();
    skiff(b,x%2?0xf73341:0xff9814);
    const boat=b.mesh(scene,material);
    boat.scale.setScalar(s);
    updates.push(t=>{
      boat.position.set(x+2*cos(t*.3+x),.038*sin(t*2+x),z);
      boat.rotation.z=.07*sin(t*1.64+x);
    });
  }
  for(const x of [-19,12,53,108,147])updates.push(flock(scene,material,x,x<20?6:16,-9));
  for(let i=0;i<34;i++){
    const a=i*2.4;
    cloud(clouds,98*cos(a),6+(i%3)*14+5*sin(3*i),98*sin(a),.56+.52*(1+cos(i)),()=>.45+.38*sin(i*7));
  }
  const bank=clouds.mesh(scene,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));
  const peach=new T.Color(0xffc2b5),white=new T.Color(0xffffff);
  const sun=new T.DirectionalLight(0xffedce,2.18);
  sun.position.set(-3,7,5);
  scene.add(sun,new T.HemisphereLight(0xfff4e3,0xb9d8ff,1.92));
  return (t,camera)=>{
    sky(t,camera);
    const mix=T.MathUtils.smoothstep(t,1,14);
    bank.position.set(camera.position.x*.85,0,0);
    bank.material.color.lerpColors(peach,white,mix);
    scene.fog.color.lerpColors(morning,day,mix);
    scene.fog.density=.022-.009*T.MathUtils.smoothstep(t,12,19);
    for(const animate of updates)animate(t);
  };
}
