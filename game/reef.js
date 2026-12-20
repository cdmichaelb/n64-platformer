import * as T from 'three';
import {Batch} from './scenery.js';
import {voyage,block,waterline} from './voyage.js';
import {cathedral,fanCoral} from './voyage-models.js';

const {sin,cos,PI}=Math;
const coral=[0xff325f,0xff852b,0xe233a5,0xff7272];
const stone=0x336485,lapis=0x132e65,sun=0xffc73c;
const sky=`
  void main(){
    vec2 p=screen*vec2(aspect,1.);
    float light=smoothstep(-.25,.56,p.y);
    float deep=smoothstep(.16,.53,progress)*(1.-smoothstep(.72,.981,progress));
    #ifdef SECOND_ACT
    vec3 c=mix(vec3(.086,.026,.25),vec3(.19,.18,.66),light);
    c+=vec3(.04,.41,.22)*light*deep;
    #else
    vec3 c=mix(vec3(.019,.065,.291),vec3(.08,.916,.908),light);
    c=mix(c,vec3(.161,.077,.426),deep*(1.-.31*light));
    #endif
    float ray=(p.x+.31*p.y)/(1.73-p.y)+pan*.0019;
    float shimmer=.093*sin(ray*14.+clock*.54);
    float stria=.55+.28*cos(ray*29.+shimmer)+.143*sin(78.*ray+shimmer)+.202*cos(134.*ray+shimmer);
    #ifdef SECOND_ACT
    c+=vec3(.09,.29,.35)*pow(max(0.,stria),4.)*light;
    #else
    c+=vec3(.476,.45,.35)*pow(max(0.,stria),4.)*light;
    float ripple=sin(p.y*188.+sin(ray*61.-clock)+sin(ray*128.+clock));
    c+=vec3(.26,.16,.17)*smoothstep(.24,.51,p.y)*smoothstep(.71,1.,ripple);
    #endif
    gl_FragColor=vec4(c,1.);
  }`;

const water=`
  void main(){
    vec2 p=uvFloor*.471;
    float t=clock*.63;
    float u=cos(p.x+1.33*sin(1.73*p.y+t))+sin(p.y+.55*t+sin(p.x*1.81));
    float v=cos(p.y+sin(p.x-t))+sin(2.03*p.x+sin(1.54*p.y+.72*t));
    float light=1.-smoothstep(.04,.23,min(abs(u),abs(v)));
    #ifdef SECOND_ACT
    vec3 color=mix(vec3(.02,.02,.15),vec3(.13,.13,.40),smoothstep(1.,37.,-uvFloor.y));
    color+=vec3(.02,.76,.75)*light*(.41+.23*cos(p.x+t)+.12*sin(p.y));
    #else
    vec3 color=mix(vec3(.086,.123,.416),vec3(.04,.517,.628),smoothstep(1.,37.,-uvFloor.y));
    color.rb+=vec2(.093,.119)*sin(progress*3.14159);
    color+=vec3(.17,.29,.24)*light*(.38+.21*cos(p.x+t)+.13*sin(p.y));
    #endif
    gl_FragColor=vec4(color,1.);
  }`;

function sponges(b,x,y,z,s){
  for(let j=-1;j<=1;j++){
    const h=s*(1.22+.49*cos(j*4.2+x)),r=.24*s;
    b.lathe(x+j*.36*s,y,z+.26*s*cos(j*4),7,[
      [0,.78*r,0x8b2ca8],[h*.73,.82*r,0xdb40b6,j*.13*s],[h,1.21*r,0xff9ede,j*.21*s],
      [h+.04*s,.73*r,0x421258,j*.21*s]]);
  }
}

// Camera-facing fronds with a folded midrib. The bottom stays rooted
// while successive rows trail behind the current.
function kelp(group,paint,i){
  const b=new Batch();
  for(let k=-3;k<=3;k++){
    const h=8+5*sin(k*4.3+i),w=.379+.17*sin(k*27.6);
    const p=(j,d)=>[k*1.17+w*d+sin(j*.54+k*1.68),j*h*.1,.91*sin(5*k)+w*(1-Math.abs(d))];
    for(let j=0;j<10;j++){
      const r=sin(j*PI/10),t=sin((j+1)*PI/10);
      for(const side of [-1,1])b.quad(p(j,0),p(j,side*r),p(j+1,side*t),p(j+1,0),side<0?0x0ca171:0x33d391,.59+j*.056);
    }
  }
  const blades=b.mesh(group,paint),pos=blades.geometry.attributes.position;
  blades.position.set(18+1.86*cos(i),waterline,-13.8);
  pos.setUsage(T.DynamicDrawUsage);
  return t=>{
    for(let j=0;j<pos.count;j++){
      const y=pos.getY(j),x=b.points[3*j];
      pos.setX(j,x+.117*y*sin(1.26*t-y*.49+pos.getZ(j)));
    }
    pos.needsUpdate=true;
  };
}

function school(group,paint,i,deep) {
  const b=new Batch();
  for(let j=0;j<8;j++){
    const x=(j%4)*2.63,y=1.36*Math.floor(j/4)+.6*sin(4.3*j),z=.52*cos(j*1.73);
    const p=(u,v,d=0)=>[x+u,y+v,z+d];
    const c=deep?0x365ad7:i%2?0xff6e30:0xffc025;
    b.tri(p(-.52,0),p(-1.07,.39),p(-1.07,-.39),deep?0xe54bff:0xff4757);
    b.tri(p(-.38,.21),p(-.18,.63),p(.31,.33),deep?0xaa74ff:0xc93960);
    b.quad(p(-.66,0),p(-.18,.46),p(.58,.24),p(.83,0),c);
    b.quad(p(-.66,0),p(-.17,-.42),p(.53,-.27),p(.83,0),c,.69);
    if(deep){
      // A school of lanternfish traces the upper edge of the ruins.
      b.quad(p(-.6,0,.02),p(-.07,.19,.02),p(.35,.18,.02),p(-.09,-.05,.02),0x24ffe6,2.3);
      b.quad(p(.34,.09,.02),p(.51,.24,.02),p(.67,.09,.02),p(.51,-.05,.02),0xadffff,2);
    }else b.quad(p(-.21,.42,.02),p(.07,.35,.02),p(-.01,-.37,.02),p(-.25,-.37,.02),0xffefdc);
    b.quad(p(.39,.09,.03),p(.51,.19,.03),p(.63,.09,.03),p(.51,0,.03),0x173765);
  }
  const fish=b.mesh(group,paint);
  return t=>{
    const a=i*2.41+t*.239;
    fish.position.set(-5+12*sin(a),6.27+1.51*cos(i*1.41)+1.11*sin(1.21*t+i),-26+7*cos(a));
    fish.rotation.y=-a;
    fish.rotation.z=.157*sin(t*2.32);
  };
}

// Sections of the side aisle survive between the larger rose windows.
function arcade(b,x,z,i){
  for(let j=0;j<4;j++){
    const u=x+j*8,h=7.3+2.88*sin(1.76*i);
    b.lathe(u,waterline,z,8,[[0,1.89,lapis],[.81,1.41,stone],[1.03,1.36,0x63a1c3],
      [h,1.05,stone],[h+.39,1.31,sun],[h+.52,1.31,stone]]);
    if(j===3)break;
    const pt=(t,d,depth=0)=>[u+t*8,waterline+h+.53+6.7*Math.sqrt(1-(2*t-1)**2)+d,z+depth];
    for(let k=0;k<10;k++){
      const a=k*.1,c=(k+1)*.1;
      b.quad(pt(a,-1.32),pt(c,-1.32),pt(c,.72),pt(a,.72),k%2?0x437295:0x639db7);
      b.quad(pt(a,.33,.11),pt(c,.33,.11),pt(c,.73,.11),pt(a,.73,.11),0xace0d4);
      b.quad(pt(a,-1.32),pt(c,-1.32),pt(c,-1.32,-1.36),pt(a,-1.32,-1.36),lapis);
    }
    if(j%2)fanCoral(b,u+3.61,waterline+h+7.5,z,1.51,coral[i%4]);
  }
}

function section(b,group,paint,i,stage){
  const deep=stage.act===2;
  const x=9.3+4.13*sin(i*1.58);
  if(i%3!==1)cathedral(b,x,waterline,-37,2.87+.37*sin(i*3.44));
  else{
    arcade(b,-14.4,-43,i);
    cathedral(b,15.1,waterline,-67,2.94);
  }
  for(let j=-3;j<4;j++){
    const u=j*7,h=9+6*sin(1.77*u+i);
    b.lathe(u,waterline,-88+6*sin(j*13.3),7,[[0,14,0x193274],[h*.78,6.33,0x1d5197],
      [h,2.94,0x2783aa,1.94*sin(i+u)]]);
  }
  for(const [u,h] of [[-17,11],[-11,7],[20,5]]){
    const y=h+2.44*sin(i+u);
    b.lathe(u,waterline,-31,9,[[0,2.39,lapis],[1.38,1.76,stone],[1.81,1.53,0x76aabd],
      [y,1.14,stone],[y+.36,1.57,lapis],[y+.79,1.71,sun],[y+.94,1.83,stone]]);
    if(i%3!==1)fanCoral(b,u,waterline+y+.91,-31,.81+.41*cos(u*4),coral[(i+2)%4]);
  }
  for(let j=-3;j<=3;j++){
    const u=j*7.32,h=2.3+1.34*sin(u*3+i),z=-14+3.1*sin(u*4);
    b.lathe(u,waterline,z,8,[[0,5.18,lapis],[.61*h,4.67,0x375e9d],[h,3.14,0x377da3]]);
    const top=waterline+h;
    if(j===0||j%2)fanCoral(b,u-1,top,z,1.25+.55*cos(u+i),deep?0x5fffee:coral[(j+i+3)%4]);
    if(j!==0)sponges(b,u+1.43,top,z+.61,1.25+.31*sin(u+i));
  }
  const sway=kelp(group,paint,i),swim=school(group,paint,i,deep);
  return (t,camera)=>{
    if(Math.abs(group.position.x-camera.position.x)>camera.aspect*22+37)return;
    swim(t);
    sway(t);
  };
}

function landing(b,deck,{left:l,right:r,top:y,mat},i,stage){
  const w=r-l,x=(l+r)/2;
  if(mat==='shell'){
    // Roof a little pearl arcade with scalloped ivory tiles.
    block(deck,x,y-.44,0,w,.52,3.76,0xf0778b);
    block(deck,x,y-.114,0,w,.228,3.9,0xffddb5);
    const count=Math.ceil(w/.71);
    for(let j=0;j<count;j++){
      const u=l+(j+.5)*w/count;
      for(let k=-2;k<=2;k++){
        const edge=a=>[u+.33*sin(a),y-.24-.42*cos(a),1.96];
        b.tri([u,y-.21,1.96],edge(k*.56-.28),edge(k*.56+.28),k%2?0xffb890:0xffefe1);
      }
    }
  }else{
    block(deck,x,(y+waterline)/2-.31,0,w-.26,y-waterline,3.41,0x224878);
    block(deck,x,y-.49,0,w,.53,3.74,0xd02660);
    block(deck,x,y-.155,0,w,.31,3.9,0xff6d66);
    const n=Math.ceil(w/.44);
    for(let j=0;j<n;j++){
      const u=l+(j+.5)*w/n;
      b.lathe(u,y-.62,1.86,6,[[0,.118,0xff4663],[.36,.23,0xff8c74],[.54,.167,0xffadb5]]);
    }
    for(let u=l+.72;u<r-.41;u+=2.04)fanCoral(b,u,y-2.86,1.76,.81+.13*sin(u*7),0x3887a3);
  }
  for(const u of [l+.57,r-.57]){
    const h=y-waterline;
    b.lathe(u,waterline,1.49,8,[[0,.38,stone],[h-1.25,.32,lapis],
      [h-1.08,.4,sun],[h-.94,.45,0x7bb8be],[h-.62,.52,0xabf9fa]]);
  }
  for(let u=l+.82;u<r-.48;u+=3.14){
    const busy=[...stage.flags,...stage.springs,stage.finish].some(a=>Math.abs(a-u)<1.7);
    if(busy||stage.boosts.some(a=>Math.abs(a-u)<2.7))continue;
    if(mat==='shell')b.lathe(u,y,-1.43,8,[[0,.14,0x3db9e7],[.23,.295,0xecffff],[.44,.11,0xffefd5]]);
    else if(sin(u)>.3)sponges(b,u,y,-1.47,.47);
    else fanCoral(b,u,y,-1.47,.48,0x0bbdae);
  }
}

function bubbles(scene) {
  const spheres=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy*2.;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        float d=length(p);
        float shine=1.-smoothstep(.08,.25,length(p-vec2(-.29,.44)));
        float rim=smoothstep(.62,.97,d)*(1.-smoothstep(.91,1.,d));
        gl_FragColor=vec4(.56+.41*shine,1.,1.,shine+.67*rim);
      }`
  }),135);
  spheres.frustumCulled=false;
  scene.add(spheres);
  const dot=new T.Object3D();
  return (t,x)=>{
    for(let i=0;i<spheres.count;i++){
      const y=waterline+(t*(1.92+.51*sin(i))+i*21.73)%27;
      const source=Math.floor(i/5)*29.87;
      const u=source+80*Math.round((x-source)/80);
      dot.position.set(u+.92*cos(i*11.7+y*.66),y,-6.6-5.2*cos(i*3.31));
      dot.scale.setScalar(.29+.163*sin(i*62));
      dot.updateMatrix();
      spheres.setMatrixAt(i,dot.matrix);
    }
    spheres.instanceMatrix.needsUpdate=true;
  };
}

export function createReef(scene,stage){
  const deep=stage.act===2;
  const draw=voyage(scene,stage,{sky,water,section,landing,
    tint:deep?0xccaaff:null,fog:deep?[0x292472,14,87]:[0x147eb2,27,126]});
  const rise=bubbles(scene);
  return (time,camera,reduced)=>{
    draw(time,camera,reduced);
    rise(reduced?0:time,camera.position.x);
  };
}
