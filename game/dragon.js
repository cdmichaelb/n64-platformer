import * as T from 'three';
import {Batch} from './scenery.js';
import {Batch as Model} from './islands.js';
import {voyage,block} from './voyage.js';

const {sin,cos,PI}=Math;
const green=0x179680,emerald=0x06706e,mint=0x38d6a1,ink=0x192246;
const gold=0xffc238,sand=0xffde8d,ivory=0xfff4d4,roof=0x3058bd;
const round=new T.IcosahedronGeometry(1,1),tip=new T.OctahedronGeometry();
const scales=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});

// Pip's escort. Wing membranes fan out from the wrist, the tail
// moves in a travelling wave, and the neck nods just after each downstroke.
function guardian(parent){
  const root=new T.Group();
  parent.add(root);
  function piece(model,group,x,y,z){
    const mesh=model.build(group,scales);
    mesh.castShadow=mesh.receiveShadow=false;
    mesh.position.set(x,y,z);
    return mesh;
  }
  const body=new Model();
  body.add(round,green,0,0,0,1.31,.79,.78,0,0,.14);
  body.add(round,sand,.14,-.32,0,1.08,.52,.64,0,0,.13);
  body.add(round,green,.99,.55,0,.55,.99,.57,0,0,-.44);
  body.add(round,sand,1.25,.51,0,.34,.8,.46,0,0,-.49);
  for(let i=0;i<6;i++){
    const x=i*.35-.92;
    body.add(tip,gold,x,.64+.23*sin(i*.51),0,.21,.45,.155,0,0,.48);
  }
  for(const s of [-1,1]){
    for(const x of [-.68,.68]){
      body.add(round,emerald,x,-.419,.51*s,.38,.426,.32);
      body.rod(green,[x,-.47,.54*s],[x-.24,-.92,.61*s],.209,.8);
      body.add(round,mint,x-.11,-.91,.61*s,.285,.182,.193);
      for(const j of [-1,1])body.add(tip,ivory,x+.114,-.98,.61*s+j*.091,.137,.09,.086);
    }
  }
  piece(body,root,0,0,0);
  const head=new Model();
  head.add(round,mint,.33,.47,0,.83,.821,.8);
  head.add(round,green,1.02,.23,0,.787,.448,.65);
  head.add(round,ivory,1.04,-.03,0,.719,.27,.594);
  head.add(round,ink,1.4,.1,0,.386,.036,.48);
  for(const s of [-1,1]){
    head.add(round,ivory,.56,.623,s*.667,.305,.373,.165);
    head.add(round,ink,.674,.624,s*.782,.166,.233,.096);
    head.add(round,0xffffff,.705,.733,s*.862,.06,.08,.031);
    head.add(round,emerald,1.467,.48,s*.293,.105,.064,.106);
    head.rod(sand,[.01,.897,s*.399],[-.56,1.51,s*.67],.23,.02);
    head.add(tip,green,-.215,.716,.732*s,.526,.217,.228,0,0,-.52);
    head.add(tip,ivory,1.28,.05,.535*s,.069,.156,.065);
    head.rod(gold,[.095,1.32,.14*s],[.05,1.67,s*.302],.091,.74);
    head.add(round,gold,.05,1.69,s*.302,.104,.103,.102);
  }
  head.rod(gold,[.102,1.085,0],[.065,1.42,0],.4,.87);
  head.add(tip,0xd62052,.37,1.27,.11,.102,.162,.135);
  const nod=piece(head,root,1.26,1.03,0);
  const wings=[];
  for(const s of [-1,1]){
    const wing=new Model();
    const elbow=[-.68,.84,1.46*s],knuckle=[-.37,1.25,2.74*s];
    const fan=[[-1.19,1.21,4.3*s],[-1.68,.59,3.5*s],[-2.47,.53,3.31*s],
      [-2.41,.18,2.55*s],[-2.86,-.03,2.27*s],[-2.2,-.18,1.7*s],[-2.12,-.42,1.18*s],[-1.04,-.22,.14*s]];
    wing.rod(emerald,[0,0,0],elbow,.19,.73);
    wing.rod(mint,elbow,knuckle,.137,.72);
    wing.tri(0xe55735,[0,0,0],elbow,fan.at(-1));
    wing.tri(0xf07329,knuckle,elbow,fan.at(-1));
    for(let i=0;i<fan.length-1;i++){
      wing.tri(i%2?0xff9833:0xffbd49,knuckle,fan[i],fan[i+1]);
      if(i%2===0)wing.rod(emerald,knuckle,fan[i],.095,.28,6);
    }
    wing.add(tip,sand,...knuckle,.15,.26,.15);
    wings.push(piece(wing,root,.49,.39,.498*s));
  }
  const tail=[];
  for(let i=0;i<9;i++){
    const b=new Model(),r=.44-.041*i;
    b.add(round,i%2?emerald:green,-.206,0,0,r+.184,r,r);
    b.add(tip,gold,-.18,r,0,.17,.23,.101,0,0,.56);
    if(i===8)b.add(tip,0xff831c,-.49,0,0,.46,.245,.113,0,0,-.25);
    tail.push(piece(b,tail.at(-1)??root,i?-.362:-1,0,0));
  }
  return {root,fly(t){
    for(const [i,m] of wings.entries())m.rotation.x=(i?1:-1)*.84*sin(3.97*t);
    for(const [i,m] of tail.entries()){
      m.rotation.z=.17*sin(3.04*t-i*.55)+.038;
      m.rotation.y=.1*cos(2.4*t-i*.32);
    }
    nod.rotation.z=.089*sin(3.97*t-.85);
  }};
}

function palace(b,x,y,z,s,night=false){
  const p=(u,v,d)=>[x+s*u,y+s*v,z+s*d];
  const windowColor=night?0xffd967:0x283569;
  function turret(u,d,w,h){
    const rows=[[0,w,0xb1919a],[.4,w,ivory],[h-.42,w,0x997791],[h-.23,1.15*w,sand],
      [h,1.21*w,gold],[h+.1,1.31*w,roof],[h+.54*w,.95*w,0x376bde],
      [h+2.3*w,.16*w,0x214794],[h+2.74*w,.08*w,gold],[h+3.33*w,.007]];
    b.lathe(...p(u,0,d),10,rows.map(([v,r,c])=>[s*v,s*r,c]));
    for(const side of [-1,1]){
      const at=(a,v)=>p(u+(side*.34+a)*w,v,d+w*.999);
      b.quad(at(-.142,h-1.48),at(.142,h-1.48),at(.142,h-.94),at(-.142,h-.94),windowColor);
      b.tri(at(-.142,h-.94),at(.142,h-.94),at(0,h-.71),windowColor);
    }
    const v=h+w*3.27;
    b.tri(p(u,v,d),p(u+.96*w,v-.19,d),p(u,v-.37,d),0xf34a40);
  }
  turret(0,-.88,1.24,5.6);
  for(const side of [-1,1]){
    turret(side*1.66,-.17,.89,4.45);
    turret(side*2.58,.75,.74,3.04);
    turret(side*1.09,1.03,.78,2.53);
  }
  b.lathe(x,y,z,10,[[0,s*2.42,ivory],[1.93*s,2.42*s,0xe59e54],[2.1*s,2.55*s,sand]]);
  b.quad(p(-.49,0,2.47),p(.49,0,2.47),p(.49,1.36,2.47),p(-.49,1.36,2.47),0x482448);
  b.tri(p(-.49,1.36,2.47),p(.49,1.36,2.47),p(0,1.77,2.47),0x482448);
}

export function dragonCrown(b,group){
  b.lathe(0,0,0,24,[[0,4.68,0x43757c],[.47,4.89,0xd89240],[.6,4.92,0xffdf8f],
    [.76,4.74,0x378e59],[.94,4.63,0x86c644]],{stretch:.74});
  palace(b,1.15,.94,-.51,.646);
  const {root,fly}=guardian(group);
  root.scale.setScalar(.8);
  root.rotation.y=-.22;
  return t=>{
    fly(t);
    root.position.set(-1.93,3.21+.27*cos(t*2.1),1.08);
  };
}

const sky=`
  void main(){
    vec2 p=screen*vec2(aspect,1.);
    float x=p.x+pan*.0013;
    float h=smoothstep(-.12,.54,p.y);
    #ifdef SECOND_ACT
    vec3 c=mix(vec3(.74,.39,.69),vec3(.036,.063,.29),h);
    c+=vec3(.86,.94,1.)*starlight(p);
    // Two curtains of aurora flow in opposite directions above the peaks.
    for(int i=0;i<2;i++){
      float side=i==0?1.:-1.;
      float u=(p.x+pan*.00054+.28*p.y)*side;
      float t=u+.032*clock;
      float arc=p.y-.22-.073*side-.087*sin(6.*t)-.033*sin(17.*t);
      float rays=.59+.18*sin(52.*u+.7*clock)+.10*cos(139.*u+.6*clock);
      float glow=smoothstep(-.03,.016,arc)*exp(-9.*max(0.,arc));
      c+=glow*rays*(i==0?vec3(.52,.14,.56):vec3(.02,.89,.63));
    }
    #else
    vec3 c=mix(vec3(.97,.85,.63),vec3(.075,.45,.85),h);
    vec3 eve=mix(vec3(1.,.62,.42),vec3(.31,.17,.64),h);
    c=mix(c,eve,smoothstep(.47,.98,progress));
    vec2 u=p-vec2(.35-.75*progress,.237);
    float d=length(u);
    c+=vec3(.45,.44,.178)*exp(-5.*d);
    c=mix(c,vec3(1.,1.,.83),1.-smoothstep(.081,.083,d));
    for(int i=0;i<4;i++){
      float j=float(i);
      float a=x*3.+cos(4.*j)+clock*.013;
      float arc=fract(a*1.8)-.5;
      float y=p.y+.14-.044*j+.057*sin(4.*a+j)+.04*cos(9.*a)-.088*sqrt(max(0.,1.-4.*arc*arc));
      c=mix(c,mix(vec3(.9,.808,.926),vec3(1.,.99,.91),smoothstep(-.132,0.,y)),.73*(1.-smoothstep(0.,.009,y)));
    }
    #endif
    gl_FragColor=vec4(c,1.);
  }`;
const water=`
  void main(){
    vec2 p=uvFloor*vec2(.175,.12)+vec2(.054*clock,0.);
    float v=sin(2.*p.x)+cos(3.*p.y+sin(2.*p.x))+.32*cos(4.*p.y+4.*p.x);
    float h=.51+.25*v;
    #ifdef SECOND_ACT
    vec3 c=mix(vec3(.13,.14,.45),vec3(.53,.40,.84),h);
    c+=vec3(.02,.30,.11)*smoothstep(.1,.8,progress)*h;
    #else
    vec3 c=mix(vec3(.52,.70,.98),vec3(1.,.95,.94),h);
    c=mix(c,vec3(.93,.53,.84),progress*progress*.49);
    #endif
    gl_FragColor=vec4(c+.19*sparkle(p*4.,clock),1.);
  }`;

function kingdom(b,group,mat,i,stage){
  const night=stage.act===2;
  for(let j=0;j<7;j++){
    const h=(14+11*sin(i*7+j*41))*(night ? .58 : 1),x=j*8-24;
    const z=-62+7*sin(i+j);
    b.lathe(x,-4,z,7,[[0,11,0x325587],[h*.68,6,0x5781aa],[h*.81,4,0xe7eaff],
      [h,0,0xe5eefc]]);
  }
  const x=i%2?12:-11,y=1+5*sin(i*4.64),z=-29;
  b.lathe(x,y,z,11,[[-8,.3,0x403b82],[-4,4.7,0x675894],[-1.5,7.14,0x965070],
    [-.37,7.64,0x2f9b6b],[.1,7.99,0x84d046]],{stretch:.71});
  if(i%3!==2)palace(b,x,y,z,1.09+.28*sin(i*2),night);
  for(let j=0;j<9;j++){
    const u=x+2.39*cos(j*3.4)+4.43*(j%2?1:-1),d=z+2.67*sin(j*4);
    b.lathe(u,y,d,8,[[0,.29,0x6a3453],[1,.28,green],[1.16,1.31,0x17825b],
      [2.87,.94,0x60c354],[4.42,.07]]);
  }
  // Split the floating cliffs into an upper lawn and a trail of fragments.
  for(let j=0;j<5;j++){
    const u=-x-9+4*j,h=4+7*sin(i+4*j),r=1.51+.74*sin(i*3+j*16);
    b.lathe(u,h,-18-2*j,6,[[-1.7*r,.16,0x534986],[-.2*r,r,0x4b9f7a],[0,1.03*r,0x92d568]]);
  }
}

function terrace(b,deck,{left:l,right:r,top:y,mat},index){
  const jade=mat==='jade',w=r-l,x=(r+l)/2;
  const n=Math.ceil(w/1.67);
  block(deck,x,y-.45,0,w-.12,.65,3.72,jade?0x156868:0x906e87);
  block(deck,x,y-.19,0,w,.37,3.9,jade?0x4ad4b5:0xfff1ca);
  block(deck,x,y-.35,0,w,.12,3.93,gold);
  block(deck,x,y-.85,0,w-.09,.21,3.89,jade?0x29aca0:0xffdaa1);
  for(let i=0;i<n;i++){
    const u=l+(i+.5)*w/n;
    block(deck,u,y-.58,1.91,.24,.24,.073,gold,PI/4);
    block(deck,u,y-.58,1.969,.141,.141,.066,jade?0x1acece:0x6259d5,PI/4);
    if(i%2===0){
      b.lathe(u,y,-.064,7,[[-3.9-.95*sin(i*12),.1,0x504082],[-1.63,1.17,0x836985],
        [-.89,1.6,0xab8782]]);
    }
    if(i%3===0){
      b.lathe(u,y,-1.52,8,[[0,.19,gold],[.22,.147,ivory],[.92,.102,roof],[1.03,.185,gold],[1.3,.02]]);
    }
  }
  if(index%4===0)for(let j=0;j<7;j++){
    const u=l+.44+j*.43;
    b.lathe(u,y,-1.33,6,[[0,.21,green],[.29,.25,0xee5190],[.47+.16*cos(j),.11,0xff90b2]]);
  }
}

export function createDragon(scene,stage){
  const night=stage.act===2;
  const draw=voyage(scene,stage,{sky,water,section:kingdom,landing:terrace,
    tint:night?0xd1c3ff:null,fog:night?[0x484184,15,89]:[0xd7c5ea,27,94]});
  const {root,fly}=guardian(scene);
  root.scale.setScalar(1.24);
  root.rotation.y=-.31;
  return (time,camera,reduced,run)=>{
    draw(time,camera,reduced,run);
    const {x,y}=camera.position,t=reduced?0:time;
    const u=x/stage.finish;
    const glide=.42*cos(.086*t)+.09*sin(.18*t);
    const reach=night?Math.min(1,camera.aspect*1.15):1;
    root.position.set(x+reach*((.22+glide)*10+2.1*cos(u*24)),y+.26*cos(3.97*t)+.57*sin(.677*t),-14.5-2.4*sin(.203*t));
    root.rotation.z=.081*sin(3.97*t+.64);
    fly(t);
  };
}
