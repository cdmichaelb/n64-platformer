import {Batch} from './scenery.js';
import {voyage,block} from './voyage.js';

const {sin,cos,PI}=Math;
const ink=0x271531,plum=0x4c2652,bronze=0x9b4525,brass=0xe49331,gold=0xffcf62;
const patina=0x168586,light=0xffea93;

// All clock parts live in a common XY plane. Bevel the faces, leave
// holes between the spokes, and revolve each wheel about its own axle.
export function gear(b,teeth,r=1,edge=gold,face=brass){
  const point=(a,u,z)=>[r*u*cos(a),r*u*sin(a),z*r];
  const step=PI*2/teeth;
  for(let i=0;i<teeth;i++){
    const a=i*step;
    const band=(l,h,c,z=.15,k=z,p=a,q=a+step)=>
      b.quad(point(p,l,z),point(q,l,z),point(q,h,k),point(p,h,k),c);
    band(.13,.31,face);
    band(.31,.38,edge);
    band(.62,.69,bronze);
    band(.69,.84,face);
    band(.84,.88,edge);
    band(.88,.88,bronze,-.13,.15);
    // Recess the spokes behind the rim and raise the teeth above it.
    if(i%2===0)band(.34,.69,face,.115,.115,a,a+step*.68);
    const p=a+.21*step,q=a+.79*step;
    band(.85,1.07,bronze,-.12,-.12,p,q);
    band(1.07,1.07,bronze,-.12,.15,p,q);
    for(const u of [p,q])b.quad(point(u,.85,-.12),point(u,1.07,-.12),point(u,1.07,.15),point(u,.85,.15),bronze);
    band(.84,1.02,face,.18,.18,p,q);
    band(1.02,1.07,edge,.18,.15,p,q);
    band(0,.15,ink,.17,.17);
  }
}

function dial(b,group,mat,x,y,z,r){
  const point=(i,u,d)=>[x+sin(i*PI/24)*u*r,y+cos(i*PI/24)*u*r,z+d*r];
  for(let i=0;i<48;i++){
    b.tri(point(0,0,0),point(i,1,0),point(i+1,1,0),i%2?0xffdc8a:0xffe299);
    for(const [a,c,col] of [[.93,1.01,ink],[1.01,1.11,brass],[1.11,1.15,0xffeda5]]){
      b.quad(point(i,a,.01),point(i+1,a,.01),point(i+1,c,.01),point(i,c,.01),col);
    }
    const long=i%4===0,w=long?.38:.095,h=long?.68:.83;
    b.quad(point(i-w,.9,.02),point(i+w,.9,.02),point(i+w,h,.02),point(i-w,h,.02),ink);
  }
  const hands=[.79,.54].map((size,i)=>{
    const hand=new Batch();
    hand.tri([-.078*r,0,0],[0,size*r,0],[.078*r,0,0],ink);
    hand.tri([-.078*r,0,0],[0,-.215*r,0],[.078*r,0,0],ink);
    const mesh=hand.mesh(group,mat);
    mesh.position.set(x,y,z+(.04+.009*i)*r);
    return mesh;
  });
  return t=>{
    hands[0].rotation.z=-.86-t*.42;
    hands[1].rotation.z=1.23-t*.035;
  };
}

function tower(b,group,mat,x,y,z,s){
  const p=(u,v,d)=>[x+s*u,y+s*v,z+s*d];
  const rows=[[0,1.75,bronze],[.27,1.78,brass],[.34,1.56,0x773a36],[2.33,1.56,ink],
    [2.38,1.79,brass],[2.54,1.77,0x503040],[4.83,1.77,ink],[4.94,1.98,brass],
    [5.1,1.92,patina],[5.82,.94,ink],[5.92,1.05,bronze],[6.53,.88,brass],
    [6.6,1.07,0x15838a],[7.69,.21,brass],[8.25,.04]];
  b.lathe(x,y,z,4,rows.map(([h,w,c])=>[h*s,w*s,c]),{phase:PI/4});
  for(const d of [-1,-.44,.44,1]){
    b.quad(p(d-.078,.35,1.12),p(d+.078,.35,1.12),p(d+.078,2.33,1.12),p(d-.078,2.33,1.12),brass);
  }
  for(const side of [-1,1]){
    for(const u of [-.73,0,.73]){
      const face=(a,h)=>side===1?p(u+a,h,1.14):p(1.14,h,u+a);
      b.quad(face(-.15,.71),face(.15,.71),face(.15,2),face(-.15,2),light);
      b.tri(face(-.15,2),face(.15,2),face(0,2.22),light);
    }
    b.lathe(...p(side*1.21,4.93,1.21),6,[[0,.15*s,brass],[.87*s,.01]]);
  }
  return dial(b,group,mat,...p(0,3.68,1.27),s*.99);
}

function wheel(group,mat,x,y,z,r,n,verdigris=false){
  const b=new Batch();
  gear(b,n,r,verdigris?0x70e4d6:gold,verdigris?patina:brass);
  const mesh=b.mesh(group,mat);
  mesh.position.set(x,y,z);
  return mesh;
}

export function clockworkSpire(b,group,mat){
  b.lathe(0,0,0,24,[[0,4.98,0x70302b],[.27,4.88,brass],[.42,4.8,ink],[.68,4.75,patina],
    [.85,4.51,gold],[1,4.36,bronze]],{stretch:.73});
  const tick=tower(b,group,mat,0,1,-.34,.693);
  const a=wheel(group,mat,-2.18,2.01,.62,1.5,16),c=wheel(group,mat,2.08,1.86,.68,1.35,14,true);
  for(let i=0;i<16;i++){
    const t=i*PI/8;
    b.lathe(4.3*sin(t),.94,3.12*cos(t),7,[[0,.18,ink],[.26,.184,gold]]);
  }
  return t=>{tick(t);a.rotation.z=-t*.36;c.rotation.z=t*.46;};
}

const sky=`
  void main(){
    vec2 p=screen*vec2(aspect,1.);
    float u=progress;
    float h=smoothstep(-.23,.57,p.y+.06*sin(4.*p.x+.004*pan));
    #ifdef SECOND_ACT
    vec3 c=mix(vec3(.65,.24,.53),vec3(.035,.03,.22),h);
    c+=vec3(.72,.86,1.)*starlight(p);
    // The moon is the last dial of the Spire, with twelve marks around
    // its halo. The crescent travels over the rooftops toward the bell.
    vec2 d=p-vec2((-.09+.40*u)*min(1.,.56*aspect),.282+.043*sin(u*4.));
    float radius=length(d);
    c+=vec3(.18,.34,.44)*exp(-6.*radius);
    float arc=1.-smoothstep(.001,.003,abs(radius-.155));
    float tick=smoothstep(.94,.99,cos(12.*atan(d.x,d.y)));
    c+=vec3(.86,.72,.4)*(.45*arc+tick*(1.-smoothstep(.009,.013,abs(radius-.146))));
    float crescent=(1.-smoothstep(.112,.115,radius))*smoothstep(.089,.092,length(d-vec2(.047,.035)));
    c=mix(c,vec3(1.,.95,.73),crescent);
    #else
    vec3 a=mix(vec3(1.,.49,.21),vec3(.41,.24,.55),u);
    vec3 c=mix(a,mix(vec3(.33,.106,.41),vec3(.051,.042,.2),u),h);
    vec2 d=p-vec2(.3-.63*u,.22+.052*cos(u*8.));
    float radius=length(d);
    c+=vec3(.57,.29,.08)*exp(-5.*radius);
    c=mix(c,vec3(1.,.881,.49),1.-smoothstep(.132,.135,radius));
    for(int j=0;j<4;j++){
      float i=float(j);
      float x=p.x+pan*.002+i*1.17+clock*.006;
      float strand=abs(p.y+.097-.107*i-.021*sin(x*8.)-.013*sin(24.*x));
      c=mix(c,vec3(1.,.618,.4),.23*(1.-smoothstep(.003,.02,strand)));
    }
    #endif
    gl_FragColor=vec4(c,1.);
  }`;
const water=`
  void main(){
    vec2 p=uvFloor;
    float f=.5+.5*sin(.97*p.x+.71*sin(.43*p.y)+.8*clock+.9*cos(.63*p.y));
    #ifdef SECOND_ACT
    vec3 c=mix(vec3(.08,.04,.27),vec3(.17,.49,.71),f);
    c+=vec3(.99,.84,.55)*sparkle(p*vec2(.33,1.),clock);
    gl_FragColor=vec4(mix(c,vec3(.36,.17,.46),smoothstep(1.,50.,-p.y)),1.);
    #else
    vec3 c=mix(vec3(.37,.087,.201),vec3(1.,.42,.114),f);
    c+=.32*vec3(1.,.7,.26)*sparkle(p*vec2(.33,1.),clock);
    gl_FragColor=vec4(mix(c,vec3(.91,.31,.28),smoothstep(1.,50.,-p.y)),1.);
    #endif
  }`;

function district(b,group,mat,i,stage){
  const anim=[];
  const night=stage.act===2;
  // Stepped silhouettes cut into the horizon behind the machinery.
  for(let j=0;j<13;j++){
    const h=7+6*cos((i+j)*3.57),x=-24+j*4,z=-48+sin(j*7)*6;
    b.lathe(x,-4,z,4,[[0,4,0x42244d],[h,4,0x241534],[h+.44,4.3,0x551e40],
      [h+3,1.03,0x341942],[h+5,.21]],{phase:PI/4});
    for(let k=0;k<4;k++){
      const u=x-1.8+1.17*k;
      b.quad([u,h-6,z+3],[u+.51,h-6,z+3],[u+.51,h-4.64,z+3],[u,h-4.64,z+3],night?0xffdd79:0xff9d38);
    }
  }
  if(i%3!==2)anim.push(tower(b,group,mat,11,-4,-24,i===0?1.84:2.69+.38*sin(i*2)));
  // A hanging pendulum sweeps behind the escapement.
  const pb=new Batch();
  pb.lathe(0,-13,0,9,[[0,1.19,bronze],[.44,1.52,gold],[1.22,1.51,brass],[1.6,.23,brass],[13,.13]]);
  const pendulum=pb.mesh(group,mat);
  pendulum.position.set(-14,18,-24);
  const radius=3.8+i%4;
  const a=wheel(group,mat,-7,3,-15,radius,20,night);
  const c=wheel(group,mat,-7+radius*1.47,3.1,-15,radius*.5,10,!night);
  for(let j=0;j<3;j++){
    const x=-18+j*17,h=7+j*3;
    b.lathe(x,-4,-33,10,[[0,1.38,bronze],[h,1.24,brass],[h+.22,1.45,ink],
      [h+2,1.27,0x723036],[h+2.35,1.64,brass],[h+2.67,1.62]]);
  }
  return t=>{
    for(const tick of anim)tick(t+i*7);
    a.rotation.z=t*.17;c.rotation.z=-.34*t+.16;
    pendulum.rotation.z=.44*sin(1.68*t+i);
  };
}

function landing(b,deck,{left:l,right:r,top:y,mat},i){
  const w=r-l,x=(l+r)/2,c=mat==='brass'?0xe59e3a:0xd36139;
  block(deck,x,y-.41,0,w-.11,.74,3.72,ink);
  block(deck,x,y-.24,0,w,.47,3.88,c);
  block(deck,x,y-.046,0,w,.087,3.91,mat==='brass'?0xffde77:0xff9b56);
  block(deck,x,y-.774,0,w-.12,.135,3.79,0x9e4c26);
  const n=Math.ceil(w/1.49);
  for(let j=0;j<n;j++){
    const a=l+w*(j+.5)/n;
    block(deck,a,y-.28,1.942,.15,.15,.063,0x553348,PI/4);
    block(deck,a,y-.57,1.88,w/n-.18,.075,.06,0xffcb61);
    block(deck,a,y-.94,0,w/n*.55,.26,3.33,0x793634);
  }
  for(const side of [-1,1]){
    const a=x+side*(w/2-.66);
    b.lathe(a,-4,0,10,[[0,.44,plum],[y+1.7,.44,bronze],[y+1.95,.7,brass],
      [y+2.37,.74,ink],[y+2.5,.52,0x6b3038],[y+3,.52]]);
    if(i%3!==1){
      b.lathe(a,y,-1.62,8,[[0,.14,bronze],[.94,.09,brass],[1.04,.2,light],
        [1.44,.15,ink],[1.6,.02]]);
    }
  }
}

export function createClock(scene,stage){
  const fog=stage.act===2?[0x39316a,16,84]:[0x6b385d,24,93];
  return voyage(scene,stage,{sky,water,fog,section:district,landing});
}
