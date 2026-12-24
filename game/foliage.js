import {DynamicDrawUsage} from 'three';
import {clamp01} from './stage.js';

const {sin,cos,abs}=Math;

// Keep each clump in its platform's triangle batch, including the shadow
// pass. Only the ranges belonging to plants need to move.
export function plantBed(vertices,{left,right,top}){
  const plants=[];
  function grow(x,draw,flex=1){
    const start=vertices.length;
    draw();
    plants.push({x,start,end:vertices.length,flex,angle:0,speed:0});
  }
  function bind(mesh){
    if(!plants.length)return;
    const pos=mesh.geometry.attributes.position.setUsage(DynamicDrawUsage);
    for(const plant of plants)plant.rest=pos.array.slice(plant.start,plant.end);
    vertices=null;
    let last,previous,vy=0,active=false;
    return (t,run,reduced)=>{
      const p=run.player;
      const moving=!reduced && p.x>left-21 && p.x<right+21;
      if(!moving && !active)return;
      const reset=!active || !moving || previous!==p || t-last>.25;
      const dt=reset?0:t-last;
      const impact=!reset && p.grounded?clamp01(-vy/14):0;
      last=t;
      previous=p;
      vy=p.vy;
      active=moving;
      // Exact damped spring step. A fast pass leans the stems in the
      // direction of travel, a landing fans them out from both boots.
      const decay=Math.exp(-10*dt),c=cos(19*dt),s=sin(19*dt);
      const near=run.wait>0 || run.cheats.active('invisible')?0:clamp01(1-abs(p.y-top)/1.35);
      const push=Math.min(1,Math.max(-1,p.vx/12));
      for(const plant of plants){
        const {x,start,rest,flex}=plant;
        const d=x-p.x,reach=near*clamp01(1-abs(d)/1.8);
        const breeze=.069*sin(2.6*t-x*1.38)+.036*sin(4.4*t+x*.76);
        const target=moving?flex*(breeze+push*reach*.99):0;
        if(reset){
          plant.angle=target;
          plant.speed=0;
        }else{
          const u=plant.angle-target;
          const v=plant.speed+impact*reach*Math.sign(d)*flex*24;
          plant.angle=target+decay*(u*c+(v+10*u)*s/19);
          plant.speed=decay*(v*c-(10*v+461*u)*s/19);
        }
        const angle=Math.min(1.18,Math.max(-1.18,plant.angle));
        const dx=sin(angle),dy=cos(angle);
        for(let i=0;i<rest.length;i+=3){
          const h=Math.max(0,rest[i+1]-top);
          pos.array[start+i]=rest[i]+dx*h;
          pos.array[start+i+1]=rest[i+1]+(dy-1)*h;
        }
      }
      const first=plants[0].start;
      pos.clearUpdateRanges();
      pos.addUpdateRange(first,plants.at(-1).end-first);
      pos.needsUpdate=true;
    };
  }
  return {grow,bind};
}

// Short folded blades on the inside of the flower borders. Keep the rims
// clear so the last step before a jump is easy to judge.
export function grass(bed,span,tri){
  const {left,right,top:y}=span;
  for(let x=left+.66;x<right-.52;x+=1.28+.41*sin(x*4)){
    const z=sin(7*x)>.13?.82:-.79;
    bed.grow(x,()=>{
      for(let i=-2;i<=2;i++){
        const h=.29+.082*cos(7*i+4*x)-.049*abs(i);
        const a=x+i*.063,tip=[a+.08*i,y+h,z-.12*sin(i+x)];
        const fold=[a+.027*i,y+h*.46,z+.041];
        tri(0x37882a,[a-.047,y,z],fold,tip);
        tri(i%2?0x83c728:0xb1de38,tip,fold,[a+.047,y,z]);
        tri(0x518d21,[a-.047,y,z],[a+.047,y,z],fold);
      }
    },1.23);
  }
}
