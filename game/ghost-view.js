import * as T from 'three';
import {createHero} from './hero.js';

// Join recent airborne positions with a tapered thread. Tie the bows by
// distance so a dash stretches the arc without stretching the decorations.
function kiteTail(actors){
  const life=.7,rate=40,path=[];
  const shape=new T.BufferGeometry();
  const count=(Math.ceil(life*rate)+1)*18; // two triangles each for edging, thread and bow
  const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const color=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  shape.setAttribute('position',pos);
  shape.setAttribute('color',color);
  const tail=new T.Mesh(shape,new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,forceSinglePass:true,
  }));
  tail.name='Ghost kite tail';
  tail.frustumCulled=false;
  tail.renderOrder=-3;
  actors.add(tail);
  let landed=false,index;
  const ink=[.012,.11,.23],thread=[.35,1,1],gold=[1,.79,.14];
  function point(x,y,alpha,tint){
    pos.setXYZ(index,x,y,-1.15);
    color.setXYZW(index,tint[0],tint[1],tint[2],alpha);
    index++;
  }
  return p=>{
    tail.visible=false;
    if(!p){path.length=0;return;}
    if(landed && !p.grounded)path.length=0;
    landed=p.grounded;
    while(path.length && p.time-path[0].time>life)path.shift();
    const last=path.at(-1);
    if(!p.grounded && (!last || p.time-last.time>=1/rate)){
      const distance=last?last.distance+Math.hypot(p.x-last.x,p.y+.76-last.y):0;
      path.push({x:p.x,y:p.y+.76,time:p.time,distance});
    }
    if(path.length<2)return;
    index=0;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],length=b.distance-a.distance;
      if(!length)continue;
      const u=(b.x-a.x)/length,v=(b.y-a.y)/length;
      const fade=1-(p.time-b.time)/life;
      // A fine blue edge keeps the thread readable against bright skies.
      for(const tint of [ink,thread]){
        const w=(tint===ink ? .059 : .034)*Math.sqrt(fade);
        point(a.x-v*w,a.y+u*w,fade,tint);
        point(a.x+v*w,a.y-u*w,fade,tint);
        point(b.x-v*w,b.y+u*w,fade,tint);
        point(b.x-v*w,b.y+u*w,fade,tint);
        point(a.x+v*w,a.y-u*w,fade,tint);
        point(b.x+v*w,b.y-u*w,fade,tint);
      }
      if(Math.floor(a.distance/1.42)!==Math.floor(b.distance/1.42)){
        for(const s of [-.16,.16]){
          point(b.x,b.y,fade,gold);
          point(b.x-v*s-u*.1,b.y+u*s-v*.1,fade,gold);
          point(b.x-v*s+u*.1,b.y+u*s+v*.1,fade,gold);
        }
      }
    }
    shape.setDrawRange(0,index);
    pos.needsUpdate=color.needsUpdate=true;
    tail.material.opacity=p.opacity;
    tail.visible=true;
  };
}

export function createGhostView(actors){
  let hero,material,mask,tail,scarf,segment,time;
  return (dt,p,reduced)=>{
    if(!p || !p.opacity){
      if(hero?.root.visible){
        hero.root.visible=false;
        tail(null);
      }
      return;
    }
    if(!hero){
      hero=createHero();
      hero.root.name='Race ghost';
      actors.add(hero.root);
      tail=kiteTail(actors);
      mask=new T.MeshBasicMaterial({transparent:true,colorWrite:false});
    }
    if(!material || scarf!==p.scarf){
      scarf=p.scarf;
      hero.setOutfit({scarf});
      // Draw only the outer surface. Otherwise transparent eyes, joints and
      // clothing stack into opaque patches. Reuse each part's animated mesh.
      for(const part of hero.root.getObjectsByProperty('castShadow',true)){
        part.castShadow=false;
        material=part.material;
        part.renderOrder=-1;
        const depth=new T.Mesh(part.geometry,mask);
        depth.frustumCulled=part.frustumCulled;
        depth.renderOrder=-2;
        part.add(depth);
      }
      material.transparent=true;
      material.depthWrite=false;
      material.color.setHex(0xbcefff);
      material.emissive.setHex(0x123766);
    }
    if(segment!==p.segment || p.time<time)tail(null);
    segment=p.segment;
    time=p.time;
    material.opacity=.62*p.opacity;
    hero.root.visible=true;
    hero.root.position.set(p.x,p.y,-.95);
    hero.update(dt,p);
    tail(reduced?null:p);
  };
}
