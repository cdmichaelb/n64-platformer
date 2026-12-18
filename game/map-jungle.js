import {Batch,palm} from './scenery.js';
import {canopyTemple} from './jungle.js';

const {sin,cos,PI}=Math;

// The guardian feeds a pool which spills over the front of the island.
export function canopyFalls(b,group,material) {
  const shape=Array.from({length:26},(_,i)=>1+.053*sin(1.7*i)+.046*cos(2.5*i));
  b.lathe(0,0,0,26,[
    [-.05,4.94,0x3b685e],[.35,4.89,0x769574],[.46,4.74,0x26584e],
    [.81,4.64,0x208643],[.94,4.72,0x94d635],[1.05,4.46,0x50b52c],
  ],{stretch:.73,shape});
  b.lathe(0,1.06,-.79,16,[[0,3.87,0x305f58],[.49,3.66,0x407b52],
    [.65,3.71,0x80c735],[.78,3.53,0x459e37]],{stretch:.51});
  canopyTemple(b,0,1.84,-.86,1.13);
  b.lathe(0,1.06,1.97,22,[[0,2.3,0x1f7762],[.05,2.12,0x70ffdb],
    [.08,1.92,0x0accd0],[.1,1.62,0x0186b8]],{stretch:.57});

  for(const side of [-1,1]) {
    palm(b,side*2.87,1.11,-.89,side<0?1.31:1.07,.46*side);
    palm(b,side*3.28,1.06,.84,.82,.48*side);
    for(let i=0;i<18;i++){
      const a=i*.34,x=side*(2.72+.86*cos(a)),z=1.22+sin(a),h=.55+.35*cos(7*i);
      b.lathe(x,1.04,z,6,[[0,.53,0x156643],[h*.64,.46,0x29a54b],[h,.28,0x77cc28]]);
      if(i%3===1) b.lathe(x,1.04+h,z,5,[[0,.07,0xff356a],[.19,.24,0xff8fb5],[.26,.12,0xffed84]]);
    }
  }
  const froth=[];
  function waterfall(y,z,bottom,depth,width) {
    const at=(x,u)=>[width*x*(1+.38*u),y-(y-bottom)*u*u,z+u*depth];
    const bands=[0x11adcd,0x6bfff9,0x23def3,0x06b7ea,0x52f7ff,0xcefefa];
    for(let i=0;i<6;i++){
      const l=i/3-1,r=(i+1)/3-1;
      for(let j=0;j<7;j++){
        const u=j/7,v=(j+1)/7;
        b.quad(at(l,u),at(r,u),at(r,v),at(l,v),bands[i]);
      }
    }
    const foam=new Batch();
    for(let i=-5;i<=5;i++){
      const x=i*.29*width,h=.26+.085*sin(i*8);
      foam.lathe(x,0,.21*sin(i*3.6),7,[[0,.29,0x6bf8fe],[h*.7,.23,0xceffff],[h,.15,0xffffff]]);
    }
    const splash=foam.mesh(group,material);
    splash.position.set(0,bottom,z+depth);
    froth.push(splash);
  }
  waterfall(3.64,.32,1.18,1.39,.53);
  waterfall(1.18,2.59,.035,1.43,.63);
  return t=>froth.forEach((obj,i)=>obj.scale.y=1+.28*sin(7*t+i*2));
}
