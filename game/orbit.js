import * as T from 'three';
import {Batch} from './scenery.js';

const {sin,cos,PI}=Math;
const ink=0x101842,steel=0x475799,porcelain=0xe0edff,cyan=0x53f7ff,orange=0xff6432;
const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});

// A slow turn past the night side of the station to the sunlit terminator.
function stars(scene){
  const uniforms={clock:{value:0},offset:{value:0},aspect:{value:1},dawn:{value:0}};
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      uniform float aspect,offset;
      void main(){
        p=.5*position.xy*vec2(aspect,1.)+vec2(offset,0.);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float clock,dawn;
      float hash(vec2 cell){
        vec3 a=fract(cell.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 q){
        vec2 s=floor(q),u=smoothstep(0.,1.,fract(q));
        return mix(mix(hash(s),hash(s+vec2(1,0)),u.x),
                   mix(hash(s+vec2(0,1)),hash(s+1.),u.x),u.y);
      }
      float stars(vec2 q,float rays){
        vec2 cell=floor(q);
        float f=hash(cell);
        vec2 d=abs(fract(q)-.16-.68*vec2(hash(cell+2.),hash(cell-2.)));
        float pulse=.76+.24*sin(2.4*clock+f*233.);
        float r=length(d)*(1.1-.6*f);
        float flare=min(d.x+7.*d.y,d.y+7.*d.x);
        return step(.73+.14*rays,f)*pulse*(1.-smoothstep(.012,.058,r)+
          rays*(1.-smoothstep(.025,.21,flare))+.22*(1.-smoothstep(0.,.18,r)));
      }
      void main(){
        vec2 q=p*vec2(3.3,5.2);
        float gas=.55*noise(q)+.28*noise(q*2.4)+.17*noise(q*5.4);
        float band=abs(p.y-.22*sin(p.x*3.+.7)+.5*(gas-.5));
        float cloud=pow(1.-smoothstep(.015,.39,band),2.)*(.18+.82*gas);
        vec3 c=mix(vec3(.027,.03,.17),vec3(.14,.109,.39),gas);
        c+=mix(vec3(.06,.33,.57),vec3(.44,.06,.51),.5+.5*sin(5.*p.x))*cloud;
        c+=vec3(.66,.9,1.)*(stars(p*53.,0.)*.65+stars(p*14.,1.)*.87);
        float horizon=1.-smoothstep(-.55,-.04+.21*dawn,p.y+.06*cos(p.x*4.));
        c=mix(c,mix(vec3(.12,.33,.81),vec3(1.,.37,.47),dawn),horizon);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=-10;
  scene.add(sky);
  return (x,aspect,t,dawn)=>{
    uniforms.clock.value=t;
    uniforms.offset.value=x*.00145;
    uniforms.aspect.value=aspect;
    uniforms.dawn.value=dawn;
  };
}

// Latitude bands wrap behind a tilted, broken ring system. Both the island
// and the distant planets use the same little orrery at different scales.
export function planet(b,x,y,z,r,tilt,blue=false){
  const bands=blue?[0x373286,0x437ad9,0x439bf5,0x99ebff,0x418ada,0x315fc4,0x7dcaff,0x70f2ff]:
    [0x963884,0xca5092,0xff806e,0xffbf82,0xe3656c,0xf68260,0xffb87e,0xffdf97];
  const p=(u,v,d)=>[x+r*(u*cos(tilt)-v*sin(tilt)),y+r*(v*cos(tilt)+u*sin(tilt)),z+r*d];
  const circle=(a,w,h)=>p(cos(a)*w,h-.19*sin(a)*w,sin(a)*w);
  const sphere=(a,h)=>p(cos(a)*cos(h),sin(h),sin(a)*cos(h));
  for(let i=0;i<48;i++){
    const a=i*PI/24,k=(i+1)*PI/24;
    for(let j=0;j<18;j++){
      const h=(j-9)*PI/18,n=h+PI/18;
      const sun=.41+.63*Math.max(0,sin(h)*.62+cos(h)*(.47*sin(a)-.69*cos(a)));
      b.quad(sphere(a,h),sphere(k,h),sphere(k,n),sphere(a,n),bands[[0,1,2,1,2,3,2,4,4,5,6,5,5,6,7,6,7,6][j]],sun);
    }
    for(const [inner,outer,tint] of [[1.16,1.23,0xb181e4],[1.25,1.56,0xe6caff],[1.56,1.71,0xfff3c5],[1.79,1.84,0xffca75]]){
      b.quad(circle(a,inner,0),circle(k,inner,0),circle(k,outer,0),circle(a,outer,0),tint,
        cos(a)>.39 && sin(a)<0?.55:1);
    }
  }
}

function box(b,x,y,z,w,h,d,c){
  const l=x-w/2,r=x+w/2,f=z+d/2,k=z-d/2,u=y+h;
  b.quad([l,y,f],[r,y,f],[r,u,f],[l,u,f],c);
  b.quad([l,y,k],[l,y,f],[l,u,f],[l,u,k],c,.75);
  b.quad([r,y,k],[r,y,f],[r,u,f],[r,u,k],c,.52);
  b.quad([l,u,k],[r,u,k],[r,u,f],[l,u,f],c,1.23);
}

export function rocket(b,x,y,z,s){
  const p=(u,v,d)=>[x+u*s,y+v*s,z+d*s];
  const rows=[[0,.51,ink],[.29,.35,orange],[.51,.52,steel],[.64,.65,porcelain],
    [2.56,.65,0xffb24d],[2.7,.64,porcelain],[3.32,.56,orange],[3.89,.32,0xff342e],[4.35,0]];
  b.lathe(x,y,z,14,rows.map(([h,w,c])=>[h*s,w*s,c]));
  for(const side of [-1,1]){
    const a=p(side*.54,1.67,0),k=p(side*1.21,.82,0),h=p(side*1.23,0,0),m=p(side*.42,.62,0);
    b.quad(a,k,h,m,0xfe4935);
    b.tri(a,k,p(side*.69,.68,.28),0xff9250);
    b.tri(k,h,p(side*.69,.68,.28),0xc22d50);
  }
  for(const [w,d,c] of [[.43,.65,steel],[.32,.67,ink],[.25,.69,cyan]]){
    const point=i=>p(w*cos(i*PI/6),1.94+w*sin(i*PI/6),d);
    for(let i=0;i<12;i++)b.tri(p(0,1.94,d),point(i),point(i+1),c);
  }
}

function satellite(b){
  box(b,0,-.09,0,9,.18,.23,steel);
  for(const side of [-1,1]){
    box(b,3.23*side,-1.08,0,3.9,2.16,.16,0x81beff);
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      box(b,(1.69+i*.77)*side,-1+j*.69,.108,.7,.62,.071,(i+j)%2?0x334cc5:0x552ba3);
    }
  }
  b.lathe(0,0,0,10,[[-1,.55,orange],[-.68,.77,porcelain],[.44,.77,steel],[.65,.66,orange],
    [.79,.64,ink],[.86,.45,steel],[1.33,1.19,0x97affd],[1.4,1.25,porcelain]]);
  b.lathe(0,1.4,0,6,[[0,.07,steel],[.8,.05,orange],[.93,.16,orange],[1,.04]]);
  box(b,0,-.26,.77,.81,.34,.09,ink);
  box(b,0,-.17,.83,.63,.16,.05,cyan);
}

// A slowly turning habitat wheel marks the long crossings. Each spoke,
// cabin and window shares one pivot and one draw call.
function habitat(scene){
  const b=new Batch();
  const polar=(i,r,d)=>[r*sin(i*PI/32),r*cos(i*PI/32),d];
  for(let i=0;i<64;i++){
    const strip=(inner,outer,z,w,color,from=i,to=i+1)=>{
      b.quad(polar(from,inner,z),polar(to,inner,z),polar(to,outer,w),polar(from,outer,w),color);
    };
    strip(0,1.44,1.86,1.65,0x5368a0);
    strip(1.44,1.87,1.65,.86,0x8ccde4);
    strip(1.87,2.24,.86,0,steel);
    strip(2.24,2.24,0,-.72,ink);
    if(i%8===0){
      strip(1.84,6.91,.04,.02,0x7d87b0,i-1.1,i+1.1);
      strip(2.48,6.7,.07,.07,0x353b70,i-.63,i+.63);
      strip(6.51,8.53,.76,.76,0xd07954,i-.68,i+.68);
    }
    strip(6.75,6.75,-.6,.6,ink);
    strip(6.75,8.27,.6,.6,i%4?0x94a3cd:0x7685b4);
    strip(7.07,7.97,.64,.64,0x36365f);
    strip(7.37,7.7,.68,.68,i%3?0x47eaff:0xffd595,i+.14,i+.86);
    strip(8.27,8.27,.6,-.6,steel);
    strip(8.27,8.52,0,0,0x6d6ed4);
  }
  const wheel=b.mesh(scene,material);
  const crossings=[355,740,1110,1530,1880,2170];
  return (camera,t,pan)=>{
    const {x,y}=camera.position;
    const i=crossings.findIndex(at=>Math.abs(at-pan)<170);
    wheel.visible=i>=0;
    if(!wheel.visible)return;
    wheel.position.set(x+.47*(crossings[i]-pan),y-9+4*sin(i*3.7),-43);
    wheel.rotation.set(.24,i%2?.88:-.6,t*.105,'YXZ');
  };
}

function orrery(scene) {
  const clear=material.clone();
  clear.fog=false;
  const worlds=[false,true].map((ice,i)=>{
    const b=new Batch();
    planet(b,0,0,0,1,ice?-.32:.35,ice);
    for(const side of [-1,1]){
      const w=side===1?.18:.11;
      b.lathe(1.63*side,.78*side*(i?1:-1),-.44,12,[
        [-w,0,0x8365b9],[-.42*w,.91*w,0xb7adf0],[.5*w,.91*w,0xffdfcf],[w,0]]);
    }
    return b.mesh(scene,clear);
  });
  const sat=new Batch();
  satellite(sat);
  const probe=sat.mesh(scene,material);
  probe.scale.setScalar(.69);
  const wrap=(u,size)=>u-size*Math.floor(u/size+.5);
  return (camera,t,pan)=>{
    const {x,y}=camera.position;
    const height=2*115*Math.tan(camera.fov*PI/360);
    for(const [i,world] of worlds.entries()){
      const h=wrap(.215-pan*.0024+1.59*i,3.18);
      world.scale.setScalar(height*(i?.097:.154));
      world.position.set(x+height*h,y-16.6+height*(i?.226:.166),-97);
    }
    probe.position.set(x+wrap(-21-.136*pan+1.53*t,84),y+1.1+2.54*sin(.15*t),-38);
    probe.rotation.set(.18,.25*cos(.42*t),-.25+.14*sin(.35*t));
  };
}

// Parallax hangars sit well behind the running lane. Wrap the same four
// sections across the horizon instead of building a 2,200-unit city.
function colony(scene){
  const pieces=[];
  for(let i=0;i<4;i++){
    const b=new Batch();
    for(let j=0;j<18;j++){
      const x=-28+j*3.4,h=6+2.7*sin(i+4*j)+1.7*cos(i*4+j*1.38);
      b.lathe(x,-10,-11,7,[[0,9,0x322269],[h,6,0x544790],[h+1.8,3,0x7d77c0],[h+2.51,0]]);
    }
    for(let j=0;j<7;j++){
      const x=-24+j*8,h=2+1.56*cos(j*2.1+i),z=-2-1.5*cos(j);
      box(b,x,-12,z,7.4,11+h,5,0x363261);
      box(b,x,h-1,z,7.8,.52,5.4,0x9099d2);
      for(let k=0;k<8;k++)box(b,x-3+k*.84,h-2.37,z+2.6,.55,.55,.12,k%3?0x79b7e3:0xffa36c);
      if(j===3 && i%2===0){
        rocket(b,x,h-.47,z,2.71);
      }else if(j%2){
        b.lathe(x,h-.45,z,14,[[0,3.72,0x848ac5],[.61,3.59,0x36446e],[.9,3.58,0x217bbf],
          [1.95,3.28,0x2da4e7],[2.96,2.53,0x74dafe],[3.66,1.37,0x74dafe],[3.87,.12]]);
      }else{
        const a=h+2.2+4.1*cos(j*7+i)**2;
        b.lathe(x,h-.46,z,8,[[0,1.25,0x575694],[2,1.25,0x9c9ed0],[2.48,.53,steel],
          [a,.47,0x4c4987],[a+.4,1.43,0x86eeef],[a+.72,1.44,steel],[a+1,1.71,0x818cca],
          [a+1.4,.67,steel],[a+1.57,.1,0x8b84bd],[a+3,.07,0xfa317b],[a+3.26,.24,0xff6945]]);
      }
    }
    pieces.push(b.mesh(scene,material));
  }
  return ({position:{x,y}},pan)=>{
    pieces.forEach((mesh,i)=>{
      const offset=i*56+14-.68*pan;
      mesh.position.set(x+offset-224*Math.round(offset/224),-14+.33*y,-31);
    });
  };
}

function crater(b,x,y,z,r){
  const p=(i,w,h)=>[x+r*w*cos(i*PI/6),y+h,z+r*w*sin(i*PI/6)];
  for(let i=0;i<12;i++){
    b.quad(p(i,1,0),p(i+1,1,0),p(i+1,.75,.09),p(i,.75,.09),i<6?0xbcbde0:0x807cae);
    b.tri(p(i,.75,.09),p(i+1,.75,.09),[x,y+.02,z],i<6?0x5e659a:0x45416d);
  }
}

function moonrock(b,w){
  const n=Math.ceil(w/1.1),l=-w/2;
  const colors=[0x464085,0x57518c,0x8075ad,0x71689c];
  const p=(i,j,side)=>{
    const v=sin(i*37+j*71+side);
    const x=l+w*i/n;
    return [x*[1,1,.97,.53][j],[0,-.32,-1.38+.39*v,-3.36+.91*v][j],
      side*[1.94,1.89,1.7+.15*v,.56+.24*v][j]];
  };
  for(let i=0;i<n;i++){
    b.quad(p(i,0,1),p(i+1,0,1),p(i+1,0,-1),p(i,0,-1),i%3?0xbcbfdf:0xb7b9dc);
    for(const side of [-1,1])for(let j=0;j<3;j++){
      const a=p(i,j,side),d=p(i+1,j,side),c=p(i+1,j+1,side),e=p(i,j+1,side);
      b.tri(a,d,c,j?colors[(5*i+j)%4]:0xe2efff);
      b.tri(a,c,e,j===2?0x393769:j?colors[(i+1)%4]:0xb4b8e7);
    }
    if(i%2===1)crater(b,l+(i+.23)*w/n,.008,(i%4-2)*1.06,.45+.23*sin(i*3));
    if(i%3===1){
      const x=l+(i+.55)*w/n;
      for(const side of [-1,1]){
        b.lathe(x+side*.16,-1.59,1.69,5,[[0,.13,0x12b5e3],[.35,.15,cyan,side*.08],[.65,.01,0xe4ffff,side*.12]]);
      }
    }
  }
  for(const i of [0,n])for(let j=0;j<3;j++)
    b.quad(p(i,j,-1),p(i,j,1),p(i,j+1,1),p(i,j+1,-1),colors[j]);
}

function dockingBay(b,w){
  box(b,0,-1.23,0,w-.43,1,3.42,ink);
  box(b,0,-.39,0,w,.23,3.9,0x8eaed9);
  box(b,0,-.38,1.962,w,.08,.017,cyan);
  const n=Math.ceil(w/2);
  for(let i=0;i<n;i++){
    const x=(i+.5)*w/n-w/2;
    box(b,x,-.19,0,w/n-.046,.19,3.91,porcelain);
    box(b,x,-1.03,1.7,w/n-.3,.5,.07,steel);
    for(let j=0;j<3;j++)box(b,x-.34+j*.34,-.89,1.756,.21,.18,.044,(i+j)%5?cyan:orange);
  }
  for(const side of [-1,1]){
    const x=side*(w/2-.91);
    box(b,x,-.26,1.98,.57,.26,.09,orange);
    b.lathe(x,0,0,10,[[-2.47,.09,0x3573ee],[-1.78,.52,cyan],[-1.59,.6,ink],
      [-1.52,.72,orange],[-1.32,.68,steel],[-1.18,.5]]);
  }
}

function booster(b,x,y){
  box(b,x-.6,y-.81,0,3.04,.86,4.08,ink);
  for(const h of [-.81,-.12])box(b,x-.6,y+h,2.05,3.04,.11,.05,cyan);
  for(let j=0;j<3;j++)for(const side of [-1,1]){
    const a=x-1.34+j*.93;
    const top=(u,v)=>[a+u-.76*v,y+.072,side*v*1.91];
    const front=(u,v)=>[a+u-.33*v,y-.411+side*v*.268,2.09];
    for(const p of [top,front])b.quad(p(-.03,0),p(.43,0),p(.43,1),p(-.03,1),cyan);
  }
}

function platforms(scene,stage){
  // Reuse matching decks across the route. The bright edge marks the
  // exact collision surface, independent of the overhanging rocket engines.
  const decks=new Map();
  for(const {left,right,top,mat} of stage.spans){
    const width=right-left,x=(left+right)/2;
    const key=mat+width.toFixed(3);
    if(decks.has(key)){
      const copy=decks.get(key).clone();
      copy.position.set(x,top,0);
      scene.add(copy);
    }else{
      const b=new Batch();
      if(mat==='moon')moonrock(b,width);
      else dockingBay(b,width);
      decks.set(key,b.mesh(scene,material));
      decks.get(key).position.set(x,top,0);
    }
  }
}

export function createBoostStrips(scene,stage){
  const lanes=new Batch();
  for(const x of stage.boosts)booster(lanes,x,stage.floorAt(x).top);
  lanes.mesh(scene,material);
}

export function createOrbit(scene,stage){
  const sky=stars(scene),planets=orrery(scene),base=colony(scene),wheel=habitat(scene);
  platforms(scene,stage);
  scene.fog=new T.Fog(0x2b286b,30,87);
  const night=new T.Color(0x2b286b),day=new T.Color(0xff8071);
  return (time,camera,reduced)=>{
    const x=camera.position.x,t=reduced?0:time;
    // Keep the six habitats and the planets in island coordinates, even
    // though the second launch pad becomes the new local origin.
    const pan=(stage.start??0)+x;
    const progress=stage.act ? (stage.act-1+x/stage.finish)/2 : x/stage.finish;
    const dawn=T.MathUtils.smoothstep(progress,.34,.99);
    sky(pan,camera.aspect,t,dawn);
    scene.fog.color.lerpColors(night,day,dawn);
    planets(camera,t,pan);
    wheel(camera,t,pan);
    base(camera,pan);
  };
}
