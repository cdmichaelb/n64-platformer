import * as T from 'three';
import {Batch} from './scenery.js';
import {voyage,block,waterline} from './voyage.js';
import {pagoda,paper} from './voyage-models.js';

const {sin,cos}=Math;
const vermilion=0xe62734,ink=0x231941,gold=0xffba28;

const sky=`
  // Time offsets separate the quick bloom from the slow fall of the sparks.
  vec3 bloom(vec2 p,float u,vec3 c){
    float a=atan(p.y,p.x);
    float r=length(p);
    float age=1.-pow(1.-u,3.);
    float spread=(.13+.023*sin(7.*a)+.018*cos(14.*a))*age;
    float spokes=abs(fract(a*3.81972+.5)-.5);
    float ray=spokes*3.8+abs(r-spread)*48.;
    float flare=1.-smoothstep(.32,1.,ray);
    float glitter=.43+.57*pow(.5+.5*sin(a*7.+27.*u),2.);
    float pearl=exp(-abs(r-.71*spread)*216.)*pow(.5+.5*sin(29.*a),7.);
    float halo=exp(-96.*r*r)*.319;
    return c*(1.-smoothstep(.46,.99,u))*(halo+1.62*flare*glitter+pearl);
  }
  void main(){
    vec2 p=screen*vec2(aspect,1.);
    float v=smoothstep(.016,.461,p.y);
    #ifdef SECOND_ACT
    // Leave room for both bursts to either side of the moon.
    vec3 sky=mix(vec3(.285,.234,.712),vec3(.021,.026,.178),v);
    sky+=vec3(.58,.82,1.)*starlight(p);
    vec2 moon=p-vec2((progress-.5)*min(.24*aspect,.29),.326+.056*sin(progress*3.14));
    float r=length(moon);
    sky+=vec3(.36,.26,.54)*exp(-11.*r);
    sky=mix(sky,vec3(1.,.929,.71),1.-smoothstep(.078,.081,r));
    #else
    vec3 sky=mix(vec3(.99,.366,.394),vec3(.049,.058,.274),v);
    sky=mix(sky,vec3(.279,.029,.424),.34*sin(progress*3.14));
    vec2 star=p*29.+vec2(pan*.024,0.);
    float sparkle=fract(sin(dot(floor(star),vec2(33.88,17.17)))*921.4);
    sky+=step(.87,sparkle)*(1.-smoothstep(.012,.057,length(fract(star)-.5)));
    #endif
    for(int i=0;i<2;i++){
      float f=float(i),u=fract(.34*clock+.29+.49*f);
      vec2 q=p-vec2((f-.5)*min(.49*aspect,.757)+.083*sin(f*4.+.011*pan),.342-.069*u*u);
      if(abs(q.x)<.21 && abs(q.y)<.21){
        vec3 tone=i==0?vec3(1.,.629,.13):vec3(.37,.93,1.);
        sky+=bloom(q,u,mix(tone,vec3(1.,.226,.669),.42+.37*sin(.7*clock+f)));
      }
    }
    for(int j=0;j<2;j++){
      float u=p.x+.0024*pan+float(j)*.71;
      float y=.161-.054*float(j)+.034*sin(13.*u)+.022*cos(7.*u)+.011*sin(23.*u);
      sky=mix(j==0?vec3(.373,.189,.482):vec3(.172,.124,.365),sky,smoothstep(y-.003,y,p.y));
    }
    gl_FragColor=vec4(sky,1.);
  }`;

const water=`
  void main(){
    vec2 p=uvFloor;
    float wave=.39*cos(p.y*2.7+clock)+.21*cos(p.y*4.-clock*1.41);
    float shimmer=.5+.5*sin(.69*p.x+wave);
    float lamp=.5+.5*sin(p.x*.38+wave*.76);
    float falloff=.31+.66*smoothstep(1.,21.,-p.y);
    #ifdef SECOND_ACT
    vec3 ink=mix(vec3(.042,.066,.247),vec3(.146,.357,.613),shimmer*.7);
    ink+=vec3(.43,.64,.88)*sparkle(p*vec2(.21,1.29),clock*.71);
    #else
    vec3 ink=mix(vec3(.101,.084,.324),vec3(.161,.319,.551),shimmer*.7);
    #endif
    vec3 reflection=mix(vec3(.94,.139,.32),vec3(1.,.64,.244),shimmer);
    float shine=sparkle(p*vec2(.31,1.82),clock);
    ink=mix(ink,reflection,falloff*(.51*pow(lamp,7.)+.57*shine));
    gl_FragColor=vec4(ink,1.);
  }`;

function sakura(b,x,y,z,s){
  b.lathe(x,y,z,7,[[0,.45*s,ink],[3*s,.298*s,ink,-.37*s],[5*s,.28*s,ink,.56*s]]);
  for(let k=-2;k<=2;k++){
    const r=s*(1.94+.42*cos(k*2.9+x));
    b.lathe(x+k*s*1.23,y+s*(4.55-.47*Math.abs(k)),z+.55*sin(k*7),7,[
      [-r*.27,r*.64,0x9d2b70],[.45*r,r,0xe7448e],[1.14*r,.84*r,0xff93b4],[1.47*r,.37*r,0xffb1c9]]);
  }
}

function stall(b,x,z,s,color){
  const p=(u,h,d=0)=>[x+s*u,waterline+h*s,z+s*d];
  b.lathe(...p(0,0,0),10,[[0,3.97*s,ink],[.49*s,4.37*s,0x85445f],[.63*s,4.3*s,0xc16458]],{stretch:.56});
  for(const side of [-1,1]){
    b.lathe(...p(2.54*side,0),6,[[0,.18*s,0x79133c],[4.17*s,.15*s,ink]]);
    paper(b,...p(2.63*side,2.46,.26),s);
  }
  b.quad(p(-2.44,.98,-.15),p(2.44,.98,-.15),p(2.44,3.56,-.15),p(-2.44,3.56,-.15),0xffb947);
  b.quad(p(-2.6,0),p(2.6,0),p(2.6,1.79),p(-2.6,1.79),0xb31c40);
  b.quad(p(-2.8,1.61,.2),p(2.8,1.61,.2),p(2.8,1.89,.2),p(-2.8,1.89,.2),ink);
  for(let j=-3;j<=3;j++){
    const c=j%2?color:0xffedbe,l=j-.5,r=l+1;
    b.quad(p(l,3.79,.71),p(r,3.79,.71),p(r,5.21,-.39),p(l,5.21,-.39),c);
    b.quad(p(l,3.79,.71),p(r,3.79,.71),p(r,3.21,.71),p(l,3.21,.71),c,.81);
    b.tri(p(l,3.24,.71),p(r,3.24,.71),p(j,3.07,.71),c,.81);
    if(Math.abs(j)<3)b.lathe(...p(j*.91,1.88,.04),6,[[0,.18*s,ink],[.36*s,.41*s,c],
      [.52*s,.21*s,color]]);
  }
}

function gate(b,x,z,s){
  for(const d of [-1,1]){
    const a=x+d*2.53*s;
    b.lathe(a,waterline,z,9,[[0,s*.52,ink],[1.18*s,s*.47,vermilion],[7.04*s,.32*s,gold]]);
  }
  const p=(u,y,d=0)=>[x+u*s,waterline+y*s,z+d*s];
  b.quad(p(-3.91,5.44,.43),p(3.91,5.44,.43),p(3.91,5.86,.43),p(-3.91,5.86,.43),vermilion);
  const beam=(u,d)=>p(u,6.67+.62*(u/4.6)**4+d,.46);
  for(let j=-5;j<5;j++){
    const u=j*.928,v=u+.928;
    b.quad(beam(u,0),beam(v,0),beam(v,.39),beam(u,.39),vermilion);
    b.quad(beam(u,.39),beam(v,.39),beam(v,.69),beam(u,.69),ink);
  }
  b.quad(p(-.46,5.51,.47),p(.46,5.51,.47),p(.46,6.79,.47),p(-.46,6.79,.47),ink);
  b.quad(p(0,5.71,.48),p(-.26,6.12,.48),p(0,6.55,.48),p(.26,6.12,.48),gold);
}

const light=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
    varying vec2 glow;
    void main(){
      glow=position.xy*2.;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 glow;
    void main(){
      float r=max(1.-length(glow),0.);
      gl_FragColor=vec4(1.,.31,.036,.64*r*r);
    }`
});
const flare=new T.PlaneGeometry();

function section(b,group,paint,i){
  if(i%2===0){
    const s=2.59+.22*cos(4*i);
    pagoda(b,9,waterline,-57,s);
    gate(b,-18,-39,1.57+.28*sin(i));
  }else{
    pagoda(b,-11,waterline,-47,2.63,3);
    pagoda(b,13,waterline,-56,3.68,3);
    gate(b,1,-33,2.13);
  }
  sakura(b,21,waterline,-29,1.42+.31*sin(1.8*i));
  if(i%3===2)sakura(b,-14,waterline,-31,1.32);
  for(let k=-2;k<=2;k++){
    if(k===0 && i%3!==2)continue;
    stall(b,k*8.84,-23+1.41*sin(k*2.7),1.02+.13*cos(i+4*k),
      [0xe32241,0x186fbb,0x008c8d,0xed461e][(k+i+2)%4]);
  }
  const count=14;
  const lights=new T.InstancedMesh(flare,light,count);
  const transform=new T.Matrix4().makeScale(4.43,4.43,1);
  const sag=u=>9.37-(18+6.14*cos(i*3.97))*u*(1-u);
  const p=(u,v)=>[(u-.5)*47,sag(u)+v,-17];
  for(let j=0;j<count;j++){
    const a=j/count,d=(j+1)/count;
    b.quad(p(a,0),p(d,0),p(d,.092),p(a,.092),ink);
    paper(b,...p(a,-1.29),1.3,j%3?vermilion:0xffad32);
    lights.setMatrixAt(j,transform.setPosition(...p(a,-.65).slice(0,2),-16.21));
  }
  group.add(lights);
  b.lathe(-23.5,waterline,-17,6,[[0,.169,ink],[13.19,.14,ink]]);
  const raft=new Batch();
  raft.lathe(0,0,0,8,[[0,3.11,0x662149],[.51,3.64,0xdba143],[.68,3.71,ink]],{stretch:.41});
  for(let j=-2;j<=2;j++)paper(raft,j*1.05,.68,0,1.04,j%2?vermilion:gold);
  const boat=raft.mesh(group,paint);
  return t=>{
    boat.position.set(13*sin(i*43+.18*t),waterline,-8.1);
    boat.rotation.z=.05*sin(t*2.38+i);
  };
}

function landing(b,deck,{left:l,right:r,top:y,mat},i,stage){
  const w=r-l,x=l+w/2;
  if(mat==='cedar'){
    for(const side of [-1,1])block(deck,x,y-.39,side*1.47,w,.42,.46,0x85223e);
    const n=Math.ceil(w/.64);
    for(let j=0;j<n;j++)block(deck,l+(j+.5)*w/n,y-.126,0,w/n-.019,.252,3.9,j%2?0xff954e:0xffb768);
  }else{
    block(deck,x,(y+waterline)/2-.24,0,w-.26,y-waterline,3.21,0x322050);
    block(deck,x,y-.43,0,w,.54,3.78,0x154c68);
    block(deck,x,y-.11,0,w,.21,3.9,0x5bcbd6);
    const n=Math.ceil(w/.51);
    for(let j=0;j<n;j++){
      const u=l+(j+.5)*w/n;
      b.lathe(u,y-.63,1.87,6,[[0,.168,0x22688a],[.46,.178,0x3bb2c6],[.58,.11,0x7ffff6]]);
    }
    for(let j=0;j<n;j++){
      const u=l+(j+.5)*w/n,d=1.69;
      for(let k=0;k<3;k++){
        const v=y-1.17-.43*k;
        const lit=(j+k+i)%7!==0;
        b.quad([u-.17,v,d],[u+.17,v,d],[u+.17,v+.34,d],[u-.17,v+.34,d],lit?j%4?0xffac37:0xe44339:0x713358);
      }
    }
  }
  for(const side of [-1,1]){
    const u=x+side*(w*.5-.39);
    b.lathe(u,waterline,1.44,7,[[0,.225,0x962740],[y-waterline-.96,.21,0xffb229],
      [y-waterline-.83,.23,vermilion],[y-waterline-.32,.224,ink]]);
  }
  const flag=stage.flags.some(a=>l<a&&a<r)||!i||r>stage.finish;
  if(!flag)return;
  block(deck,x,y+.34,-1.61,w-.31,.14,.17,vermilion);
  block(deck,x,y+.61,-1.61,w-.31,.14,.17,vermilion);
  for(let j=0;j<4;j++){
    const u=l+.74+j*(w-1.48)/3;
    block(deck,u,y+.48,-1.63,.131,.96,.13,ink);
    paper(b,u,y+.92,-1.61,.66,j%2?vermilion:gold);
  }
}

export function createLantern(scene,stage){
  const fog=stage.act===2?[0x262779,19,99]:[0x52285d,20,115];
  return voyage(scene,stage,{sky,water,section,landing,fog});
}
