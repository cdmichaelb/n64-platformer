import {Batch} from './scenery.js';
import {birthdayCake} from './cake.js';

const {PI,sin,cos}=Math;

// The party favours float on either side of the same cake seen on the course.
export function confettiCake(b,group,material) {
  const shape=Array.from({length:32},(_,i)=>1+.022*cos(i*PI));
  b.lathe(0,0,0,32,[
    [-.025,4.78,0x8b3a5d],[.16,4.88,0xffbd57],[.34,4.91,0xe33971],
    [.45,4.91,0xffdad1],[.56,4.91,0xfe709c],[.66,4.98,0xffddee],[.8,4.73,0xfff2d2]
  ],{stretch:.74,shape});
  birthdayCake(b,0,.8,-.17,1.03);
  const colors=[0xff195e,0x00d3db,0xffb00d,0x8e44e8,0xabe739];
  for(let i=0;i<36;i++){
    const a=i*PI/18;
    b.lathe(4.46*cos(a),.77,3.28*sin(a),8,[
      [0,.23,0xce6490],[.09,.22,colors[i%5]],[.21,.14,colors[i%5]]
    ]);
  }
  const balloons=[];
  for(const side of [-1,1]){
    const bunch=new Batch();
    for(const [i,[u,v,w]] of [[.4,2.65,-.15],[-.28,3.71,-.6],[-.31,2.25,.32]].entries()){
      const color=colors[i+(side>0?2:0)];
      const x=side*u;
      bunch.lathe(0,0,0,5,[[0,.033,0x793965],[v,.029,0xfff7df,x,w]]);
      bunch.lathe(x,v,w,12,[[-.19,.14,color],[-.03,.05,color],[.38,.49,color],
        [.76,.58,color],[1.09,.46,color],[1.29,.18,color]]);
      bunch.lathe(x-.21,v+.86,w+.42,7,[[0,.073,0xfffdeb],[.16,.104,0xffffff],
        [.25,.058,0xffffff]],{stretch:.64});
    }
    const bundle=bunch.mesh(group,material);
    bundle.position.set(3.79*side,.79,-.5);
    balloons.push(bundle);
  }
  return t=>balloons.forEach((bundle,i)=>bundle.rotation.z=.06*sin(t*1.8+i));
}
