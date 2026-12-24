import * as T from 'three';

// The courses with custom lighting shaders don't use Three's scene fog.
const air={3:0x654cbb,4:0x9acafa,5:0xff763b,7:0x8aebd5};
const daylight=new Set([1,4,6,7,8,11,15,16]);

// Two banks of coloured air, behind the route and between the scenery
// planes. Calculate the wisps and slanting light per vertex. The depth
// test cuts their silhouettes around trees, cliffs and moving landmarks.
export function createHaze(actors){
  const shape=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,64,14));
  shape.instanceCount=2;
  const uniforms={
    tint:{value:new T.Color()},clock:{value:0},strength:{value:0},sun:{value:0},
  };
  const veil=new T.Mesh(shape,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec4 mist;
      uniform vec3 tint;
      uniform float clock,strength,sun;
      void main(){
        float farBank=1.-float(gl_InstanceID);
        float distance=6.4+13.1*farBank;
        float width=2.*(cameraPosition.z+distance+6.)/projectionMatrix[0][0];
        float cell=ceil(width+4.)/64.;
        float x=cell*(floor(cameraPosition.x/cell)+position.x*64.);
        float y=-3.4+(position.y+.5)*(18.+6.*farBank);
        float u=x*.29-clock*.14+farBank*13.;
        float height=y-.74*sin(u)-.38*sin(u*2.9);
        float bank=1.-smoothstep(-.4,9.+6.*farBank,height);
        float wisp=1.-smoothstep(.08,1.36,abs(height-1.5-.42*cos(u*.61)));
        float beam=.5+.5*sin(.48*(x+.57*y)+.28*sin(clock*.47));
        float shaft=pow(beam,7.)*sun*farBank*smoothstep(-1.,9.,y);
        float alpha=(.035+.111*bank+.057*wisp)*(1.-farBank*.26)+.117*shaft;
        alpha*=smoothstep(-3.4,-1.55,y)*(1.-smoothstep(10.,14.6+6.*farBank,y));
        mist=vec4(mix(tint,vec3(1.,.983,.767),shaft),alpha*strength);
        gl_Position=projectionMatrix*viewMatrix*vec4(x,y,-distance,1.);
      }`,
    fragmentShader:`
      varying vec4 mist;
      void main(){gl_FragColor=mist;}`
  }));
  veil.name='Valley haze';
  veil.renderOrder=-5;
  veil.frustumCulled=false;
  actors.add(veil);
  return (time,scene,run,reduced,shade)=>{
    const {stage,weather}=run;
    const {id,act}=stage;
    const color=uniforms.tint.value;
    // Follow the authored changes from daylight to dusk and night.
    if(scene.fog)color.copy(scene.fog.color);
    else color.setHex(air[id]);
    color.convertLinearToSRGB();
    uniforms.clock.value=reduced?0:time;
    const day=daylight.has(id) && act!==2 && !weather;
    uniforms.sun.value=day?1-T.MathUtils.smoothstep(run.player.x/stage.finish,.53,.83):0;
    uniforms.strength.value=(1-shade)*(weather?.41:id===10?.48:1);
    veil.visible=uniforms.strength.value>0;
  };
}
