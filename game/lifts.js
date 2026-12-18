import * as T from 'three';
import {Batch} from './islands.js';

// A fan of water and a pair of bright chevrons mark the lift at torso
// height. Share the mesh across all crossings, including the four-jet run.
export function createWaterJets(scene,stage) {
  const water=new Batch(),spray=new Batch();
  const {sin,cos,PI}=Math;
  const gem=new T.OctahedronGeometry(),stroke=new T.BoxGeometry();
  for(let i=0;i<8;i++){
    const angle=i*PI/4;
    const at=t=>{
      const r=.032+.87*t*t;
      return [r*cos(angle),-1.08+3.86*t-2.28*t*t,r*sin(angle)];
    };
    for(let j=0;j<6;j++){
      const c=j===5?0xc0ffff:i%2?0x0990ec:0x42faff;
      const radius=.024+j*.024;
      water.rod(c,at(j/6),at((j+1)/6),radius,1+.024/radius,6);
    }
    spray.add(gem,0xaeffff,1.05*cos(angle),.46+.36*cos(5*i),1.05*sin(angle),.07,.14,.07);
  }
  for(const s of [-1,1]){
    spray.add(gem,0x67ffff,s*.18,-1.06,.09,.063,.136,.06);
    spray.add(gem,0x77e5ff,s*.12,-1.44,s*.08,.05,.08,.045);
  }
  water.add(new T.IcosahedronGeometry(1,1),0x0353ac,0,0,0,.61,.66,.61);
  for(const s of [-1,1])for(const h of [-.19,.17]){
    water.add(stroke,0x0b345c,s*.19,h,.65,.63,.26,.06,0,0,-s*.57);
    water.add(stroke,0xffffde,s*.19,h,.7,.56,.14,.05,0,0,-s*.57);
  }
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const base=water.build(null,material);
  base.add(spray.build(null,material));
  const jets=stage.spores.map(point=>{
    const jet=base.clone();
    scene.add(jet);
    return {jet,point};
  });
  return (time,run,reduced,camera)=>{
    for(const {jet,point} of jets) {
      jet.visible=Math.abs(point.x-run.player.x)<25 && !run.spentSpores.has(point);
      if(!jet.visible) continue;
      const t=reduced?0:time*6+point.x;
      jet.position.set(point.x,point.y+.075*sin(t),0);
      jet.lookAt(camera.position);
      const drops=jet.children[0];
      drops.rotation.y=.37*t;
      drops.position.y=.18*sin(t*1.6);
    }
  };
}

// Distinguish the airborne lift from both small rings and grounded mushrooms.
// A pearl membrane, paired arrows and dangling filaments mark the contact point.
export function createLifts(scene, stage) {
  const shell=new T.SphereGeometry(1,18,12);
  const rim=new T.TorusGeometry(.619,.042,6,32);
  const stroke=new T.BoxGeometry(.422,.125,.052);
  const glow=new T.MeshBasicMaterial({color:0x84ffed});
  const ink=new T.MeshBasicMaterial({color:0x552483});
  const white=new T.MeshBasicMaterial({color:0xfffcd7});
  const skin=new T.MeshPhongMaterial({color:0xb435ff,emissive:0x7127b5,shininess:60,
    transparent:true,opacity:.87,flatShading:true});
  const pods=stage.spores.map(spore=>{
    const pod=new T.Group();
    const add=(geometry,material,x,y,z)=>{
      const m=new T.Mesh(geometry,material);
      m.position.set(x,y,z);
      pod.add(m);
      return m;
    };
    add(shell,skin,0,0,0).scale.set(.623,.62,.534);
    add(rim,glow,0,0,0);
    const halo=add(rim,new T.MeshBasicMaterial({color:0xa9fffb,transparent:true}),0,0,-.025);
    for(const sign of [-1,1]) {
      for(const h of [-.173,.09]) {
        for (const color of [ink,white]) {
          const s=add(stroke,color,sign*.15,h,.56+(color===white?.043:0));
          s.rotation.z=-sign*.53;
          if(color===ink) s.scale.set(1.22,1.82,1);
        }
      }
    }
    const hairs=[];
    for(let j=-1;j<=1;j++){
      const strand=new T.CatmullRomCurve3([new T.Vector3(j*.31,-.48,0),new T.Vector3(j*.18,-.75,0),
        new T.Vector3(j*.32,-.95,0),new T.Vector3(j*.24,-1.14+Math.abs(j)*.1,0)]);
      const hair=add(new T.TubeGeometry(strand,10,.019,4,false),glow,0,0,0);
      const bud=new T.Mesh(shell,white);
      bud.position.copy(strand.getPoint(1));
      bud.scale.setScalar(.059);
      hair.add(bud);
      hairs.push(hair);
    }
    scene.add(pod);
    return {pod,halo,spore,hairs};
  });
  return (time,run,reduced,camera)=>{
    for(const {pod,halo,spore,hairs} of pods) {
      pod.visible=!run.spentSpores.has(spore) && Math.abs(spore.x-run.player.x)<23;
      if(!pod.visible)continue;
      const t=reduced?0:time*3.4+spore.x;
      pod.position.set(spore.x,spore.y+.088*Math.sin(t),0);
      pod.lookAt(camera.position);
      const pulse=(t/4)%1;
      halo.scale.setScalar(1.08+.49*pulse);
      halo.material.opacity=.65*(1-pulse);
      hairs.forEach((hair,j)=>hair.rotation.z=.14*Math.sin(t+j));
    }
  };
}
