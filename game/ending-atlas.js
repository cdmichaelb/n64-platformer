import * as T from 'three';
import {Batch,cloud,skiff,flock} from './scenery.js';
import {surf} from './intro-set.js';
import {introSky} from './intro-sky.js';
import {cloudRelief} from './map-storm.js';

const {cos,sin,PI,min}=Math;
const {smoothstep,lerp}=T.MathUtils;

// The final bell at Picnic parts the same banks of rain as the world map.
function lastStorm(scene,span,time){
  const source=new T.Vector2(),radius={value:0};
  const storm=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    uniforms:{relief:{value:cloudRelief()},span:{value:span},time,source:{value:source},radius},
    vertexShader:`
      uniform vec2 span;
      varying vec2 p;
      void main(){
        p=position.xy*.5*span;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D relief;
      uniform vec2 source;
      uniform float time,radius;
      varying vec2 p;
      void main(){
        vec2 v=p-source;
        float d=length(v)-radius;
        if(d < -6.)discard;
        vec2 uv=(v*vec2(1.,1.36)-vec2(.81,.23)*time)/39.;
        float low=texture2D(relief,uv).r;
        float high=texture2D(relief,uv*2.6+time*.012).r;
        float rim=max(0.,low-texture2D(relief,uv+vec2(-.009,.014)).r);
        float cloud=.72*low+.28*high;
        float edge=d+4.5*(cloud-.5)+sin(v.y*1.4+time)*.37;
        float haze=smoothstep(-2.,1.8,edge);
        vec3 c=mix(vec3(.06,.07,.24),vec3(.43,.58,.81),cloud);
        c+=rim*vec3(.44,.47,.44);
        vec2 rain=fract(v*vec2(.72,.32)+vec2(.35*v.y,time*4.));
        c+=.13*(1.-smoothstep(.0,.054,abs(rain.x-.5)))*sin(3.14*rain.y);
        float light=exp(-.48*abs(edge+.38));
        c=mix(c,vec3(1.,.71,.34),light);
        c+=.65*light*light;
        float ripple=1.-smoothstep(.0,.22,abs(d+3.1));
        gl_FragColor=vec4(c+.57*ripple,max(.79*haze,max(light,ripple*.8)));
      }`,
  }));
  storm.name='Last storm';
  storm.frustumCulled=false;
  storm.renderOrder=10;
  scene.add(storm);
  return {storm,source,radius};
}

// Shoreline centers and widths in the last frame, in voyage order.
// A channel winds between the headlands from the Picnic to the Bay.
const wide=[
  [.196,.751,.207],[.117,.488,.13],[.234,.363,.088],[.106,.29,.079],
  [.356,.263,.083],[.346,.424,.105],[.365,.634,.133],[.483,.53,.085],
  [.462,.337,.089],[.613,.259,.075],[.582,.404,.091],[.708,.455,.102],
  [.632,.65,.132],[.776,.321,.083],[.878,.505,.136],[.829,.765,.168],
];
const tall=[
  [.22,.784,.31],[.224,.642,.234],[.314,.522,.168],[.142,.453,.166],
  [.222,.343,.187],[.391,.268,.141],[.442,.418,.205],[.47,.605,.193],
  [.558,.494,.156],[.59,.29,.145],[.721,.4,.184],[.818,.533,.203],
  [.761,.644,.202],[.843,.33,.119],[.509,.703,.18],[.787,.803,.254],
];
const sails=[[.383,.813,.033],[.568,.764,.026],[.499,.64,.02]];
const inlets=[[.44,.813,.051],[.621,.592,.039],[.334,.385,.033]];

export function createAtlas(islands){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,450);
  const sky=introSky(scene);
  scene.fog=new T.FogExp2(0xffdfb5,.0049);
  const sun=new T.DirectionalLight(0xfff1d1,2.26);
  sun.position.set(-5,7,5);
  scene.add(sun,new T.HemisphereLight(0xfff9ea,0xb5dcff,2));
  const span=new T.Vector2(),time={value:0};
  const {storm,source,radius}=lastStorm(scene,span,time);
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const foam=new Batch();
  surf(foam,5);
  const reef=foam.geometry();
  const stops=islands.map(()=>new T.Mesh(reef,paint));
  scene.add(...stops);
  // On the last bell note the lighthouse answers from the far shore.
  const lantern=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy*2.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        vec2 v=abs(p);
        float rays=exp(-16.*min(v.x,v.y))*(1.-max(v.x,v.y));
        float glow=exp(-9.*dot(v,v));
        gl_FragColor=vec4(1.,.82,.38,.78*rays+glow);
      }`,
  }));
  lantern.name='Bellwind beacon';
  const clouds=new Batch();
  for(let i=0;i<18;i++){
    cloud(clouds,21*(i-9)+(i>8?42:0),21+8*cos(i*3.4),-168+21*cos(i),.8+sin(i*45)*.5,()=>.49);
  }
  clouds.mesh(scene,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:0xffc9ae,fog:false}));
  scene.add(lantern);
  const flockRoot=new T.Group();
  scene.add(flockRoot);
  const birds=flock(flockRoot,paint,4,0,0);
  const boats=[0xff4031,0xff9315,0x087af4].map(color=>{
    const b=new Batch();
    skiff(b,color);
    b.tri([1.2,.02,.44],[1.17,.02,-.49],[4.36,.02,.06],0xfff7cb);
    return b.mesh(scene,paint);
  });
  const rays=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xfff997}),islands.length*12);
  const marker=new T.Object3D(),center=new T.Vector3();
  rays.frustumCulled=false;
  scene.add(rays);

  // Project the shorelines back onto the sea. Their size, surf and
  // foreshortening come from the same camera throughout the pullback.
  const eye=16,horizon=.147;
  const moorings=[];
  let aspect,frameWidth,portrait,lens,screenHeight,fit;
  function place(item,[x,y,w],size){
    const depth=eye/((y-horizon)*fit);
    item.position.set((x-.5)*depth*frameWidth,0,-depth/lens);
    const scale=min(frameWidth,portrait ? .485 : 1.78)*fit;
    item.scale.setScalar(w*depth*scale/size);
    item.rotation.y=Math.atan((.5-x)*frameWidth*lens);
    item.updateMatrixWorld();
  }
  function layout(){
    screenHeight=innerHeight;
    aspect=innerWidth/innerHeight;
    portrait=aspect<.87;
    frameWidth=min(1.84,aspect);
    camera.fov=lerp(62,40,smoothstep(aspect,.6,1.6));
    lens=2*Math.tan(camera.fov*PI/360);
    // Leave room below the pier for two lines of dialogue.
    fit=portrait?lerp(.912,1,smoothstep(innerHeight,480,760)):lerp(.896,1,smoothstep(innerHeight,320,510));
    const view=portrait?tall:wide;
    stops.forEach((shore,i)=>place(shore,view[i],10));
    boats.forEach((boat,i)=>{
      place(boat,(portrait?inlets:sails)[i],3.66);
      moorings[i]=boat.position.x;
    });
    lantern.position.set(.38,4.42,-.92).applyMatrix4(stops[0].matrixWorld);
    flockRoot.position.set(-.8,16.1,-42);
    flockRoot.scale.setScalar(min(1,frameWidth/1.7));
  }
  return (renderer,t,reduced)=>{
    if(aspect!==innerWidth/innerHeight || screenHeight!==innerHeight)layout();
    const picnic=stops.at(-1).position,u=smoothstep(t,0,5.95);
    const zoom=lerp(portrait ? .48 : .382,1,u);
    const depth=-picnic.z*lens;
    const pan=picnic.x*(1-u)*.5;
    // Start with Picnic just below center. Share the pan between the
    // camera and lens so the nearest shores move past the distant ones.
    const anchor=lerp(.6,horizon+eye/depth,u);
    camera.position.set(pan,eye,0);
    camera.zoom=1/zoom;
    camera.setViewOffset(innerWidth,innerHeight,
      innerWidth*pan/(depth*aspect*zoom),innerHeight*(.5-anchor+eye/(depth*zoom)),
      innerWidth,innerHeight);
    camera.updateMatrixWorld();
    span.set(aspect,1).multiplyScalar(48*zoom);
    center.copy(picnic).project(camera);
    source.set(center.x*span.x/2,center.y*span.y/2);
    const far=Math.hypot(span.x/2+Math.abs(source.x),span.y/2+Math.abs(source.y));
    radius.value=3+(far+3)*smoothstep(t,.14,6.42);
    storm.visible=t<6.42;
    time.value=t;
    sky(t,camera,.15,portrait?-.058:.03,.052);
    const lit=smoothstep(t,5.28,5.6);
    lantern.visible=lit>0;
    const flash=reduced?0:sin(PI*smoothstep(t,5.44,6.98));
    lantern.scale.setScalar(stops[0].scale.x*(lit*1.58+flash*4.7));
    birds(t);
    for(const [i,boat] of boats.entries()){
      boat.position.x=moorings[i]+boat.scale.x*1.2*(7-t);
      boat.position.y=.035*sin(t*2.7+i);
      boat.rotation.z=.063*sin(2*t+i);
      boat.rotation.y=i?.32:-.27;
    }
    rays.count=0;
    islands.forEach(({group,animate},i)=>{
      if(group.parent!==scene)scene.add(group);
      const shore=stops[i];
      group.position.copy(shore.position);
      group.rotation.copy(shore.rotation);
      group.scale.copy(shore.scale);
      group.visible=true;
      animate?.(t);
      center.copy(shore.position).project(camera);
      const age=radius.value-Math.hypot(center.x*span.x/2-source.x,center.y*span.y/2-source.y);
      if(reduced || age<1 || age>17)return;
      const pulse=sin(PI*(age-1)/16);
      for(let j=0;j<12;j++){
        const a=j*PI/6,d=4.9+age*.099;
        marker.position.set(cos(a)*d,.24+pulse*(j%2?1:2.4),sin(a)*d*.79).applyMatrix4(shore.matrixWorld);
        marker.rotation.set(0,-a,-.52);
        marker.scale.set(.17*pulse,(j%2?.55:1.05)*pulse,.17*pulse).multiplyScalar(shore.scale.x);
        marker.updateMatrix();
        rays.setMatrixAt(rays.count++,marker.matrix);
      }
    });
    rays.instanceMatrix.needsUpdate=true;
    renderer.render(scene,camera);
  };
}
