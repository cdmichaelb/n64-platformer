import * as T from 'three';

// Keep the sun and its broken reflection on the same bearing through the cuts.
// Both shaders paint directly in display colors, like the world map's ocean.
export function introSky(scene) {
  const sun=new T.Vector3();
  const uniforms={sun:{value:sun},day:{value:0},time:{value:0}};
  const shared=`
    uniform vec3 sun;
    uniform float day,time;
    varying vec3 ray;
    vec3 horizon(){
      return mix(vec3(1.,.848,.673),vec3(.715,.943,1.),day);
    }
  `;
  const sky=new T.Mesh(new T.SphereGeometry(410,32,18),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:shared+`
      void main(){
        vec3 d=normalize(ray);
        vec3 dawn=mix(horizon(),vec3(1.,.59,.48),smoothstep(0.,.15,d.y));
        dawn=mix(dawn,vec3(.48,.46,.81),smoothstep(.08,.39,d.y));
        dawn=mix(dawn,vec3(.124,.251,.631),smoothstep(.31,.72,d.y));
        vec3 noon=mix(horizon(),vec3(.18,.798,.995),smoothstep(0.,.23,d.y));
        noon=mix(noon,vec3(.066,.414,.917),smoothstep(.13,.63,d.y));
        vec3 c=mix(dawn,noon,day);
        float r=length(d-sun);
        vec3 warmth=mix(vec3(1.,.772,.287),vec3(1.,1.,.87),day);
        c=mix(c,warmth,.62*exp(-8.*r*r));
        c+=vec3(.33,.27,.18)*exp(-82.*r*r);
        c+=.044*(1.-smoothstep(.092,.093,r));
        c+=.074*(1.-smoothstep(.068,.069,r));
        c=mix(c,vec3(1.,1.,.918),1.-smoothstep(.052,.054,r));
        // A high view can see beyond the edge of the sea plane.
        c=mix(horizon(),c,smoothstep(-.034,0.,d.y));
        gl_FragColor=vec4(c,1.);
      }`,
  }));

  const sea=new T.Mesh(new T.PlaneGeometry(800,800),new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 ray;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        ray=p.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:shared+`
      float hash(vec2 p){
        vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
        h+=dot(h,h.yzx+19.19);
        return fract((h.x+h.y)*h.z);
      }
      float wave(vec2 p,float t){
        p.x+=hash(vec2(floor(p.y),1.))*17.;
        float seed=hash(floor(p));
        vec2 q=abs(fract(p)-.5);
        float size=.28+.14*sin(t+seed*47.);
        return (1.-smoothstep(size-.05,size+.05,q.x+1.63*q.y))*smoothstep(.23,.86,seed);
      }
      void main(){
        vec3 d=normalize(ray);
        vec2 p=cameraPosition.xz+ray.xz;
        vec2 q=p*vec2(.21,.39);
        q.x+=.42*q.y+time*.03;
        float tile=hash(floor(q)+.37*step(fract(q.x),fract(q.y)));
        float dist=length(ray);
        // Filter out wavelets smaller than a pixel during low flight.
        float footprint=length(fwidth(p));
        float fine=1.-smoothstep(.09,.52,footprint);
        float a=wave(p*vec2(.29,.78)+vec2(.04*time,0.),time*1.8);
        float b=wave(p*vec2(.79,2.1)-vec2(.09*time,0.),time*2.3);
        float light=mix(a,.045,smoothstep(.21,1.24,footprint))+b*fine;
        float depth=smoothstep(.03,.46,-d.y+.045*(tile-.5));
        vec3 c=mix(vec3(.334,.386,.725),vec3(.018,.711,.808),depth);
        vec3 blue=mix(vec3(.045,.564,.888),vec3(.012,.869,.837),depth);
        c=mix(c,blue,day)+.053*(tile-.5);
        c=mix(c,vec3(.94,1.,.977),.42*light);

        // Narrow gold bands stretch out below the disc. Let distant bands
        // merge into a soft highlight as the viewing angle gets shallower.
        float across=length(d.xz-normalize(sun.xz));
        float path=1.-smoothstep(.012,.26,across+.085*(tile-.5));
        float glow=exp(-5.*across*across);
        c=mix(c,horizon(),.97*(1.-smoothstep(0.,.105,-d.y)));
        c=mix(c,vec3(1.,.676,.252),.62*glow*(1.-day));
        c+=vec3(1.,.88,.61)*path*((.18+light)*(.87-.27*day));
        vec2 star=p*vec2(.41,.47);
        float flash=max(0.,sin(hash(floor(star))*69.+time*2.4));
        vec2 edge=abs(fract(star)-.5);
        float crossDist=min(8.*edge.x+48.*edge.y,6.*edge.y+63.*edge.x);
        c+=pow(flash,12.)*(1.-smoothstep(.58,1.,crossDist))*fine;
        c=mix(c,horizon(),smoothstep(130.,360.,dist));
        gl_FragColor=vec4(c,1.);
      }`,
  }));
  sea.rotation.x=-Math.PI/2;
  // Draw both behind the opaque scenery so occluded pixels skip shading.
  sea.renderOrder=100;
  sky.renderOrder=101;
  scene.add(sky,sea);
  return (time,camera,day=T.MathUtils.smoothstep(time,1,14),bearing=-.35,elevation=.12+.58*day)=>{
    sun.set(bearing,elevation,-1).normalize();
    uniforms.day.value=day;
    uniforms.time.value=time;
    sky.position.copy(camera.position);
    sea.position.set(camera.position.x,0,camera.position.z);
  };
}
