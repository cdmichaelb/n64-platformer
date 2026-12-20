import * as T from 'three';
import {Batch,skiff} from './scenery.js';

const {sin,cos,PI}=Math;

// Render at sea level in the same units as the islands. The two scales of
// broken reflections move independently of the broad bands of shallow water.
export function ocean(scene,centers) {
  const span=new T.Vector2(),time={value:0};
  const festival={value:false};
  const sea=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{span:{value:span},time,festival,centers:{value:centers}},
    depthWrite:false,
    vertexShader:`
      varying vec2 uvSea;
      void main(){
        uvSea=position.xy*.5+.5;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      uniform float time;
      uniform bool festival;
      uniform vec2 span,centers[${centers.length}];
      varying vec2 uvSea;
      float hash(vec2 p){
        vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
        h+=dot(h,h.yzx+19.19);
        return fract((h.x+h.y)*h.z);
      }
      float ripple(vec2 p,float t){
        p.x+=hash(vec2(floor(p.y),.9))*21.;
        float h=hash(floor(p));
        vec2 q=abs(fract(p)-.5);
        return h*(1.-smoothstep(.24,.34,q.x+q.y*2.3+.125*sin(h*27.+t)));
      }
      void main(){
        vec2 p=(uvSea-.5)*span*vec2(1.,-2.);
        vec2 q=p*.23;
        q.x+=.35*q.y;
        float tile=hash(floor(q)+step(fract(q.x),fract(q.y))*.4);
        float level=uvSea.y+.045*sin(.31*p.x+.21*p.y)+.05*(tile-.5);
        vec3 c=mix(vec3(.025,.32,.65),vec3(.012,.68,.87),smoothstep(-.06,.47,level));
        c=mix(c,vec3(.18,.83,.9),smoothstep(.44,.89,level));
        c=mix(c,vec3(.8,.977,.967),smoothstep(.85,1.14,level));
        if(festival){
          // A violet dusk reflected in the open sea. Keep the luminous
          // shallows and dotted paths legible against the darker water.
          float glow=level+.042*sin(.21*p.x+.3*time);
          c=mix(vec3(.1,.11,.37),vec3(.16,.26,.68),smoothstep(.0,.61,glow));
          c=mix(c,vec3(.55,.24,.7),smoothstep(.48,.86,glow));
          c=mix(c,vec3(1.,.58,.49),smoothstep(.76,1.09,glow));
        }
        c+=.019*(tile-.5);
        float coast=1000.;
        for(int i=0;i<${centers.length};i++){
          vec2 v=(p-centers[i])*vec2(1.,1.37);
          coast=min(coast,dot(v,v));
        }
        float r=sqrt(coast)+.135*sin(2.7*p.x+.54*p.y)+.12*sin(1.9*p.y-.78*p.x);
        float swell=sin(2.1*time-r*7.+.8*p.x);
        c=mix(c,vec3(.01,.84,.83),.83*(1.-smoothstep(5.,8.8,r+.8*tile)));
        c=mix(c,vec3(.29,.956,.86),.64*(1.-smoothstep(5.8,6.05,r+.2*tile)));
        c=mix(c,vec3(.87,1.,.97),.95*(1.-smoothstep(5.09,5.22,r+.085*swell)));
        c+=.25*(1.-smoothstep(.03,.11,abs(r-5.52+.09*swell)))*smoothstep(-.3,.14,swell);
        float a=ripple(p*vec2(.43,.62)+vec2(.04*time,0.),time*1.26);
        float b=ripple(p*vec2(.76,1.21)-vec2(.082*time,0.),time*2.);
        c=mix(c,vec3(.79,1.,1.),a*a*.24+pow(b,4.)*.62);
        c*=1.-.13*smoothstep(.28,.65,length(uvSea-vec2(.5,.56)));
        vec2 cell=p*vec2(.25,.19);
        float flash=max(0.,sin(2.*time+hash(floor(cell))*61.));
        vec2 d=abs(fract(cell)-.5);
        c+=pow(flash,13.)*(1.-smoothstep(.48,1.,min(16.*d.x+97.*d.y,13.*d.y+99.*d.x)));
        gl_FragColor=vec4(c,1.);
      }`,
  }));
  sea.frustumCulled=false;
  sea.renderOrder=-10;
  scene.add(sea);
  return {span,time,festival};
}

// Sample in projected space so the dots stay round and equally spaced on bends.
export function route(scene,material,centers,tall,span) {
  const b=new Batch(),legs=[];
  const points=centers.map(({x,y})=>new T.Vector2(x,y*.5));
  // Keep the dotted path continuous across page boundaries. Bend it
  // sideways on steeper legs to clear the nameplates below each island.
  for(let i=1;i<points.length;i++){
    const a=points[i-1],d=points[i];
    const dx=d.x-a.x,dy=d.y-a.y,reach=.42*dx;
    const turn=Math.sign(a.x)*Math.min(8,1.28*(span.x/2-Math.abs(a.x)));
    const bump=(i%2?1:-1)*(tall?1.23:1.66);
    const [bx,by,cx,cy]=a.x===d.x?[turn,-1.16,turn,1.16]:
      Math.abs(dy)>Math.abs(dx)*1.2?[Math.sign(dx)*6.4,.16*dy,-Math.sign(dx)*6.4,-.16*dy]:
      [reach,bump,-reach,bump];
    const curve=new T.CubicBezierCurve(a,new T.Vector2(a.x+bx,a.y+by),new T.Vector2(d.x+cx,d.y+cy),d);
    const steps=Math.ceil(curve.getLength()/.61);
    legs.push({curve,steps});
    for(let j=1;j<steps;j++) {
      const u=j/steps,{x,y}=curve.getPointAt(u);
      const size=.16;
      for(const [offset,h,r,color] of [[.067,.021,size*1.28,0x187ca0],[0,.035,size,0xfff7c9]]){
        b.lathe(x,h,(y+offset)*2,10,[[0,r,color],[.001,r,color]],{stretch:2});
      }
    }
  }
  return {mesh:b.mesh(scene,material),legs};
}

// Use the same arc lengths and dot indices as the trail. Older saves can
// open several islands together, so keep the whole journey short.
export function routeHop(legs,from,to,age) {
  const hopsPerLeg=Math.ceil(3/(to-from));
  const total=hopsPerLeg*(to-from),period=Math.min(.37,2.4/total);
  const beat=age/period;
  if(beat>=total)return null;
  const index=Math.floor(beat),leg=Math.floor(index/hopsPerLeg);
  const {curve,steps}=legs[from+leg];
  const dot=i=>Math.round(steps*i/hopsPerLeg);
  const hop=index%hopsPerLeg;
  // A parabolic flight followed by a brief planted landing.
  const p=Math.min(1,(beat-index)/.86);
  const u=T.MathUtils.lerp(dot(hop),dot(hop+1),p)/steps;
  const point=curve.getPointAt(u),tangent=curve.getTangentAt(u);
  const height=1.42;
  return {
    point,heading:Math.atan2(tangent.x,2*tangent.y),progress:beat/total,
    away:T.MathUtils.smoothstep(Math.min(u,1-u),0,.24),
    lift:4*height*p*(1-p),
    vy:4*height*(1-2*p)/(.86*period),
  };
}

function cloud(b,x,z,s) {
  for(const [dx,dz,w,h] of [[0,0,3.62,.62],[-1.44,0,1.18,1.24],[.15,0,1.49,1.74],
    [1.65,.21,1.24,.92],[-3.97,0,.43,.19],[2.93,-.19,.64,.53]]){
    const p=(angle,scale,height)=>[x+(dx+cos(angle)*w*scale)*s,height*h*s,z+(dz+w*.23*sin(angle)*scale)*s];
    for(let i=0;i<10;i++){
      const a=i*PI/5,d=(i+1)*PI/5;
      for(const [r,y,u,v,c] of [[.75,-.3,1,.07,0xb6e4f9],[1,.07,.91,.51,0xe2f5ff],[.91,.51,.58,.87,0xfffef6],[.58,.87,0,1,0xfffef6]]){
        b.quad(p(a,r,y),p(d,r,y),p(d,u,v),p(a,u,v),c);
      }
    }
  }
}

// Distant rocks, cloud banks and a pair of skiffs mark open water beyond
// the mapped route. They have no hit targets or course numbers.
export function openWater(scene,material) {
  const banks=new Batch(),rocks=new Batch();
  for(let i=0;i<7;i++){
    const x=sin(i*4)*2.42,z=cos(i*4)*1.21,h=.44+.64*(1+cos(i*7));
    rocks.lathe(x,0,z,8,[[0,1.2,0x86e7ec],[.1,1.14,0x4499be],[h,.58,0x6bb6c6],[h+.1,.51,0x9ae3db]],{stretch:.67});
  }
  cloud(banks,.6,0,1);
  cloud(banks,-2.9,.65,.58);
  cloud(banks,3.5,-.4,.48);
  const base=banks.mesh(scene,material);
  const clouds=[base,...Array.from({length:6},()=>base.clone())];
  const hills=rocks.mesh(scene,material),far=hills.clone();
  scene.add(...clouds.slice(1),far);
  const boats=[0xff4231,0xffa215].map(color=>{
    const sail=new Batch();
    skiff(sail,color);
    sail.tri([1.2,.02,.44],[1.17,.02,-.49],[4.36,.02,.06],0xb4f9ff);
    return sail.mesh(scene,material);
  });
  const ports=[new T.Vector2(),new T.Vector2()];
  function layout({x:w,y:h},tall) {
    const locations=tall ? [
      [-.53,-.364,.63],[.49,-.359,.69],[-.57,-.15,.54],[.56,.015,.69],
      [-.57,.139,.73],[-.5,.513,1.08],[.56,.5,1.02]
    ] : [
      [-.478,-.349,.81],[.5,.363,1.12],[-.59,-.12,1.1],[.59,-.039,1.02],
      [.34,-.392,.55],[-.451,.504,1.81],[.457,.494,1.94]
    ];
    for(const [i,[x,y,s]] of locations.entries()){
      clouds[i].scale.setScalar(s);
      clouds[i].position.set(x*w,2.2,y*h*2+3.8);
    }
    hills.position.set(w*.44,0,h*locations[1][1]*2-1.25);
    far.position.set(-w*.413,0,h*locations[0][1]*2-1.16);
    const docks=tall?[[.347,.39],[-.32,-.329]]:[[-.307,.366],[.304,.37]];
    for(const [i,[x,y]] of docks.entries()){
      boats[i].scale.setScalar(i?.33:.42);
      ports[i].set(x*w,y*h*2);
    }
  }
  function animate(t) {
    for(const [i,ship] of boats.entries()){
      ship.rotation.z=.063*sin(2*t+i);
      ship.position.set(ports[i].x+1.1*sin(t*.19+i),.048*sin(t*2.7+i),ports[i].y+.28*cos(t*.29+i));
      ship.rotation.y=i?.32:-.27;
    }
    for(const [i,c] of clouds.entries()) c.position.y=2.2+.092*sin(.71*t+i);
  }
  return {layout,animate};
}
