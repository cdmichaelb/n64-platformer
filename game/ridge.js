import {voyage,block,waterline} from './voyage.js';
import {mill} from './voyage-models.js';
import {cottage} from './scenery.js';
import {plantBed,grass} from './foliage.js';

const {sin,cos}=Math;
const flowers=[0xff2442,0xffb718,0xff46a3,0x8938f1,0xfff7e9];

const sky=`
  float puff(vec2 p,float x,float y,float w,float h){
    return length((p-vec2(x,y))/vec2(w,h));
  }
  void main(){
    vec2 p=screen*vec2(aspect,1.);
    float h=smoothstep(.08,.51,p.y);
    #ifdef SECOND_ACT
    float dusk=smoothstep(.08,.94,progress);
    vec3 c=mix(vec3(1.,.74,.345),vec3(.828,.34,.529),h);
    c=mix(c,mix(vec3(.98,.424,.468),vec3(.145,.128,.47),h),dusk);
    c+=vec3(1.,.87,.64)*starlight(p)*dusk*h;
    float sun=length(p-vec2(-min(.31*aspect,.446)+.36+.19*progress,.204-.137*dusk));
    #else
    float evening=smoothstep(.64,1.,progress);
    vec3 c=mix(vec3(1.,.986,.779),vec3(.139,.668,.983),h);
    c=mix(c,mix(vec3(1.,.74,.345),vec3(.828,.34,.529),h),evening);
    float sun=length(p-vec2(-min(.31*aspect,.446)+.36*progress,.329-.125*evening));
    #endif
    c+=vec3(.65,.43,.144)*exp(-34.*sun*sun)+.079*exp(-174.*abs(sun-.151));
    c=mix(c,vec3(1.,1.,.817),1.-smoothstep(.071,.074,sun));
    for(int i=0;i<2;i++){
      float band=float(i);
      float u=p.x+.0028*pan+(.01+.004*band)*clock+.41*band;
      float y=p.y-.21-.15*band;
      vec2 q=vec2(fract(u*(1.12+.26*band))-.5,y);
      float d=min(puff(q,-.07,.027,.12,.078),puff(q,.031,.003,.139,.057));
      d=min(d,min(puff(q,-.167,.001,.107,.046),puff(q,.135,-.012,.082,.035)));
      d=min(d,puff(q,-.004,-.024,.154,.041));
      float edge=1.-smoothstep(.97,1.02,d);
      #ifdef SECOND_ACT
      vec3 cloud=mix(vec3(1.,.744,.458),vec3(.65,.343,.615),smoothstep(-.032,.029,y));
      #else
      vec3 cloud=mix(vec3(.83,.933,.988),vec3(1.,.995,.937),smoothstep(-.032,.029,y));
      #endif
      c=mix(c,cloud,edge*.92);
    }
    gl_FragColor=vec4(c,1.);
  }`;

const water=`
  void main(){
    vec2 p=uvFloor+vec2(-.48*clock,0.);
    float a=sin(p.x*.43+sin(p.y*1.6))*.11+.04*cos(p.x+p.y);
    #ifdef SECOND_ACT
    vec3 c=mix(vec3(.195,.228,.582),vec3(.944,.438,.472),.38+a+.56*smoothstep(1.,34.,-p.y));
    #else
    vec3 c=mix(vec3(.065,.518,.801),vec3(.18,.91,.886),.39+a+smoothstep(1.,34.,-p.y));
    #endif
    float light=sparkle(p*vec2(.29,1.48),clock*1.7)+.48*sparkle(p*vec2(.17,.62),clock*1.23);
    gl_FragColor=vec4(mix(c,vec3(1.,1.,.926),min(1.,light)),1.);
  }`;

function poplar(b,x,y,z,h) {
  b.lathe(x,y,z,7,[[0,.061*h,0x804322],[.28*h,.042*h,0x22764a],[.41*h,h*.18,0x509f25],
    [.72*h,h*.15,0x9ccc20],[h,.023*h,0xc1e755]]);
}

// The grass at the ends of the flower beds dips down to the water,
// leaving a narrow channel between neighbouring fields.
function field(b,z,h,i,near=false) {
  const rows=near?4:6,w=near?20:23.5;
  const fieldFlowers=near?flowers:[0xff5b32,0xeb3759,0xff9b37,0xf6549f,0xa35ce3];
  const p=(x,u,dy=0)=>{
    const a=x/w;
    const bank=.72+h*u*(2-u)*(1+.19*cos(x*.16+i));
    return [x,waterline+bank*(1-a**8)+dy,z+(near?1.72:1)*cos(x*.18+i)-(near?10:18)*u];
  };
  for(let j=0;j<24;j++){
    const x=w*(j/12-1),r=x+w/12;
    const [,,za]=p(x,0),[,,zb]=p(r,0);
    b.quad([x,waterline,za],[r,waterline,zb],p(r,0),p(x,0),0x488c2a);
    for(let k=0;k<rows;k++){
      const u=k/rows,v=(k+1)/rows,m=u+.46/rows;
      const c=fieldFlowers[(k+i)%5];
      const grass=k%2?0x67b51f:0x7abd2d;
      if(!j||j===23||k===rows-1) {
        b.quad(p(x,u),p(r,u),p(r,v),p(x,v),grass);
        continue;
      }
      b.quad(p(x,u),p(r,u),p(r,m),p(x,m),grass);
      b.quad(p(x,m),p(r,m),p(r,v),p(x,v),c,.76+.22*u);
      for(let n=0;n<4;n++){
        const a=x+n*w/48;
        if(near){
          const h=.31+.24*sin(71*a+4*k)**2;
          const q=(d,t)=>p(a+d,u+.04,h*t);
          b.tri(q(-.07,0),q(.22,.74),q(.42,0),grass,.76);
          b.quad(q(.03,1),q(.34,1),q(.29,.46),q(.08,.46),c,.97+.27*cos(a*17));
        }else{
          const dy=.16+.29*sin(13*a+4*k)**2;
          b.tri(p(a,m),p(a+.19,m,dy),p(a+.37,m),c,1.23);
        }
      }
    }
  }
  return p;
}

function section(b,group,paint,i){
  const h=6.28+2.03*sin(i*2);
  b.lathe(0,waterline,-83,12,[[0,49,0x4fba81],[h,33,0x7abd4b],[h+4,17,0xbddc57]],{stretch:.5});
  const crest=field(b,-39,h,i);
  b.lathe(0,waterline,-29,15,[[0,29,0x7da22c],[1.97,25,0x73ba29],[2.51,24,0x99cf2a]],{stretch:.37});
  const y=waterline+2.51,turns=[];
  if(i%3!==1){
    const x=8.8+4*sin(i*6.4);
    turns.push(mill(b,group,paint,x,y,-29,2.08+.54*sin(i*1.42),i%3?0x157680:0xd93727));
    cottage(b,x-6.43,y,-27,1.37);
    if(i%2)turns.push(mill(b,group,paint,-8.6,y,-31,1.54,0xcb482c));
  }else{
    for(let k=-2;k<=2;k++)cottage(b,k*5,y,-28+sin(k*4),1.8+.38*cos(k));
    turns.push(mill(b,group,paint,...crest(-9.7,.84,-.72),2.37,0x35526a));
  }
  for(const k of [-18,-15,-13,15,18]){
    poplar(b,k,y,-27+1.44*cos(k),6.23+2.34*cos(k*4+i));
  }
  if(i%3===1||i%4===2)field(b,-13.8,.96+.52*sin(i*1.87),(i+2)%5,true);
  if(i%2){
    // Shallow arched footbridge with white timber railings.
    const pt=(u,v)=>[u*14,waterline+4.8-2.9*u*u+v,-9.71];
    for(let j=-8;j<8;j++){
      const a=j/8,c=(j+1)/8;
      for(const [v,d,col] of [[-.62,0,0xb34634],[0,.16,0xec7942],[.91,1.07,0xfff3dc]]){
        b.quad(pt(a,v),pt(c,v),pt(c,d),pt(a,d),col);
      }
      b.quad(pt(a,0),pt(a+.012,0),pt(a+.012,1.21),pt(a,1.21),0xfff9ea);
    }
    for(const s of [-1,1])b.lathe(s*13,waterline,-9.72,8,[[0,1.81,0x86514b],[2.54,1.43,0x983c29]]);
  }
  return t=>{for(const turn of turns)turn(t);};
}

function tulip(b,x,y,z,s,c){
  const p=(u,v)=>[x+u*s,y+v*s,z];
  b.quad(p(-.049,0),p(.049,0),p(.04,.8),p(-.04,.8),0x136627);
  for(const side of [-1,1])b.tri(p(0,.11),p(0,.41),p(side*.36,.57),0x489c21);
  b.lathe(x,y+.61*s,z,6,[[0,.12*s,c],[.26*s,.31*s,c],[.52*s,.26*s,c]]);
  b.tri(p(-.24,1.02),p(0,1.31),p(.24,1.02),c);
}

function landing(b,deck,span,i,stage){
  const {left:l,right:r,top:y,mat}=span;
  const w=r-l,x=l+w/2;
  if(mat==='plank'){
    const n=Math.ceil(w/.7);
    for(let j=0;j<n;j++){
      const u=l+(j+.5)*w/n;
      block(deck,u,y-.14,0,w/n-.019,.28,3.9,j%2?0xefad5e:0xe49349);
      for(const side of [-1,1])block(deck,u,y+.011,side*1.61,.089,.021,.086,0x7d4423);
    }
    for(const side of [-1,1]){
      block(deck,x,y-.49,side*1.48,w,.42,.46,0x237d87);
      for(const u of [l+.6,r-.6]){
        b.lathe(u,waterline,side*1.54,7,[[0,.21,0x8e4f24],[y-waterline-1,.22,0xf3b854],
          [y-waterline-.65,.22,0x9f5029],[y-waterline+(side>0?.021:.68),.19,0xffd996]]);
      }
    }
    return;
  }
  block(deck,x,(y+waterline)/2-.31,0,w-.18,y-waterline,3.56,0xb65531);
  for(let k=0;y-.6-k>waterline;k++){
    const n=Math.ceil(w/2.81)+k%2;
    for(let j=0;j<n;j++)block(deck,l+(j+.5)*w/n,y-k-1.11,0,w/n-.029,.974,3.65,
      [0xe78545,0xc6643d,0xdf7534][(i+j+k)%3]);
  }
  block(deck,x,y-.41,0,w,.47,3.84,0x549921);
  block(deck,x,y-.106,0,w,.212,3.9,0x99d725);
  for(let u=l+.29;u<r-.15;u+=.47){
    b.tri([u-.29,y-.19,1.96],[u+.27,y-.19,1.96],[u,y-.4+.1*sin(9*u),1.96],0x99d725);
    b.tri([u-.35,y-.6,1.93],[u+.18,y-.6,1.93],[u,y-.78+.13*sin(u*17),1.93],0x589d26);
  }
  for(let u=l+.59;u<r-.31;u+=.83){
    const p=(a,h)=>[u+a,y+h,1.858];
    const v=-.96-.43*Math.abs(sin(2.71*u));
    b.quad(p(-.18,v),p(-.08,v-.091),p(.16,v-.014),p(.12,v+.094),sin(9*u)>.3?0xb46a32:0xf8a350);
  }
  const fence=stage.flags.some(f=>l<f&&f<r)||i===0||r>stage.finish;
  if(fence){
    for(let u=l+.39;u<r-.22;u+=1.12){
      const p=(d,h)=>[u+d,y+h,-1.72];
      b.quad(p(-.13,0),p(.13,0),p(.13,.86),p(-.13,.86),0xffefd0);
      b.tri(p(-.13,.86),p(.13,.86),p(0,1.02),0xfff6dc);
    }
    block(deck,x,y+.58,-1.77,w-.31,.14,.15,0xffe5a8);
  }
  const bed=plantBed(b.points,span);
  grass(bed,span,(color,a,c,d)=>b.tri(a,c,d,color));
  for(let j=0;j<w*1.49;j++){
    const u=l+.34+j*(w-.68)/Math.ceil(w*1.49);
    if(stage.boosts.some(a=>Math.abs(a-u)<2.75)||stage.springs.some(a=>Math.abs(a-u)<1))continue;
    bed.grow(u,()=>tulip(b,u,y,-1.47,.44+.21*sin(j*7+i),flowers[(j+i)%5]));
    if(j%4===0)bed.grow(u,()=>tulip(b,u,y,1.61,.237,flowers[(i+j+3)%5]));
  }
  return bed;
}

export function createRidge(scene,stage){
  const dusk=stage.act===2;
  return voyage(scene,stage,{sky,water,section,landing,
    tint:dusk?0xffc3c1:null,fog:dusk?[0xeb8b85,22,111]:[0xdff9e6,31,139]});
}
