import {Batch} from './scenery.js';
import {manor} from './haunt.js';
import {rocket,planet} from './orbit.js';

const {PI,sin,cos}=Math;

export function moonlitManor(b,group,material){
  const shape=Array.from({length:24},(_,i)=>1+.05*cos(7*i));
  b.lathe(0,0,0,24,[[-.04,4.96,0x1c215c],[.23,4.84,0x584094],[.85,4.39,0x302245],
    [.93,4.53,0x984269],[1.07,4.29,0x7c3a69]],{stretch:.75,shape});
  manor(b,0,1.07,-.35,.95);
  for(const side of [-1,1]){
    for(const [u,d,s] of [[3.36,-.25,1],[2.88,1.52,.66],[3.79,.97,.42]]){
      const x=side*u;
      b.lathe(x,1.05,d,6,[[0,.2*s,0x371535],[1.7*s,.12*s,0x381238]]);
      for(let i=0;i<3;i++){
        b.lathe(x+.49*(i-1)*s,1.05+s*(1.41+.45*sin(i*3+1)),d,7,[
          [0,.48*s,0xaa2642],[.66*s,.73*s,0xf24421],[1.42*s,.27*s,0xffac19],[1.59*s,.03]]);
      }
    }
    for(let j=0;j<4;j++){
      const x=side*(1.08+.38*j),z=2.18+.17*sin(j*7);
      b.lathe(x,1.05,z,9,[[0,.29,0xb53123],[.32,.38,0xff6c13],[.58,.23,0xffa524],
        [.58,.067,0x568d31],[.76,.047,0x9ac52d]]);
    }
  }
  const bats=[];
  for(const side of [-1,1]){
    const wings=new Batch();
    for(const j of [-1,1]){
      wings.tri([0,0,0],[j*.43,.52,0],[j*.98,.28,0],0x180e42);
      wings.tri([0,-.27,0],[0,.19,0],[j*.65,.18,0],0x240f4e);
    }
    const bat=wings.mesh(group,material);
    bat.position.set(side*2.46,4.93+side*.36,-.44);
    bats.push(bat);
  }
  return t=>bats.forEach((bat,i)=>{
    bat.position.x=(2.61+.54*sin(2*t+i))*(i?1:-1);
    bat.scale.y=.45+.66*cos(9*t+i);
  });
}

export function starboundStation(b,group,material){
  b.lathe(0,0,0,28,[[0,4.58,0x20376b],[.25,4.78,0x58f5ff],[.35,4.78,0x33316f],
    [.78,4.56,0x9496be],[1,4.32,0xcdcced]],{stretch:.76});
  for(const [x,z,r] of [[-2.87,1.46,.72],[-1.74,-1.54,.94],[2.79,1.15,.93],[.68,2.16,.48],[-3.55,-.35,.54]]){
    b.lathe(x,1,z,10,[[0,r,0x7973a6],[.25,.72*r,0xd7d6ee],[.25,.55*r,0x605488],[.03,.48*r,0x4f5583]]);
  }
  b.lathe(-1,1,.39,14,[[0,1.48,0x393269],[.24,1.38,0x595797],[.4,1.25,0x90faff]]);
  rocket(b,-1,1.4,.39,1.15);
  const world=new Batch();
  planet(world,0,0,0,1.27,.25);
  const saturn=world.mesh(group,material);
  return t=>saturn.position.set(2.12,3.52+.21*sin(1.8*t),-.88);
}
