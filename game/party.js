import * as T from 'three';
import {Batch} from './scenery.js';

const {sin,cos,PI}=Math;
const ink=0x361544,cream=0xfffee1;
const rainbow=[0xff275f,0xff8a1f,0xffdc2e,0x89e333,0x00e1e6,0x8e51ff];

// Use folded strips for the air and deck arrows. The dark outline keeps
// them readable in front of both the pale icing and chocolate layers.
function arrows(b,x,y,z,size,forward=false){
  for(const side of [-1,1])for(const fg of [false,true]){
    const v=fg?.8:1;
    const at=(u,h)=>{
      u*=side*size;
      h*=size;
      const depth=z+(fg?.012:0);
      return forward?[x+h,y+u,depth]:[x+u,y+h,depth];
    };
    const top=fg?.106:.2,base=fg?-.04:-.15;
    b.quad(at(0,top),at(.42*v,top-.26*v),at(.42*v,base-.26*v),at(0,base),fg?cream:ink);
  }
}

function balloon(){
  const b=new Batch();
  // A curling ribbon and a little tied neck beneath the latex.
  const tail=(u,dx)=>[.121*sin(7*u)+dx,-.8-.88*u,.04*cos(7*u)];
  for(let i=0;i<16;i++){
    const u=i/16,v=(i+1)/16;
    b.quad(tail(u,-.031),tail(u,.031),tail(v,.031),tail(v,-.031),i%8<4?ink:0x7868ff);
  }
  b.lathe(0,0,0,20,[[-.91,.145,0x006a84],[-.73,.06,0x004784],[-.46,.47,0x008fd0],
    [-.15,.67,0x00bee7],[.22,.69,0x02e0da],[.5,.59,0x3efde4],[.68,.37,0x8effe8],[.75,.06,0x87fff4]]);
  b.lathe(-.32,.29,.506,8,[[0,.055,0xfffffb],[.1,.103,0xfffffb,.024,-.048],[.2,.014,cream,.101,-.1]]);
  for(const y of [.18,-.118])arrows(b,0,y,.7,.92);
  return b;
}

function jelly(){
  const b=new Batch();
  const shape=Array.from({length:24},(_,i)=>i%2?.9:1);
  b.lathe(0,0,0,24,[[0,.75,ink],[.095,.79,0xad0c57],[.18,.78,0xf92156],
    [.36,.66,0xff5488],[.41,.634,cream],[.48,.61,0xff942a],[.54,.58,0xffdd1c],[.586,.5,0xfff76b]],{shape});
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    b.lathe(.69*cos(a),.245,.69*sin(a),6,[[0,.06,cream],[.085,.03,cream]]);
  }
  return b;
}

function candyLane(){
  const b=new Batch();
  const l=-2.15,r=.85;
  b.quad([l,.021,1.98],[r,.021,1.98],[r,-.76,1.98],[l,-.76,1.98],ink);
  for(let i=0;i<6;i++){
    const a=1.98-i*.66,c=a-.66;
    b.quad([l,.032,a],[r,.032,a],[r,.032,c],[l,.032,c],rainbow[i]);
    const y=-i*.112;
    b.quad([l,y,1.99],[r,y,1.99],[r,y-.113,1.99],[l,y-.113,1.99],rainbow[i]);
  }
  for(let i=0;i<3;i++){
    const x=l+.56+i*.98;
    arrows(b,x,-.34,2.003,.795,true);
    for(const side of [-1,1]){
      const p=(j,k)=>[x+j-k*.76,.065,k*side*1.58];
      b.quad(p(.04,0),p(.59,0),p(.59,1),p(.04,1),ink);
      const q=(j,k)=>[x+j-k*.76,.078,k*side*1.58];
      b.quad(q(.18,0),q(.44,0),q(.44,.89),q(.18,.89),cream);
    }
  }
  return b;
}

export function createParty(scene,stage){
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const model=balloon().mesh(scene,material);
  const pad=jelly().mesh(scene,material);
  const lane=candyLane().mesh(scene,material);
  const up=new Batch();
  for(const h of [0,.28])arrows(up,0,h,0,.89);
  const marker=up.mesh(scene,material);
  function place(base,i,x,y,z=0){
    const obj=i?base.clone():base;
    if(i)scene.add(obj);
    obj.position.set(x,y,z);
    return obj;
  }
  const lifts=stage.spores.map((point,i)=>({point,body:place(model,i,point.x,point.y)}));
  const pads=stage.springs.map((x,i)=>{
    const y=stage.floorAt(x).top;
    return {x,y,body:place(pad,i,x,y),arrow:place(marker,i,x,y+1,.07),last:-Infinity};
  });
  stage.boosts.forEach((x,i)=>place(lane,i,x,stage.floorAt(x).top));
  return (time,run,reduced,camera)=>{
    const p=run.player;
    for(const {point,body} of lifts){
      body.visible=Math.abs(p.x-point.x)<26 && !run.spentSpores.has(point);
      if(!body.visible)continue;
      const t=reduced?0:time*3.4+point.x;
      body.position.y=point.y+.084*sin(t);
      body.lookAt(camera.position);
      body.rotateZ(.104*sin(.81*t));
    }
    for(const pad of pads){
      const {x,y,body,arrow}=pad;
      if(Math.abs(p.x-x)>24)continue;
      if(p.vy>15 && Math.abs(p.x-x)<1.85 && Math.abs(p.y-y)<2.65 && time-pad.last>.6)pad.last=time;
      const age=time-pad.last;
      const bounce=(!reduced && age<.65)?.58*Math.exp(-6*age)*sin(27*age):0;
      body.scale.set(1-bounce*.4,1+bounce,1-bounce*.4);
      arrow.visible=age>.39;
      arrow.position.y=y+1+(reduced?0:.07*sin(time*5+x));
    }
  };
}
