import * as T from 'three';
import {Batch} from './scenery.js';
import {Batch as Terrain} from './islands.js';

export const waterline=-3.4;
const box=new T.BoxGeometry();
export function block(deck,x,y,z,w,h,d,c,angle=0){
  deck.add(box,c,x,y,z,w,h,d,0,0,angle);
}

function horizon(scene,uniforms,sky,water,{finish,act}){
  const defines=act===2?{SECOND_ACT:1}:{};
  const background=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,defines,depthWrite:false,
    vertexShader:`
      varying vec2 screen;
      void main(){
        screen=position.xy*.5;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec2 screen;
      uniform float clock,aspect,pan,progress;
      #ifdef SECOND_ACT
      // A four-point star per cell, offset on both axes. Drift the whole
      // field slowly behind the much nearer horizon as the camera pans.
      float starlight(vec2 p){
        vec2 uv=(p+vec2(.00019*pan,0.))*14.;
        vec2 cell=floor(uv);
        float seed=fract(sin(dot(cell,vec2(12.67,87.33)))*7425.32);
        vec2 d=abs(fract(uv)-.5+.33*sin(seed*vec2(43.,179.)));
        float ray=max(d.x,d.y)+4.*min(d.x,d.y);
        float pulse=.74+.26*cos(seed*152.+clock*1.8);
        return (1.-smoothstep(.014,.062+.103*seed*seed,ray))*pulse;
      }
      #endif
      ${sky}`
  }));
  background.renderOrder=80;
  background.frustumCulled=false;
  scene.add(background);
  const floor=new T.Mesh(new T.PlaneGeometry(finish+360,194),new T.ShaderMaterial({
    uniforms,defines,
    vertexShader:`
      varying vec2 uvFloor;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        uvFloor=p.xz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 uvFloor;
      uniform float clock,progress;
      float sparkle(vec2 p,float t){
        p.x+=.39*sin(7.43*floor(p.y));
        float seed=fract(813.56*sin(dot(floor(p),vec2(13.43,7.23))));
        vec2 d=abs(fract(p)-.5);
        float r=.53+.38*sin(24.*seed+t);
        return (1.-smoothstep(r-.09,r,2.17*d.x+6.27*d.y))*seed;
      }
      ${water}`
  }));
  floor.rotation.x=-Math.PI/2;
  floor.position.set(finish/2,waterline,-69);
  scene.add(floor);
}

// Long courses share a bounded set of scenery. Slide a distant section
// by one whole period only when completely out of view. The platforms
// are unique, so keep the authored stretches nearest the camera.
export function voyage(scene,stage,{sky,water,fog,section,landing,tint}) {
  const uniforms={clock:{value:0},pan:{value:0},aspect:{value:1},progress:{value:0}};
  horizon(scene,uniforms,sky,water,stage);
  scene.fog=new T.Fog(...fog);
  const paint=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  // Only the distant scenery takes the ambient tint. Keep the landing
  // surfaces and the playable route bright against the night skies.
  const distant=tint?paint.clone():paint;
  if(tint)distant.color.setHex(tint);
  const bands=Array.from({length:12},(_,i)=>{
    const group=new T.Group(),b=new Batch();
    const animate=section(b,group,distant,i,stage);
    b.mesh(group,distant);
    scene.add(group);
    return {group,animate};
  });
  const near=new Map();
  return (time,camera,reduced,run)=>{
    const x=camera.position.x,t=reduced?0:time;
    uniforms.clock.value=t;
    uniforms.pan.value=x;
    uniforms.aspect.value=camera.aspect;
    uniforms.progress.value=x/stage.finish;
    for(const [i,{group,animate}] of bands.entries()){
      const center=i*47;
      group.position.x=center+564*Math.round((x-center)/564);
      animate?.(t,camera,uniforms.progress.value);
    }
    const view=Math.max(49,camera.aspect*15);
    for(const [i,span] of stage.spans.entries()){
      const distance=Math.max(span.left-x,x-span.right);
      let entry=near.get(i);
      if(entry && distance>view+18){
        for(const mesh of entry.meshes){
          scene.remove(mesh);
          mesh.geometry.dispose();
        }
        near.delete(i);
        continue;
      }else if(!entry && distance<view){
        const b=new Batch(),deck=new Terrain();
        const bed=landing(b,deck,span,i,stage);
        const meshes=[deck.build(scene)];
        if(b.points.length)meshes.push(b.mesh(scene,paint));
        entry={meshes,sway:bed?.bind(meshes[1])};
        near.set(i,entry);
      }
      entry?.sway?.(time,run,reduced);
    }
  };
}
