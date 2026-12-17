import {Batch} from './scenery.js';

const {sin,cos,PI}=Math;
const cyan=0x4afaff,pink=0xff54c8;

// A billboard in the map camera's image plane keeps the synthwave sun round.
function sunset(b) {
  const point=(angle,side)=>[1.14+side*cos(angle)*1.92,2.36+sin(angle)*1.66,-3.24-sin(angle)*.96];
  const bands=[0xff507a,0xec3088,0xff7366,0xf13193,0xff9054,0xf62a8a,
    0xffbb53,0xfd4f87,0xffdd67,0xffbc6a,0xffee84,0xfff7a4];
  const edges=[-1,-.88,-.78,-.66,-.56,-.43,-.34,-.18,-.1,.09,.14,.45,1].map(Math.asin);
  for(let i=0;i<bands.length;i++) {
    const n=Math.ceil((edges[i+1]-edges[i])*12);
    for(let j=0;j<n;j++) {
      const h=edges[i]+(edges[i+1]-edges[i])*j/n,k=h+(edges[i+1]-edges[i])/n;
      b.quad(point(h,-1),point(h,1),point(k,1),point(k,-1),bands[i]);
    }
  }
}

function tower(b,x,z,r,h,light) {
  const wall=light===cyan?0x29318a:0x57217c;
  b.lathe(x,0,z,4,[[.6,r,wall],[h-.12,r,light],[h,r,0x8061d8]],{phase:.33});
  if(h>2.5 || r>.75){
    b.lathe(x,0,z,4,[[h,r*.65,wall],[h+.19,r*.65,0xac69fa]],{phase:.33});
    if(z<0)b.lathe(x,h,z,5,[[0,.04,0x242351],[r,.035,pink],[r+.1,.061,0xffbaba]]);
  }
  for(let side=0;side<2;side++){
    const a=.33+side*PI/2;
    const p=(u,y)=>[x+r*(cos(a)*(1-u)-sin(a)*u),y,z+.01+r*(sin(a)*(1-u)+cos(a)*u)];
    for(let i=0;i<3;i++)for(let j=0;j<(h-1.1)/.22;j++){
      const u=.07+.32*i,y=.83+j*.22;
      if(sin(i*5+j*11+x*49)>.12)b.quad(p(u,y),p(u+.2,y),p(u+.2,y+.103),p(u,y+.103),light,.75);
    }
  }
}

export function neonCity(b,group,material) {
  sunset(b);
  // Raised ring road with a contrasting light strip on each barrier.
  b.lathe(0,0,0,32,[
    [-.03,5,0x181049],[.21,4.9,0x9632fa],[.33,4.9,0x252171],[.67,4.8,0x121140],
    [.72,5,0x283890],[.95,5,cyan],[1.06,5,0x25205c],[1.06,3.95,pink],
    [1.06,3.83,0x27134f],[.72,3.83,0x3c2372],
  ],{stretch:.73});
  for(let i=0;i<32;i++){
    const p=(r,t)=>[r*cos((i+t)*PI/16),1.07,.73*r*sin((i+t)*PI/16)];
    b.quad(p(4.45,0),p(4.45,.55),p(4.55,.55),p(4.55,0),0xb3c9ff);
  }
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const p=(u,y)=>{
      const a=PI/2-.49*s+.059*i+.21*u+.092*y;
      return [5.03*cos(a),.42+y,3.67*sin(a)];
    };
    b.quad(p(0,0),p(.13,0),p(.13,.25),p(0,.25),s<0?pink:cyan);
  }
  for(const block of [
    [-3.1,-.76,.68,2.6,pink],[-2.07,-1.35,.79,3.94,cyan],[.05,-1.46,.57,2.65,pink],
    [1.15,-1,.65,2.06,cyan],[2.27,-.87,.75,2.68,pink],[3.23,-.38,.53,2.25,cyan],
    [-2.81,.57,.79,2.06,cyan],[-1.86,1.26,.5,2.62,pink],[.2,.92,.71,2.09,cyan],
    [1.14,.49,.54,2.84,pink],[2.23,.93,.82,2.16,cyan],[.99,1.77,.5,1.61,pink]
  ]) tower(b,...block);
  b.lathe(-.88,0,-.15,16,[
    [.72,.66,0x201449],[1.15,.6,pink],[1.26,.56,0x38328d],[3.2,.28,0x181748],
    [3.57,1.08,cyan],[3.74,1.08,0x291b66],[3.99,1,0x6a34b3],[4.22,.44,0x272164],
    [4.87,.115,pink],[5,.11,0x2a1e59],[5.85,.055,0xff479c],[6,.075,0xffeef3]
  ]);
  const car=new Batch();
  car.lathe(0,0,0,8,[[0,.42,0xff293e],[.15,.4,0xffc737],[.16,.28,0x132d69],[.3,.17,0x77faff]],{stretch:.53});
  const taxi=car.mesh(group,material);
  return t=>{
    const a=t*1.25;
    taxi.position.set(4.5*cos(a),1.08,3.28*sin(a));
    taxi.rotation.y=Math.atan2(-.73*cos(a),-sin(a));
  };
}

// Split each lava channel into nested bands sharing the terrain vertices.
// This avoids intersecting ribbons or depth shimmer at the rim.
function crater(b) {
  const profile=[[1.03,4.1],[1.23,3.49],[1.64,2.43],[2.34,1.56],[3.65,.62]];
  const point=(i,row)=>{
    if(i===14)i=-14;
    const [r,h]=profile[row],a=i*PI/14+.078*sin(4*row+i);
    const radius=r*(1+.068*sin(11*i+row));
    return [sin(a)*radius,h+.078*sin(i*5+row),-.45+.84*cos(a)*radius];
  };
  for(let i=-14;i<14;i++){
    const lava=[-6,-3,-1,2,5].includes(i);
    b.tri(point(i,0),point(i+1,0),[0,4.16,-.45],i%2?0xffb319:0xffd62a);
    for(let j=0;j<4;j++){
      const wall=i%2?0x9c273d:0x501a3e;
      const p=(row,f)=>{
        const a=point(i,row),d=point(i+1,row);
        return a.map((v,k)=>v+(d[k]-v)*f);
      };
      const strip=(l,r,color)=>b.quad(p(j,l),p(j,r),p(j+1,r),p(j+1,l),color);
      if(lava){
        strip(0,.23,0xff4515);
        strip(.23,.61,0xffe83f);
        strip(.61,.86,0xff6b0a);
        strip(.86,1,wall);
      }else{
        b.tri(point(i,j),point(i+1,j),point(i+1,j+1),j?wall:0xd54239,1.3);
        b.tri(point(i,j),point(i+1,j+1),point(i,j+1),wall);
      }
    }
  }
}

export function caldera(b,group,material){
  b.lathe(0,0,0,24,[[-.03,4.96,0x461d38],[.28,4.91,0xbb2735],[.64,4.7,0xff4b11],
    [.64,4.07,0xffb923],[.64,3.86,0xf33c10]],{stretch:.73});
  for(let i=0;i<28;i++){
    const a=i*PI/14,h=Math.max(.4,.9+.49*sin(i*4)+.38*cos(6*a)+.66*Math.abs(cos(a))-.62*sin(a));
    const r=.52+.11*cos(i*4),x=4.52*cos(a),z=3.24*sin(a);
    b.lathe(x,0,z,6,[
      [-.03,r,0x281936],[h-.1,r*.95,0x542144],[h,r*.85,0x81364a]
    ]);
    if(i%3===0 && Math.abs(x)>2)b.lathe(x*.8,.63,z*.8,5,[
      [0,.63,0x601e39],[.64,.42,0x8e2038],[h+.41,0,0,.22]
    ]);
  }
  crater(b);
  // A windblown ash plume behind a shower of bright cinders.
  for(let i=0;i<8;i++){
    const r=(.24+i*.044)*(i%2?.7:1.15),x=-.04*i*i,z=-.72+.23*sin(5*i);
    b.lathe(x,4.25+i*.157,z,7,[[-r,.29*r,0x9b3242],[-r*.24,r,0x551834],
      [.41*r,.92*r,0x72304e],[.86*r,.54*r,0x8f4156]]);
  }
  const sparks=new Batch();
  for(let i=0;i<19;i++)sparks.quad([-.065,0,0],[0,.144,0],[.065,0,0],[0,-.144,0],i%2?0xffeb69:0xff5611);
  const pos=sparks.mesh(group,material).geometry.attributes.position;
  return t=>{
    for(let i=0;i<19;i++){
      const u=(i/19+t*(.85+.18*cos(i)))%1;
      const x=sin(i*9)*(.5+u*2),y=4.1+u*((6+1.8*sin(i*13))*(1-u)-1);
      for(let k=i*6;k<i*6+6;k++)pos.setXYZ(k,x+sparks.points[k*3],y+sparks.points[k*3+1],-.2+.6*sin(i));
    }
    pos.needsUpdate=true;
  };
}
