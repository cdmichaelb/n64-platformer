import * as T from 'three';
import {butterflyId,kiteCount} from './collection.js';
import {kiteMaterial,kiteMesh} from './flight.js';

const {cos,sin,PI}=Math;
const {lerp,smoothstep}=T.MathUtils;

// Space the sails by arc length. Uniform angles would stack several
// kites on top of each other at the cleft and tip of the heart.
function heart(){
  const p=(x,y)=>new T.Vector3(x,y,0);
  const half=new T.CurvePath();
  half.add(new T.CubicBezierCurve3(p(0,.48),p(.42,1.13),p(1,1),p(1,.36)));
  half.add(new T.CubicBezierCurve3(p(1,.36),p(1,-.08),p(.52,-.45),p(0,-.92)));
  return u=>{
    const point=half.getPoint(u<=.5?u*2:(1-u)*2);
    if(u>.5)point.x*=-1;
    return point;
  };
}

export function kiteParade(parent){
  const path=heart(),root=new T.Group();
  root.name='Kite parade';
  parent.add(root);
  const sails=Array.from({length:kiteCount},(_,i)=>{
    const outer=i<42,u=outer?i/42:(i-42)/(kiteCount-42);
    const target=path(u).multiplyScalar(outer?1:.697);
    if(!outer)target.y-=.04;
    const kite=kiteMesh(1);
    kite.material=kiteMaterial(i+1);
    kite.name='Sky kite '+(i+1);
    root.add(kite);
    return {kite,target,u};
  });
  const butterfly=kiteMesh(1);
  // A short flap on each gust. The spar stays still under the string,
  // independent of the shared pickup geometry.
  butterfly.geometry=butterfly.geometry.clone();
  const wings=butterfly.geometry.attributes.position;
  butterfly.name='Prismatic Butterfly';
  butterfly.material=kiteMaterial(butterflyId);
  butterfly.renderOrder=2;
  root.add(butterfly);
  const cord=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:25},()=>new T.Vector3())),
    new T.LineBasicMaterial({color:0xfff6a3,transparent:true,opacity:.91}));
  cord.frustumCulled=false;
  root.add(cord);
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xfffabb}),kiteCount);
  sparks.frustumCulled=false;
  root.add(sparks);
  const point=new T.Object3D(),offset=new T.Vector3();
  // Keep the whole formation inside the safe sky in either orientation.
  // The two streams approach from opposite headlands at different depths.
  return (t,camera,anchor)=>{
    const height=2*Math.tan(camera.fov*PI/360);
    const width=height*camera.aspect;
    const size=Math.min(width*.414,height*.267);
    const depth=camera.position.z+11;
    const rise=smoothstep(t,0,4.3);
    const at=(object,x,y,d)=>{
      object.position.set(x*size*d,camera.position.y+(height*.298+y*size)*d,camera.position.z-d);
    };
    for(const [i,{kite,target,u}] of sails.entries()){
      const p=smoothstep(t,.12+2.1*Math.abs(.5-u)+i%5*.12,3.5+u*1.73);
      const side=target.x<0?-1:1,a=i*2.4+t*1.4;
      const x=lerp(side*(1.5+cos(i*7)*.21),target.x,p)+.008*sin(a);
      const y=lerp(-1.51+.27*sin(i),target.y,p)+.011*cos(a)+.045*sin(t*1.16);
      const d=depth*(1+.061*sin(a*.4)+.86*(1-p));
      at(kite,x,y,d);
      kite.scale.setScalar(d*size*.158*(.55+.45*p)*rise);
      kite.rotation.set(.11*cos(a),.22*sin(a),-.24*target.x+.12*sin(a*1.7));
      const glitter=.016*(.5+.5*sin(3.6*t+i))**5;
      at(point,x*1.14,y*1.12,depth);
      point.scale.setScalar(glitter*size*depth*rise);
      point.scale.y*=2.4;
      point.updateMatrix();
      sparks.setMatrixAt(i,point.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
    const reveal=smoothstep(t,6.51,8.5);
    butterfly.visible=cord.visible=reveal>0;
    if(!butterfly.visible)return;
    const d=depth*.74;
    at(butterfly,lerp(-.44,.031*sin(t*2.2),reveal),lerp(-1.25,-.023+.032*sin(t*1.48),reveal),d);
    butterfly.scale.setScalar(size*d*.765*reveal);
    butterfly.rotation.set(.07*sin(t*3),.28*sin(t*3.6),.156*sin(t*1.72));
    const fold=.18+.51*(.5+.5*cos(8*t))**3;
    for(let i=0;i<wings.count;i++){
      const side=Math.sign(wings.getX(i));
      wings.setX(i,.5*side*cos(fold));
      wings.setZ(i,-.5*Math.abs(side)*sin(fold));
    }
    wings.needsUpdate=true;
    butterfly.localToWorld(offset.set(0,-.32,0));
    const pos=cord.geometry.attributes.position;
    for(let j=0;j<=24;j++){
      const u=j/24;
      point.position.lerpVectors(anchor,offset,u);
      point.position.x+=sin(PI*u)*(.43+.15*cos(t*2+u*4));
      pos.setXYZ(j,...point.position);
    }
    pos.needsUpdate=true;
  };
}
