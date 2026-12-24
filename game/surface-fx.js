import * as T from 'three';
import {clamp01} from './stage.js';
import {waterline} from './voyage.js';

// One small patch for both feet and the softer, higher shadow of the body.
// This also works on touch devices, where the sun's shadow map is disabled.
export function contactShadow(actors,boots){
  const left=new T.Vector3(),right=new T.Vector3(),edges=new T.Vector2();
  const uniforms={leftBoot:{value:left},rightBoot:{value:right},edges:{value:edges},height:{value:0}};
  const patch=new T.Mesh(new T.PlaneGeometry(2,1.5),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 ground;
      void main(){
        ground=vec2(position.x,-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 ground;
      uniform vec2 edges;
      uniform vec3 leftBoot,rightBoot;
      uniform float height;
      float sole(vec3 boot){
        vec2 offset=(ground-boot.xz)*vec2(2.85,3.8);
        return (1.-smoothstep(.03,.97,dot(offset,offset)))*(1.-smoothstep(.0,.28,boot.y));
      }
      void main(){
        if(ground.x<edges.x || ground.x>edges.y)discard;
        float r=length(ground*vec2(1.,1.36));
        float near=1.-smoothstep(.08,.81,r);
        float far=1.-smoothstep(.17,.52,r);
        float body=mix(.37*near,.18*far,height);
        float feet=max(sole(leftBoot),sole(rightBoot));
        gl_FragColor=vec4(.068,.052,.165,body+.36*feet);
      }`
  }));
  patch.name='Landing shadow';
  patch.rotation.x=-Math.PI/2;
  actors.add(patch);
  return (run,floor,invisible)=>{
    const p=run.player;
    patch.visible=run.wait<=0 && (!invisible || run.cheats.shadow) &&
      !!floor && !run.isBroken(floor) && p.y>=floor.top;
    if(!patch.visible)return;
    const h=p.y-floor.top;
    patch.position.set(p.x,floor.top+.026,0);
    edges.set(floor.left-p.x,floor.right-p.x);
    // The Bay has flush transitions between the grass and the pier.
    if(edges.x>-1 && run.stage.floorAt(floor.left-.01)?.top===floor.top)edges.x=-1;
    if(edges.y<1 && run.stage.floorAt(floor.right+.01)?.top===floor.top)edges.y=1;
    uniforms.height.value=clamp01(h/6);
    if(h>.32 || invisible){
      left.y=right.y=1;
    }else{
      boots[0].localToWorld(left.set(0,-.112,.064)).sub(patch.position);
      boots[1].localToWorld(right.set(0,-.112,.064)).sub(patch.position);
    }
  };
}

// Only courses with open water beneath their gaps. Keep skimming separate
// from the much larger fall effect and the simulation's return timer.
const water=new Set([1,2,7,11,12]);
export function waterSkims(actors){
  const age=new T.InstancedBufferAttribute(new Float32Array(4),1).setUsage(T.DynamicDrawUsage);
  const plane=new T.PlaneGeometry(2,2);
  plane.setAttribute('age',age);
  const foam=new T.InstancedMesh(plane,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute float age;
      varying vec3 ripple;
      void main(){
        ripple=vec3(position.xy,age);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ripple;
      void main(){
        vec2 p=ripple.xy;
        float t=ripple.z;
        float r=length(p)+.034*sin(11.*p.x)*cos(8.*p.y);
        float wave=1.-smoothstep(.012,.116,abs(r-.87));
        float froth=1.-smoothstep(.04,.16,abs(r-.39-.18*t));
        float flecks=.68+.32*sin(14.*p.x+8.*p.y+6.*t);
        gl_FragColor=vec4(.89,1.,1.,(wave*flecks+froth*.77)*(1.-smoothstep(.31,1.,t)));
      }`
  }),4);
  const spray=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),64);
  foam.name='Skim ripples';
  spray.name='Skim spray';
  const pose=new T.Object3D(),ink=new T.Color();
  for(let i=0;i<64;i++)spray.setColorAt(i,ink.setHex([0x72e3ff,0xe6ffff,0xffffff][i%3]));
  for(const mesh of [foam,spray]){
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count=0;
    mesh.frustumCulled=mesh.visible=false;
    actors.add(mesh);
  }
  const wakes=[];
  let cooldown=0;
  function clear(){
    wakes.length=cooldown=0;
    foam.count=spray.count=0;
    foam.visible=spray.visible=false;
  }
  function update(dt,run,floor,quiet){
    if(quiet || !water.has(run.stage.id) || run.wait>0)return clear();
    const p=run.player,clearance=p.y-waterline;
    cooldown-=dt;
    // Even the lowest shore is 3.4 units above the tide. A short hop or
    // low dash stirs the water, a full jump clears it.
    if(!floor && !p.grounded && clearance>0 && clearance<4.7 && cooldown<=0 &&
        (Math.abs(p.vx)>2 || Math.abs(p.vy)>4)){
      if(wakes.length===4)wakes.shift();
      wakes.push({x:p.x,age:0,drift:p.vx*.053,power:.58+.65*clamp01((4.7-clearance)/3)});
      cooldown=.14;
    }
    if(!wakes.length)return;
    foam.count=spray.count=0;
    for(let i=wakes.length-1;i>=0;i--){
      const wake=wakes[i],{x,drift,power}=wake;
      const u=(wake.age+=dt)/.55;
      if(u>=1){wakes.splice(i,1);continue;}
      const radius=.19+1.12*(1-(1-u)**2);
      pose.position.set(x,waterline+.035,0);
      pose.rotation.set(-Math.PI/2,0,0);
      pose.scale.set(radius,radius*.84,1);
      pose.updateMatrix();
      age.setX(foam.count,u);
      foam.setMatrixAt(foam.count++,pose.matrix);
      // Two fans of white water break up into smaller ballistic drops.
      for(let k=0;k<16;k++){
        const side=k%2?1:-1,seed=x+k*4.34;
        if(k>=10){
          const peak=Math.max(0,Math.sin(Math.min(1,1.72*u)*Math.PI));
          const reach=(k-9)*.067;
          const h=power*peak*(.64-reach);
          if(h<.01)continue;
          pose.position.set(x+drift*u+side*(.11+reach)*radius,waterline+h*.53,.09);
          pose.rotation.set(0,0,-side*(reach+.19));
          pose.scale.set(.17*peak,h,.13);
          pose.updateMatrix();
          spray.setMatrixAt(spray.count++,pose.matrix);
          continue;
        }
        const t=u*(1.23+.31*Math.cos(seed*.63));
        if(t>1)continue;
        const rise=4*t*(1-t)*power*(.96+.39*Math.sin(seed));
        const size=(.066+.025*Math.cos(seed))*(1-t*t);
        pose.position.set(x+drift*t+side*(.066+t*(.78+.52*Math.sin(seed*1.6))),
          waterline+rise,.56*t*Math.cos(seed));
        pose.rotation.set(0,t*4,side*(t-.44)*1.88);
        pose.scale.set(size,size*(3.7-2.4*t),size);
        pose.updateMatrix();
        spray.setMatrixAt(spray.count++,pose.matrix);
      }
    }
    age.needsUpdate=true;
    for(const mesh of [foam,spray]){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {clear,update};
}
