import * as T from 'three';

// Paint a fan of soft-edged lights behind the playable plane. Distant
// scenery is unlit, so changing only the key light would leave it untouched.
export function discoLights(actors,hemi,sun){
  const fan=new T.Group();
  fan.name='Disco lights';
  actors.add(fan);
  const geo=new T.PlaneGeometry(1,1);
  const beams=[];
  for(let i=0;i<7;i++){
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{tint:{value:new T.Color()}},
      vertexShader:`
        varying vec2 st;
        void main(){
          st=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 st;
        uniform vec3 tint;
        void main(){
          float d=abs(st.x-.5)/(.51-.44*st.y);
          gl_FragColor=vec4(tint,(1.-smoothstep(.5,1.,d))*(.05+.49*st.y));
          #include <colorspace_fragment>
        }`
    });
    const beam=new T.Mesh(geo,mat);
    fan.add(beam);
    beams.push(beam);
  }
  const light=[hemi.color,hemi.groundColor,sun.color];
  const original=light.map(c=>c.clone());
  let active=false;
  return (enabled,t,camera,changed)=>{
    fan.visible=enabled;
    if(enabled){
      if(changed || !active)light.forEach((c,i)=>original[i].copy(c));
      const hue=t*.084;
      hemi.color.setHSL((hue+.58)%1,.99,.59);
      hemi.groundColor.setHSL((hue+.29)%1,1,.56);
      sun.color.setHSL(hue%1,1,.62);
      const h=2*(camera.position.z+3)*Math.tan(camera.fov*Math.PI/360);
      const w=h*camera.aspect;
      fan.position.set(camera.position.x,camera.position.y-3,-2.8);
      for(const [i,beam] of beams.entries()){
        beam.position.x=(i-3)*w*.175;
        beam.scale.set(w*.27,h*1.6,1);
        beam.rotation.z=(i-3)*.067+.21*Math.sin(t*1.37+i*.78);
        beam.material.uniforms.tint.value.setHSL((hue+i/7)%1,1,.55);
      }
    }else if(active && !changed)light.forEach((c,i)=>c.copy(original[i]));
    active=enabled;
  };
}
