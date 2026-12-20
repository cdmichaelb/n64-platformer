import * as T from 'three';
import {kiteCanvas} from './kite-art.js';

// Center the illustrated sail on the pickup, leaving room below for its
// ribbon. Fold the wings back on either side of the central spar.
const centerY=98/256,tipY=184/256;
const sail=new T.PlaneGeometry(1,1,2,1);
const vertices=sail.attributes.position;
for(let i=0;i<vertices.count;i++){
  vertices.setZ(i,-.26*Math.abs(vertices.getX(i)));
}
sail.translate(0,centerY-.5,0);

export function kiteMesh(size){
  const kite=new T.Mesh(sail,null);
  kite.scale.setScalar(size);
  return kite;
}

// The course scenes and Pip's kite can share the same print and texture.
const prints=new Map();
export function kiteMaterial(id){
  if(!prints.has(id)){
    const map=new T.CanvasTexture(kiteCanvas(id));
    map.colorSpace=T.SRGBColorSpace;
    prints.set(id,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  }
  return prints.get(id);
}

// A narrow, bowed string stretches from the animated paw to the lower
// tip of the sail. It pulls taut at dash speed.
function tether(){
  const shape=new T.PlaneGeometry(1,1,1,10);
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({color:0xfff5cd,side:T.DoubleSide}));
  mesh.frustumCulled=false;
  const pos=shape.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  const at=new T.Vector3();
  function stretch(hand,knot,sag){
    for(let i=0;i<=10;i++){
      const u=i/10;
      at.lerpVectors(hand,knot,u);
      at.y-=sag*4*u*(1-u);
      pos.setXYZ(2*i,at.x-.017,at.y,at.z);
      pos.setXYZ(2*i+1,at.x+.017,at.y,at.z);
    }
    pos.needsUpdate=true;
  }
  return {mesh,stretch};
}

export function createFlight(actors,hero){
  const kite=kiteMesh(1.28),cord=tether();
  const hand=new T.Vector3(),knot=new T.Vector3();
  actors.add(kite,cord.mesh);
  let previous,side=1,speed=0,lift=0;
  return (dt,time,run,reduced)=>{
    const {player:p,equippedKite:id}=run;
    kite.visible=cord.mesh.visible=!!id && run.wait<=0;
    if(!kite.visible){previous=null;return;}
    kite.material=kiteMaterial(id);
    // Bank over Pip on a turn. Keep the smaller personal kite behind
    // the gameplay plane so pickups and hazards always read in front.
    const follow=previous===run && !reduced ? 1-Math.exp(-dt*9) : 1;
    previous=run;
    side=T.MathUtils.lerp(side,p.facing,follow);
    speed=T.MathUtils.lerp(speed,reduced?0:Math.abs(p.vx)/20,follow);
    lift=T.MathUtils.lerp(lift,reduced?0:-.026*T.MathUtils.clamp(p.vy,-14,14),follow);
    const t=reduced?0:time;
    const x=-side*(1.42+1.32*speed)+.09*Math.sin(t*1.94);
    const y=3.1-.22*side*side-.56*speed+lift+.11*Math.sin(t*2.7);
    kite.position.set(p.x+x,p.y+y,-.74);
    kite.rotation.set(-.12,.18*Math.sin(t*1.48),side*(.18+.34*speed)+.09*Math.sin(t*3.23));
    const paw=hero.arms[side>0?0:1];
    paw.localToWorld(hand.set(0,-.26,.112));
    kite.localToWorld(knot.set(0,centerY-tipY,0));
    cord.stretch(hand,knot,.32-.28*speed);
  };
}
