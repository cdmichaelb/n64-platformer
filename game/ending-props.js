import * as T from 'three';
import {Batch as Model} from './islands.js';
import {Batch} from './scenery.js';
import {ghost,jellyfish,bee,beeWings} from './night-lifts.js';

const {cos,sin,PI}=Math;
const ink=0x182344,cream=0xfff3d1,orange=0xff9517,red=0xf32a36,sea=0x08acb9;
const box=new T.BoxGeometry(),oval=new T.IcosahedronGeometry(1,1);

// Keep Pip's usual little smile at rest. The corners stay put as the
// mouth opens from the center of the muzzle.
export function speakingMouth(head){
  const mouth=new T.Group();
  const opening=new T.Mesh(oval,new T.MeshBasicMaterial({color:0x301833}));
  const tongue=new T.Mesh(oval,new T.MeshBasicMaterial({color:0xfb6967}));
  opening.position.y=-.022;
  opening.scale.set(.083,.044,.021);
  tongue.position.set(0,-.047,.018);
  tongue.scale.set(.05,.014,.007);
  mouth.add(opening,tongue);
  mouth.name='Pip speaking';
  mouth.position.set(0,-.213,.445);
  head.add(mouth);
  return level=>{
    mouth.visible=level>.06;
    mouth.scale.set(.72+level*.28,level,1);
  };
}

// Gale's yellow receiver, down to the slanted antenna on the radio icon.
export function receiver(){
  const root=new T.Group(),b=new Model();
  root.name='Gale';
  b.add(box,ink,0,.265,0,.82,.49,.33);
  b.add(box,orange,0,.29,.015,.855,.46,.35);
  b.add(box,0xffcb22,0,.293,.05,.79,.505,.32);
  b.add(box,cream,0,.289,.206,.763,.414,.034);
  for(const side of [-1,1])b.add(box,ink,side*.307,.036,0,.13,.072,.29);
  b.rod(ink,[-.29,.535,0],[.126,.875,0],.017);
  b.rod(cream,[.125,.874,0],[.323,1.037,0],.011);
  b.add(oval,red,.32,1.04,0,.037,.037,.037);
  b.rod(ink,[.26,.53,0],[.26,.62,0],.069);
  const dial=(color,x,y,z,r)=>b.rod(color,[x,y,z],[x,y,z+.026],r,1,18);
  dial(ink,-.154,.285,.218,.176);
  dial(0x075675,-.154,.285,.246,.128);
  dial(ink,-.154,.285,.273,.088);
  b.add(box,ink,.188,.397,.226,.258,.095,.031);
  b.add(box,sea,.188,.397,.244,.224,.058,.018);
  for(let j=0;j<3;j++)b.add(box,ink,.188,.29-j*.057,.228,.25,.023,.026);
  b.build(root);
  const lamp=new T.Mesh(oval,new T.MeshBasicMaterial({color:0x67feff}));
  const needle=new T.Mesh(box,new T.MeshBasicMaterial({color:red}));
  needle.scale.set(.021,.084,.021);
  needle.position.set(.243,.397,.256);
  lamp.position.set(-.154,.285,.3);
  root.add(lamp,needle);
  return {root,signal(level){
    needle.position.x=.243-.135*level;
    lamp.scale.setScalar(.038+.043*level);
    lamp.material.color.setHex(level>.12?0xbafffb:0x00a5be);
  }};
}

// A crate on the jetty, set for supper. Wisps shrink as they cool.
export function supper(parent){
  const table=new Model();
  table.add(box,0x823720,0,.276,0,1.53,.55,.91);
  for(let i=0;i<6;i++)table.add(box,i%2?0xb7642d:0xca783b,(i-2.5)*.25,.27,.453,.235,.5,.022);
  for(const y of [.06,.516])table.add(box,0xf19a46,0,y,0,1.61,.12,.98);
  table.add(box,red,-.34,.58,0,.67,.028,.994);
  table.add(box,red,-.34,.395,.499,.67,.4,.025);
  for(let j=0;j<5;j++)for(let i=0;i<3;i++){
    if((i+j)%2===0)table.add(box,cream,-.34+.132*(j-2),.524-i*.131,.517,.133,.131,.019);
  }
  table.rod(cream,[-.34,.59,0],[-.34,.64,0],.29);
  table.rod(0x1265ae,[-.34,.63,0],[-.34,.827,0],.132,1.99,16);
  table.rod(cream,[-.34,.816,0],[-.34,.877,0],.272,1,16);
  table.rod(0xf75219,[-.34,.873,0],[-.34,.881,0],.234,1,16);
  table.rod(0xb56439,[-.46,.856,0],[-.689,1.11,-.05],.026);
  for(let j=0;j<5;j++)table.add(oval,j%2?0x509129:0xffef98,-.34+cos(j*3.7)*.144,.886,sin(j*3.7)*.14,.046,.012,.033);
  table.build(parent);
  const steam=Array.from({length:12},()=>{
    const puff=new T.Mesh(oval,new T.MeshBasicMaterial({color:0xfff4bd,transparent:true,depthWrite:false,opacity:.21}));
    parent.add(puff);
    return puff;
  });
  return t=>steam.forEach((puff,i)=>{
    const u=(t*.68+i/12)%1;
    puff.position.set(-.34+.11*sin(i*4.7)+u*.096*sin(4*t-7*u),.91+u*.62,.03*cos(i*2.4));
    puff.scale.setScalar(.092*sin(PI*u));
    puff.material.opacity=.18*(1-u);
  });
}

function gull(parent){
  const root=new T.Group(),b=new Model();
  root.name='Bellwind gull';
  parent.add(root);
  b.add(oval,cream,0,.28,0,.313,.228,.222);
  b.add(oval,0xfff9e5,-.22,.49,0,.218,.206,.198);
  b.add(oval,orange,-.42,.461,0,.155,.067,.082);
  for(const s of [-1,1]){
    b.add(oval,ink,-.279,.53,s*.166,.045,.054,.035);
    b.add(oval,0xffffff,-.294,.55,s*.193,.014,.013,.013);
    b.add(oval,0x9cc4ea,.102,.315,.183*s,.29,.125,.069,0,0,-.23);
    b.add(oval,ink,.307,.265,.169*s,.145,.074,.043,0,0,-.31);
    b.add(oval,orange,-.067,.045,s*.094,.127,.05,.053);
  }
  b.build(root);
  return root;
}

// The lifts appear without their gameplay arrows. The ghost peeks over
// the rail, the jellyfish pulses up and down, the bee hovers beside Pip.
function passengers(boat,material){
  function lift(draw,name){
    const b=new Batch();
    draw(b);
    const actor=b.mesh(boat,material);
    actor.name=name;
    return actor;
  }
  const bird=gull(boat),spirit=lift(ghost,'Manor ghost');
  const jelly=lift(jellyfish,'Reef jellyfish'),bumble=lift(bee,'Picnic bee');
  beeWings(bumble,material);
  const visitors=[bird,spirit,jelly,bumble];
  const cast=[bird,bird,bird,bird,spirit,bird,jelly,bumble];
  return (t,index,u)=>{
    const rider=cast[index];
    for(const visitor of visitors)visitor.visible=visitor===rider;
    const enter=index>0 && cast[index-1]!==rider?u:1;
    const leave=index<cast.length-1 && cast[index+1]!==rider?1-u:1;
    const boarding=T.MathUtils.smoothstep(Math.min(enter,leave),0,.13);
    const bob=sin(t*3.7),pulse=sin(4.7*t);
    const y=rider===bird?.702+.39*Math.max(0,bob)**3:1.49+.16*bob;
    rider.position.set(1.25+(rider===bird?0:.14*cos(2.7*t)),y-1.6*(1-boarding),.14);
    rider.rotation.set(0,rider===bird?.36*cos(t*1.5):-.31+.27*cos(t*2),.17*bob);
    if(rider===bird)return;
    rider.scale.setScalar(rider===bumble?.36:.535);
    if(rider===jelly){
      rider.scale.x*=1+.117*pulse;
      rider.scale.y*=1-.15*pulse;
    }else if(rider===bumble){
      for(const wing of rider.children)wing.rotation.z=Math.sign(wing.position.x)*.49*sin(t*25);
    }
  };
}

// The little ferry carries the cast through the closing credits.
export function ferry(parent,material){
  const boat=new T.Group(),b=new Batch(),detail=new Model();
  parent.add(boat);
  b.lathe(0,0,0,24,[[-.29,1.81,ink],[.09,2.11,red],[.29,2.23,cream],
    [.44,2.3,sea],[.55,2.34,ink],[.6,2.35,0xf6a249],[.69,2.39,0xffc472]],{stretch:.407});
  for(let j=-3;j<=3;j++){
    const x=j*.45,z=.92*Math.sqrt(1-(x/2.31)**2);
    detail.rod(ink,[x,.362,z-.054],[x,.362,z+.021],.102);
    detail.rod(0x65eaff,[x,.362,z+.021],[x,.362,z+.042],.069);
  }
  for(const x of [-1.68,1.68]){
    detail.rod(ink,[x,.67,.04],[x,.99,.04],.063);
    detail.rod(cream,[x,.93,.04],[x,1.045,.04],.084);
    const at=a=>[x+.216*cos(a),.521+.221*sin(a),.656];
    for(let i=0;i<24;i++)detail.rod(i%6<2?red:cream,at(i*PI/12),at((i+1)*PI/12),.066);
  }
  b.mesh(boat,material);
  detail.build(boat);
  const visit=passengers(boat,material);
  const foam=new T.InstancedMesh(oval,new T.MeshBasicMaterial({color:0xcaffff}),44);
  foam.frustumCulled=false;
  parent.add(foam);
  const piece=new T.Object3D();
  return {boat,move(t,index,u){
    boat.rotation.z=.029*sin(2.12*t);
    boat.position.y=.053*cos(2.7*t);
    visit(t,index,u);
    for(let i=0;i<44;i++){
      const u=(i/44+t*.47)%1,s=.075+.042*cos(i*3.9);
      piece.position.set(boat.position.x+2.25-u*6.2,.053+.13*sin(PI*u)*sin(6*u+i),.22+Math.sqrt(u)*(.95+.11*cos(i)));
      piece.scale.set(3*s,s*(1-u),s);
      piece.updateMatrix();
      foam.setMatrixAt(i,piece.matrix);
    }
    foam.instanceMatrix.needsUpdate=true;
  }};
}
