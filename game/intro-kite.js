import * as T from 'three';
import {Batch} from './scenery.js';

const {sin,cos,PI}=Math;
const cream=0xfff5d2;

// A folded version of the collectible. All four panels share a raised
// central spine. The star and trim follow the pitch of the cloth.
function sail(){
  const b=new Batch();
  const p=(x,y,d=0)=>[x,y,.38-.19*Math.abs(x)+d];
  for(const side of [-1,1]){
    for(const h of [-2.08,1.39]){
      const corner=(u,v)=>p(side*1.81*u,h*v);
      const cloth=h>0?(side>0?0xffcf19:0xff4734):(side>0?0xf02244:0xffaa0a);
      b.tri(p(0,0),corner(.865,0),corner(0,.865),cloth);
      for(const [a,c,color] of [[1,1.024,0x69203a],[.934,1,cream],[.895,.934,cloth],[.865,.895,0xffec83]]){
        b.quad(corner(a,0),corner(0,a),corner(0,c),corner(c,0),color);
      }
      b.tri(p(0,0,.013),p(side*1.74,0,.013),p(0,.038*h,.013),cream);
      b.tri(p(0,0,.012),p(0,h,.012),p(side*.042,0,.012),cream);
    }
  }
  const star=(i,r,d)=>{
    const a=i*PI/8,s=i%2?.28:i%4?.57:1;
    return p(cos(a)*s*r,sin(a)*s*r,d);
  };
  for(const [r,d,c] of [[.79,.022,0xcf4814],[.67,.041,cream],[.32,.064,0xffb819],[.2,.083,0x00afc0]])
    for(let i=0;i<16;i++)b.tri(p(0,0,d),star(i,r,d),star(i+1,r,d),c);
  return b;
}

// Ribbon vertices are in world space, with the first pair pinned to the
// moving spar. Each wave propagates away from its attachment point.
function ribbon(scene,material,side){
  const b=new Batch(),anchor=new T.Vector3();
  const n=32;
  for(let i=0;i<n;i++){
    const color=i===25||i===27?cream:side>0?0xffb518:0xf7293d;
    b.quad([0,0,0],[0,0,0],[0,0,0],[0,0,0],color);
  }
  const mesh=b.mesh(scene,material),pos=mesh.geometry.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  return (kite,t)=>{
    anchor.set(1.81*side,0,.04).applyMatrix4(kite.matrix);
    for(let i=0;i<=n;i++){
      const u=i/n,a=t*6-9*u+side;
      const x=anchor.x-u*(side>0?3.8:4.9)+.29*u*cos(a);
      const y=anchor.y-u*(1.24+.51*sin(a))-.49*sin(PI*u);
      const z=anchor.z+u*(.54*cos(a)+side*.32);
      const w=.106-.063*u,j=i*6;
      if(i<n){
        pos.setXYZ(j,x,y+w,z);
        pos.setXYZ(j+3,x,y+w,z);
        pos.setXYZ(j+5,x,y-w,z);
      }
      if(i){
        pos.setXYZ(j-5,x,y+w,z);
        pos.setXYZ(j-4,x,y-w,z);
        pos.setXYZ(j-2,x,y-w,z);
      }
    }
    pos.needsUpdate=true;
  };
}

function glints(scene,material){
  const star=new Batch();
  for(let i=0;i<8;i++){
    const p=j=>{
      const a=j*PI/4,r=j%2?.235:1;
      return [.79*r*cos(a),r*sin(a),0];
    };
    star.tri([0,0,0],p(i),p(i+1),i%2?0xffdf41:0xfffec9);
  }
  const count=24;
  const sparks=new T.InstancedMesh(star.geometry(),material,count);
  sparks.frustumCulled=false;
  scene.add(sparks);
  const point=new T.Object3D();
  return (t,center,hand)=>{
    const burst=T.MathUtils.smoothstep(t,14.92,15.68);
    const trail=T.MathUtils.smoothstep(t,15,16);
    sparks.visible=t>14.92;
    if(!sparks.visible)return;
    for(let i=0;i<count;i++){
      const angle=i*2.4,u=(i/count+1.02*t)%1;
      if(i<10 && burst<1){
        point.position.set(hand.x+cos(angle)*burst*2.05,hand.y+sin(angle)*burst*2.05,hand.z+.3);
        point.scale.setScalar(.23*sin(PI*burst));
      }else{
        point.position.set(center.x-1.45-6*u,center.y-1-u+sin(angle+3*u)*(.34+u),center.z+.52*cos(angle));
        point.scale.setScalar((.13+.062*sin(angle))*sin(PI*u)**2*trail);
      }
      point.updateMatrix();
      sparks.setMatrixAt(i,point.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
  };
}

export function introKite(scene,material){
  const kite=sail().mesh(scene,material);
  const sparkle=glints(scene,material);
  const tails=[-1,1].map(side=>ribbon(scene,material,side));
  const cord=new T.Mesh(new T.CylinderGeometry(.019,.022,1,6),new T.MeshBasicMaterial({color:cream}));
  const spool=new Batch();
  spool.lathe(0,0,0,10,[[-.195,.087,0xc13d20],[-.146,.097,0xffc21b],[-.112,.056,0x823e21],
    [.112,.056,0xffc21b],[.146,.097,0xc13d20],[.194,.087,0xffda23]]);
  const grip=spool.mesh(scene,material);
  scene.add(cord);
  const knot=new T.Vector3(),up=new T.Vector3(0,1,0);
  return (t,center,hand,roll,yaw)=>{
    kite.position.copy(center);
    kite.rotation.set(.13*sin(3*t),yaw,roll,'YXZ');
    // The return flight mirrors the whole rig. Keep the line and ribbon
    // anchors in their common parent's coordinates on both journeys.
    kite.updateMatrix();
    knot.set(0,-2.08,.38).applyMatrix4(kite.matrix);
    cord.position.lerpVectors(hand,knot,.5);
    cord.scale.y=knot.distanceTo(hand);
    cord.quaternion.setFromUnitVectors(up,knot.sub(hand).normalize());
    grip.position.copy(hand);
    grip.rotation.z=PI/2-.31;
    for(const flutter of tails)flutter(kite,t);
    sparkle(t,center,hand);
  };
}
