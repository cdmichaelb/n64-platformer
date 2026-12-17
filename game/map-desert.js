import {palm} from './scenery.js';

const {sin,cos,PI}=Math;

// The same masonry at two scales. The visible slopes step back by a
// fraction of a block at every course, ending in a lapis and gold crown.
export function pyramid(b,x,y,z,h,rows,depth=1) {
  const corners=[[.2,.98],[-.98,.2],[-.2,-.98],[.98,-.2]];
  for(let side=0;side<4;side++) {
    const [a,c]=corners[side],[d,e]=corners[(side+1)%4];
    const p=(u,v,inset=0)=>[x+(a+u*(d-a))*h*(1-v-inset),y+v*h,z+(c+u*(e-c))*h*(1-v-inset)*depth];
    const lit=side===0||side===1;
    for(let j=0;j<rows;j++) {
      const v=.78*j/rows,w=.78*(j+1)/rows;
      const count=Math.round((1-v)*rows*.73);
      for(let i=0;i<count;i++){
        const l=i/count,r=(i+1)/count;
        const brightness=.97+.08*sin(i*67+j*17);
        b.quad(p(l,v),p(r,v),p(r,w,-.22/rows),p(l,w,-.22/rows),lit?0xffcd68:0xc96538,brightness);
      }
      b.quad(p(0,w,-.22/rows),p(1,w,-.22/rows),p(1,w),p(0,w),lit?0xffeb99:0xf89846);
    }
    for(const [lo,hi,color] of [[.78,.81,0xffa632],[.81,.85,0x116183],[.85,.88,0xffb712]]){
      b.quad(p(0,lo),p(1,lo),p(1,hi),p(0,hi),color,lit?1:.62);
    }
    b.tri(p(0,.88),p(1,.88),[x,y+h,z],lit?0xfffc9c:0xffc019);
  }
}

export function oasis(b,x,y,z,r){
  const shape=Array.from({length:21},(_,i)=>1+.12*sin(i*6*PI/21)+.04*cos(i*10*PI/21));
  b.lathe(x,y,z,21,[[0,r,0xffea92],[.009*r,.9*r,0x9befcd],
    [.014*r,.82*r,0x28d6cf],[.022*r,.64*r,0x0697ba]],{stretch:.58,shape});
  for(let i=0;i<12;i++){
    const u=x+r*.58*cos(6.53*i),v=z+r*.29*sin(17*i);
    b.tri([u-r*.11,y+.026*r,v],[u+r*.1,y+.026*r,v],[u,y+.026*r,v+.036*r],0xcafffa);
  }
}

export function sunscar(b) {
  const shape=Array.from({length:24},(_,i)=>1+.04*sin(2.1*i)+.036*cos(.83*i));
  b.lathe(0,0,0,24,[
    [-.03,4.87,0xa44a33],[.26,4.99,0xe08037],[.48,4.8,0xffb74b],
    [.62,4.84,0xffec93],[.75,4.57,0xffcb60],
  ],{stretch:.73,shape});
  pyramid(b,.24,.74,-1.03,4.88,9,.47);
  pyramid(b,-2.58,.74,-.42,2.36,6,.56);
  pyramid(b,2.81,.74,-.1,1.97,5,.56);
  oasis(b,-.26,.766,2.03,2.09);
  palm(b,-3.17,.75,1.39,.84,-.77);
  palm(b,2.88,.75,1.04,.98,.76);
  palm(b,3.26,.75,1.48,.6,.77);
  for(let i=0;i<15;i++){
    const x=(i%2?1:-1)*(2.03+.83*Math.abs(cos(12*i)));
    b.lathe(x,.75,1.63+.42*sin(7*i),6,[[0,.27,0x8a9d24],[.24,.2,0xb5cf2b],[.37,.05,0xfbe933]]);
  }
}
