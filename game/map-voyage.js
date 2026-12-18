import {Batch,cottage} from './scenery.js';
import {mill,pagoda,paper,cathedral,fanCoral} from './voyage-models.js';

const {sin,cos}=Math;

function coast(b,base,band,rim){
  const shape=Array.from({length:24},(_,i)=>1+.052*sin(i*7.84));
  b.lathe(0,0,0,24,[[0,4.95,base],[.52,4.8,band],[.82,4.73,rim],[1,4.55,rim]],{stretch:.74,shape});
}

export function windmillRidge(b,group,paint){
  coast(b,0xcf6c39,0xffc653,0x96cf24);
  cottage(b,-2.6,1,-.42,.81);
  const turn=mill(b,group,paint,.64,1,-.74,.95);
  for(const [x,z,h] of [[2.89,-.96,2.29],[3.59,-.19,1.56],[2.62,.78,1.12]]){
    b.lathe(x,1,z,7,[[0,.115,0x8c5329],[.29,.13,0x237135],[.49,.47,0x358b26],
      [h*.78,.36,0x68b71c],[h,.081,0xa6d728]]);
  }
  for(let i=0;i<4;i++){
    const z=1.24+.46*i,w=3.5-i*.4,c=[0xf82161,0xffb627,0xfff5ff,0xcb359d][i];
    for(let j=-6;j<=6;j++){
      const x=j*w/6;
      b.lathe(x,1,z,5,[[0,.11,0x408125],[.21,.15,c],[.48,.205,c]]);
    }
  }
  return turn;
}

export function lanternMarket(b,group,paint){
  coast(b,0x273778,0xda3365,0x565779);
  pagoda(b,0,1,-1,.78);
  const garland=new Batch();
  for(const side of [-1,1]){
    b.lathe(3.4*side,1,.88,7,[[0,.21,0x4e2555],[2.89,.131,0xff9e21],[3,.18,0xffed7e]]);
    for(let j=0;j<3;j++)paper(b,side*(3.37-.72*j),3.1-.35*j,.92,.79);
    for(let j=0;j<7;j++)b.lathe(side*(2.72+.79*cos(4*j)),1,-.91+.82*sin(4*j),6,[
      [0,.25,0x481d56],[.86,.39,0xff4678],[1.55+.32*sin(j),.62,0xff8bb4],[2,.35,0xffcadb]]);
  }
  for(const side of [-1,1])b.lathe(2.81*side,1,2.11,6,[[0,.089,0x34164e],[1.91,.11,0xffcf46],[2,.11,0xffcd37]]);
  for(let i=-3;i<=3;i++){
    const p=(u,d)=>[.81*u,2.05+.064*u*u+d,2.11];
    garland.quad(p(i-.5,0),p(i+.5,0),p(i+.5,.061),p(i-.5,.061),0xffba39);
    paper(garland,...p(i,-.6),.6,i%2?0xff2937:0xffce34);
  }
  const row=garland.mesh(group,paint);
  return t=>{row.rotation.z=.031*sin(2.24*t);};
}

export function coralCathedral(b,group,paint){
  coast(b,0x132d83,0x00dbd1,0x419abb);
  cathedral(b,0,1,-.78,.98);
  for(const side of [-1,1]){
    fanCoral(b,side*3.04,1,.51,1.31,0xff2363);
    fanCoral(b,side*1.69,1,1.57,.83,0xff9125);
    fanCoral(b,side*2.69,1,1.36,.83,0x720fd7);
    for(let j=0;j<3;j++){
      const h=.39+.46*sin(j*4.31)**2;
      b.lathe(side*(1.22+.36*j),1,2.21,6,[[0,.15,0xe427ab],[h,.23,0xff74c1],[h+.019,.13,0x5a3288]]);
    }
  }
  const pearls=new Batch();
  for(let i=-1;i<=1;i++)pearls.lathe(i*.58,1.27+.46*sin(2*i),2.2,8,[
    [0,.18,0x88e4fe],[.25,.3,0xefffff],[.51,.14,0xffffff]]);
  const bubbles=pearls.mesh(group,paint);
  return t=>{bubbles.position.y=.55+.41*sin(2.4*t);};
}
