import * as T from 'three';
import {Batch} from './islands.js';
import {createProps} from './props.js';

const {sin,cos,PI}=Math;
const block=new T.BoxGeometry(), shard=new T.OctahedronGeometry();
const capstone=new T.ConeGeometry(.53,.65,4);
const lapis=0x14346e, turquoise=0x00c8c6, gold=0xffbb20, light=0xffea80;
const tile=(b,color,x,y,z,w,h,d,angle=0)=>b.add(block,color,x,y,z,w,h,d,0,0,angle);

// Each face of the retaining wall is a set of fitted slabs with a darker
// mortar bed behind it. Stop the courses well below the fall line.
function wall(b,{left,right,top,mat},index) {
  const sand=mat==='sand', x=(left+right)/2, width=right-left;
  const face=sand?[0xdf8038,0xd27539,0xea9044,0xcd6b36]:[0xc5643d,0xd87b47,0xc97549,0xe78d55];
  tile(b,0x813d2c,x,(top-7)/2,0,width-.16,top+6,3.26);
  let y=top-(sand?.44:.73);
  for(let row=0;y>-6;row++) {
    const h=sand?.67+.23*sin(row*4.3):.87;
    const n=Math.ceil(width/(sand?3.9:2.25))+(row%2);
    for(let j=0;j<n;j++){
      const s=sin(143*j+index+17*row);
      tile(b,face[(row*7+3*j+index)%4],left+(j+.5)*width/n,y-h/2,0,
        width/n-.022,h-.022,3.48+.11*s);
    }
    y-=h;
  }
  if(sand){
    tile(b,0xf5a73b,x,top-.37,0,width,.23,3.62);
    tile(b,0xffda76,x,top-.14,0,width,.28,3.74);
    // The wind has blown uneven scoops of sand over the lip.
    const edge=u=>[u,top-.46-.112*sin(1.67*u)-.042*cos(4*u),1.828];
    const n=Math.ceil(width*3);
    for(let j=0;j<n;j++){
      const a=left+width*j/n,d=left+width*(j+1)/n,u=(a+d)/2;
      b.tri(0xffce5c,[a,top-.278,1.872],[d,top-.278,1.872],edge(a));
      b.tri(0xffce5c,edge(a),[d,top-.278,1.872],edge(d));
      tile(b,j%2?0xf1a644:0xfff29d,u,top+.003,1.48*sin(35*j),.18+.09*sin(j),.008,.08);
    }
  } else {
    tile(b,0x6f342e,x,top-.65,0,width-.04,.21,3.57);
    tile(b,lapis,x,top-.39,0,width,.44,3.68);
    for(const h of [.21,.577])tile(b,gold,x,top-h,0,width,.067,3.7);
    const n=Math.round(width/.52);
    for(let j=0;j<n;j++){
      const u=left+(j+.5)*width/n;
      tile(b,j%3?turquoise:light,u,top-.387,1.848,.19,.19,.028,PI/4);
    }
    for(let j=0;j<Math.ceil(width/1.5);j++){
      const w=width/Math.ceil(width/1.5);
      tile(b,j%3?0xffcd73:0xffde8e,left+w*(j+.5),top-.09,0,w-.014,.18,3.82);
    }
    // A gilded winged sun in a blue cartouche below each temple landing.
    tile(b,lapis,x,top-1.1,1.81,1.05,1.05,.12,PI/4);
    for(const side of [-1,1])for(let j=0;j<4;j++){
      const w=Math.min(width*.34,1.68)-j*.26;
      tile(b,[gold,lapis,turquoise,lapis][j],x+side*(w/2+.29),top-.84-j*.143,1.83,w,.126,.11,side*.086);
    }
    for(const [r,z,c] of [[.46,1.88,gold],[.335,1.94,0xe34b23],[.257,1.966,0xff8b1c]])
      b.rod(c,[x,top-1.12,z],[x,top-1.12,z+.06],r,1,14);
  }
}

function obelisk(b,x,y,h) {
  const z=-1.26;
  tile(b,lapis,x,y+.19,z,1.24,.38,1.21);
  tile(b,gold,x,y+.406,z,1.08,.095,1.07);
  tile(b,0xe3964d,x,y+.45+(h-1.13)/2,z,.83,h-1.13,.83);
  tile(b,lapis,x,y+h-.51,z,.69,.38,.69);
  tile(b,turquoise,x,y+h-.51,z,.72,.114,.72);
  b.add(capstone,gold,x,y+h,z,1,1,1,0,PI*.25);
  for(let j=0;j<h-1.6;j++){
    const v=y+1.03+j;
    tile(b,0x803724,x,v,-.831,.28,.28,.042,PI*.25);
    tile(b,light,x,v,-.802,.148,.148,.043,PI*.25);
    tile(b,0x8a4427,x,v-.3,-.827,.356,.06,.04);
  }
}

function pottery(b,x,y,s) {
  const z=-1.23,profile=[[0,.23,0x9b3732],[.15,.34,0xc95729],[.54,.46,lapis],
    [.63,.46,turquoise],[.72,.425,0xdb612f],[.91,.235,lapis],[1,.22,gold],[1.09,.31,0]];
  for(let i=1;i<profile.length;i++){
    const [h,r,c]=profile[i-1],[next,r2]=profile[i];
    b.rod(c,[x,y+s*h,z],[x,y+s*next,z],s*r,r2/r,10);
  }
  for(let i=0;i<8;i++){
    const u=2.4*i;
    b.add(shard,i%2?0x88bf25:0x15834a,x+s*.33*cos(u),y+1.22*s,z+s*.26*sin(u),
      .134*s,s*(.54+.19*sin(i*3.4)),.147*s,.76*sin(u),0,-cos(u));
  }
}

// Spiralling ribbons mark the actual lift volume. Leave a gap at the front
// for the chevrons and shrink the funnel after it launches the player.
function whirlwind(scene,point) {
  const b=new Batch(),arrows=new Batch();
  for(let j=0;j<3;j++){
    const edge=(i,v)=>{
      const u=i/36,a=2*PI*(j/3+.94*u),r=.22+.71*u;
      return [r*cos(a),2.02*u-1.02+v,r*sin(a)];
    };
    for(let i=0;i<36;i++)for(const [v,w,c] of [[0,.184,0x008fb6],[.184,.234,0x62fffb]]){
      b.tri(c,edge(i,v),edge(i+1,v),edge(i+1,w));
      b.tri(c,edge(i,v),edge(i+1,w),edge(i,w));
    }
  }
  for(const s of [-1,1])for(const y of [-.19,.12]){
    tile(arrows,lapis,.18*s,y,.84,.58,.24,.07,-s*.62);
    tile(arrows,0xf6ffff,.18*s,y,.89,.5,.13,.055,-s*.62);
  }
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const swirl=b.build(scene,paint),up=arrows.build(scene,paint);
  for(const obj of [swirl,up]){
    obj.position.set(point.x,point.y,0);
    obj.castShadow=false;
  }
  return (t,run,reduced)=>{
    const near=Math.abs(point.x-run.player.x)<26;
    const used=run.spentSpores.has(point);
    swirl.visible=near;
    up.visible=near && !used;
    if(!near)return;
    swirl.scale.setScalar(used?.34:1);
    swirl.rotation.y=reduced?0:t*5.8;
    up.position.y=point.y+(reduced?0:.1*sin(t*5));
  };
}

export function createRuins(scene,stage) {
  const props=createProps(scene,stage);
  const lifts=stage.spores.map(point=>whirlwind(scene,point));
  stage.spans.forEach((span,i)=>{
    const b=new Batch(),{left,right,top}=span;
    wall(b,span,i);
    const flag=stage.flags.find(x=>x>=left && x<=right);
    if(flag || right>stage.finish){
      const x=flag || stage.finish;
      for(const side of [-1,1])obelisk(b,x+side*(flag?2.9:4.26),top,flag?3.85:6.25);
    } else if(i===0){
      obelisk(b,-4.3,top,4.54);
      pottery(b,-2.95,top,1.25);
      pottery(b,5.3,top,.78);
    } else if(i%3!==1){
      pottery(b,left+1.52,top,.62+.24*cos(i));
      if(i%2)pottery(b,left+2.25,top,.47);
    }
    b.build(scene);
  });
  return (t,run,reduced)=>{
    props(t,run);
    for(const animate of lifts)animate(t,run,reduced);
  };
}
