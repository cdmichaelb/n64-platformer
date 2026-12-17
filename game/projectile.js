import * as T from 'three';
import {WARNING_TIME,IMPACT_TIME,PROJECTILE_RADIUS} from './hazards.js';

const ink=0x1b122e, ivory=0xfffced, red=0xf22140;
const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});

// Each moving part is a single mesh. Unlit faces keep the warning readable
// in both the sunlit snowfields and the darkest parts of the tunnels.
function facets(parent,draw) {
  const points=[],colors=[],tint=new T.Color();
  function tri(a,b,c,color,tip=color) {
    points.push(...a,...b,...c);
    for(const v of [color,color,tip])tint.setHex(v).toArray(colors,colors.length);
  }
  draw(tri);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geo,paint);
  parent.add(mesh);
  return mesh;
}

function bullseye(tri) {
  const point=(i,r)=>[Math.cos(i*Math.PI/16)*r,0,Math.sin(i*Math.PI/16)*r];
  for(let i=0;i<32;i++) {
    tri([0,0,0],point(i,.29),point(i+1,.29),red);
    for(const [a,b,color] of [[.29,.46,ivory],[.46,.73,red],[.73,.81,ivory],[.81,.89,ink]]) {
      tri(point(i,a),point(i,b),point(i+1,a),color);
      tri(point(i+1,a),point(i,b),point(i+1,b),color);
    }
  }
}

function warning(tri) {
  const pin=[[-.45,.63],[.45,.63],[.61,.47],[.61,-.24],[0,-.84],[-.61,-.24],[-.61,.47]];
  for(const [color,size,z] of [[ink,1,0],[ivory,.89,.01],[red,.78,.02]]) {
    const v=i=>[pin[i][0]*size,pin[i][1]*size,z];
    for(let i=0;i<pin.length;i++)tri([0,0,z],v(i),v((i+1)%pin.length),color);
  }
  for(const [top,bottom,w] of [[.372,-.082,.114],[-.17,-.348,.09]]) {
    const a=[-w,top,.04],b=[w,top,.04],c=[.084,bottom,.04],d=[-.084,bottom,.04];
    tri(a,b,c,ivory);
    tri(c,d,a,ivory);
  }
}

// Leave a glowing seam of exposed core between the twenty obsidian spikes.
function meteor(parent) {
  const core=new T.Mesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial());
  parent.add(core);
  const points=core.geometry.attributes.position;
  facets(core,tri=>{
    for(let i=0;i<points.count;i+=3) {
      const face=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(points,i+j));
      const center=face.reduce((sum,v)=>sum.add(v),new T.Vector3()).divideScalar(3);
      const rim=face.map(v=>v.lerp(center,.22));
      const peak=center.normalize().multiplyScalar(1.37);
      for(let j=0;j<3;j++)tri(rim[j],rim[(j+1)%3],peak,[ink,0x513456,0x2f223e][j],ink);
    }
  });
  const plume=facets(parent,tri=>{
    for(const s of [-1,1]) {
      tri([0,0,-.2],[s,0,-.2],[s*.94,3.45,-.2],0xff871c,red);
      tri([-s*.87,.22,0],[s*.87,.22,0],[s*.23,5.28,0],0xffbd29,red);
      tri([-s*.68,.26,.15],[s*.68,.26,.15],[s*.42,3.22,.15],ivory,0xffdb48);
      tri([s*1.38,2.27,0],[s*1.56,2.53,0],[s*1.42,3.23,0],0xffcb37,red);
    }
  });
  return {core,plume};
}

export function createProjectile(parent) {
  const root=new T.Group(),rock=new T.Group();
  parent.add(root);
  root.add(rock);
  const target=facets(root,bullseye),pin=facets(root,warning);
  target.position.y=.045;
  const {core,plume}=meteor(rock);
  const seams=[0xffba28,0xc4ff61,0xff51ce,0x65edff,0xff661b];
  rock.scale.setScalar(PROJECTILE_RADIUS);
  return (run,reduced)=>{
    const shot=run.projectile;
    root.visible=!!shot;
    if(!shot)return;
    const {x,top,age,y}=shot;
    root.position.set(x,top,0);
    target.scale.setScalar(reduced?1:1+.35*(1-age/IMPACT_TIME));
    pin.visible=y===null || y>top+4;
    pin.position.y=2.48+(reduced?0:.15*Math.cos(2*Math.PI*age/WARNING_TIME));
    rock.visible=y!==null;
    if(!rock.visible)return;
    rock.position.y=y-top;
    core.material.color.setHex(seams[run.stage.id-1]);
    core.rotation.z=reduced?0:(age-WARNING_TIME)*6;
    plume.scale.y=reduced?1:.68+.44*(age-WARNING_TIME)/(IMPACT_TIME-WARNING_TIME);
  };
}
