import * as T from 'three';
import {plantBed,grass} from './foliage.js';
import {Batch,palm} from './scenery.js';
import {Batch as Terrain,palm as coconutPalm} from './islands.js';

const {sin,cos,PI}=Math;
const pool=-3.4;
const jade=0x244850,stone=0x788974,gold=0xffbd37,aqua=0x3ceac6;

// The shrine is seen from the front or from above on the chart. Bake the
// sunlight into the exposed faces so both versions use the same carving.
function slab(b,x,y,z,w,h,d,c) {
  const p=(i,j,k)=>[x+i*w*.5,y+j*h,z+k*d*.5];
  b.quad(p(-1,0,1),p(1,0,1),p(1,1,1),p(-1,1,1),c);
  b.quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),c,1.38);
  for(const i of [-1,1])b.quad(p(i,0,1),p(i,0,-1),p(i,1,-1),p(i,1,1),c,i>0?.52:1.16);
}

export function canopyTemple(b,x,y,z,s) {
  const p=(u,v,d)=>[x+s*u,y+s*v,z+s*d];
  const block=(u,v,d,w,h,t,c)=>slab(b,...p(u,v,d),w*s,h*s,t*s,c);
  // Receding terraces and an overgrown crown.
  for(let i=0;i<3;i++){
    block(0,.44*i,-.16*i,5.88-.93*i,.44,2.28-.34*i,stone);
    block(0,.44*i+.29,-.16*i,6-.93*i,.074,2.4-.34*i,jade);
    block(0,.44*i+.36,-.16*i,6-.93*i,.083,2.4-.34*i,0x93af71);
  }
  block(0,1.26,-.18,2.83,1.96,1.91,jade);
  block(0,1.28,.58,2.02,1.8,.56,stone);
  block(0,1.39,.97,1.18,.56,.12,0x0f2939);
  block(0,1.28,.94,1.56,.14,.38,0xa1ae8c);
  for(const side of [-1,1]){
    block(side*1.32,1.26,.67,.52,1.67,.52,0x929771);
    block(side*1.29,1.51,.94,.36,1.26,.11,jade);
    block(side*1.29,1.65,1,.153,.95,.08,aqua);
    block(side*.88,1.48,.89,.5,.47,.15,0xb4b67e);
    block(side*.55,1.93,.89,1.07,.69,.15,0x172f40);
    const face=(u,v)=>p(side*u,v,.985);
    b.quad(face(.17,2.42),face(.91,2.49),face(.74,2.11),face(.36,2.11),gold);
    block(side*.55,2.2,.99,.165,.29,.06,jade);
    block(side*.58,2.53,.98,1.15,.24,.28,0xaabb83);
    block(side*.89,2.76,.97,.47,.19,.23,stone);
    b.tri(p(side*.32,1.96,1.05),p(side*.54,1.96,1.05),p(side*.46,1.71,1.05),0xf7f3c9);
    for(let i=0;i<3;i++){
      block(side*(1.82+.43*i),.46*(2-i),.65-.16*i,.32,.51,.74,0x466664);
      block(side*(1.82+.43*i),.46*(2-i)+.5,.65-.16*i,.36,.12,.78,0x71b92c);
    }
  }
  block(0,1.95,1,.38,.67,.37,0xc0bf86);
  block(0,2.84,-.01,3.18,.18,2.08,0x416765);
  block(0,3,-.01,3.43,.17,2.23,gold);
  block(0,3.17,-.01,3.38,.35,2.19,0x457063);
  block(0,3.51,-.01,3.58,.16,2.31,0x78b33b);
  for(let j=-2;j<=2;j++)block(j*.54,3.66,-.14,.5,.32-.08*Math.abs(j),1.34,0x598744);
  for(let j=-3;j<=3;j++){
    const u=j*.45,v=3.35;
    b.quad(p(u-.16,v,1.1),p(u,v+.15,1.1),p(u+.16,v,1.1),p(u,v-.15,1.1),aqua);
  }
  for(const [r,d,c] of [[.47,1.14,jade],[.37,1.16,gold],[.23,1.18,aqua]]){
    b.quad(p(-r,3,d),p(0,3+r,d),p(r,3,d),p(0,3-r,d),c);
  }
}

// A warm shaft of light and a bank of cool mist separate the distant
// vegetation from the playable ledges, without a fullscreen overlay.
function valleyLight(uniforms) {
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      #include <colorspace_pars_fragment>
      varying vec3 ink;
      varying vec3 world;
      uniform float evening;
      void main(){
        world=position;
        vec3 c=sRGBTransferOETF(vec4(color,1.)).rgb;
        c*=vec3(1.,1.-.08*evening,1.-.13*evening);
        vec3 mist=mix(vec3(.14,.718,.779),vec3(.95,.79,.48),evening*.62);
        float base=1.-smoothstep(-4.,9.,world.y);
        c=mix(c,mist,.24*base);
        float depth=smoothstep(3.,104.,-world.z);
        vec3 air=mix(vec3(.777,.98,.845),vec3(1.,.738,.426),evening);
        ink=mix(c,air,.066+.82*depth);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ink;
      varying vec3 world;
      uniform float clock,evening;
      void main(){
        float a=.42-.81*evening;
        float u=(world.x+world.y*a)*.63+.21*sin(.44*clock);
        float light=.44+.3*sin(u)+.25*cos(u*2.3)+.14*sin(u*4.2);
        float high=smoothstep(-5.,10.,world.y);
        vec3 gleam=vec3(1.,1.-.13*evening,.67-.2*evening);
        gl_FragColor=vec4(ink+gleam*(.022+.114*high)*pow(max(0.,light),3.),1.);
      }`
  });
}

function riverValley(scene,uniforms,length){
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy*.5;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float aspect,clock,pan,evening;
      void main(){
        float h=smoothstep(.13,.55,p.y);
        vec3 c=mix(vec3(.995,.986,.69),vec3(.145,.751,1.),h);
        c=mix(c,mix(vec3(1.,.896,.402),vec3(1.,.51,.362),h),evening);
        float x=p.x*aspect;
        float r=length(vec2(x+.45-.9*evening,p.y-.386+.09*evening));
        c+=vec3(.57,.39,.15)*exp(-r*r*26.);
        c=mix(c,vec3(1.,1.,.865),1.-smoothstep(.071,.073,r));
        for(int i=0;i<2;i++){
          float u=x+float(i)*3.+pan*.003+.009*clock;
          float y=p.y-.269-.081*float(i);
          float d=sin(u*6.)*.047+.01+.012*sin(u*37.)+.004*cos(u*102.);
          float cloud=smoothstep(-.003,0.,y)*(1.-smoothstep(d-.003,d,y));
          c=mix(c,vec3(1.,.998,.91),.63*cloud);
        }
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=80;
  scene.add(sky);

  const water=new T.Mesh(new T.PlaneGeometry(length+280,154),new T.ShaderMaterial({
    uniforms,vertexShader:`
      varying vec2 river;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        river=world.xz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec2 river;
      uniform float clock,evening;
      float glint(vec2 p,float t){
        p.x+=sin(12.7*floor(p.y));
        float r=fract(576.31*sin(dot(floor(p),vec2(14.53,62.1))));
        vec2 f=abs(fract(p)-.5);
        float width=.53+.42*sin(t+42.*r);
        return r*(1.-smoothstep(width-.14,width,2.53*f.x+6.78*f.y));
      }
      void main(){
        vec2 p=river;
        float drift=clock*.63;
        float ripple=sin(1.37*p.y+drift)*.31+sin(p.y*3.18-drift)*.13;
        float shade=sin(.41*p.x+ripple)+.74*cos(.61*p.x-ripple);
        vec3 c=mix(vec3(.01,.41,.47),vec3(.06,.845,.791),.39+.27*shade);
        c=mix(c,vec3(.52,.936,.82),smoothstep(5.,39.,-p.y));
        float light=glint(p*vec2(.22,.83)+vec2(.18*drift,.012),drift);
        light+=glint(p*vec2(.48,1.61)-vec2(.26*drift,.14),1.9*drift);
        c=mix(c,vec3(1.,1.-.13*evening,.982-.45*evening),min(1.,light));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  water.position.set(length/2,pool,-54);
  water.rotation.x=-PI/2;
  scene.add(water);
}

// A sheet starts nearly horizontal at the lip. Increasing distance between
// rows stretches the bright rivulets as they accelerate towards the river.
function cataractMaterial(uniforms){
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      varying vec2 flow;
      void main(){
        flow=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 flow;
      uniform float clock;
      float thread(vec2 p,float speed){
        float seed=sin(23.134*floor(p.x));
        p.y+=seed*11.-clock*speed;
        vec2 d=abs(fract(p)-.5);
        return (1.-smoothstep(.35,.46,d.x+2.1*d.y))*(.7+.3*seed);
      }
      void main(){
        float u=flow.x,v=flow.y;
        vec3 water=mix(vec3(.024,.681,.892),vec3(.23,.918,.94),.45+.34*sin(u*3.)+.21*cos(19.*u));
        float shine=thread(flow*vec2(2.,2.3),1.51)+.46*thread(flow*vec2(5.,4.6),2.88);
        float mist=smoothstep(.81,1.,v+.026*sin(7.*u-2.*clock));
        float edge=1.-smoothstep(.076,.19,v+.03*sin(8.*u));
        water=mix(water,vec3(.97,1.,1.),min(1.,.786*shine+.95*mist+.87*edge));
        gl_FragColor=vec4(water,1.);
      }`
  });
}

function waterfall(scene,material,b,x,y,z,w,foot=pool) {
  const points=[],uv=[],indices=[];
  for(let i=0;i<=16;i++){
    const f=i/16;
    for(const side of [-1,1]){
      const u=w*(.48+.087*f*f-.063*sin(PI*f));
      points.push(x+side*u,y+(foot-y)*f*f,z+f*2.07);
      uv.push(x+side*u,f);
    }
    const j=i*2;
    if(i)indices.push(j-2,j-1,j+1,j+1,j,j-2);
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  scene.add(new T.Mesh(g,material));
  // Froth gathers where the sheet hits the pool.
  b.lathe(x,foot+.025,z+2.45,19,[[0,w*.87,0x9af6fe],[.04,w*.87,0x63efe8]],{stretch:.41});
  for(let j=0;j<=8;j++){
    const u=(j/8-.5)*w,d=z+2.47+.38*cos(j*4);
    const size=(.66+.27*sin(j*3.6+x))*Math.min(1.2,w*.29);
    b.lathe(x+u,foot,d,6,[[0,1.53*size,0x76f0ea],[.21*size,size,0xebffff],
      [.74*size,.74*size,0xfcffff],[size,.36*size,0xfcffff]]);
  }
}

function crown(b,x,y,z,r,bottom,top) {
  b.lathe(x,y,z,7,[[0,.69*r,bottom],[.42*r,r,bottom],[.91*r,.79*r,top],
    [1.14*r,.38*r,top]],{stretch:.77,phase:x});
}

function lilies(b,x,z,s) {
  for(let j=-1;j<=1;j++){
    const u=x+s*j*1.28,d=z+s*j*.73,r=j===0?s:.67*s;
    b.lathe(u,pool+.026,d,9,[[0,r,0x07683f],[.093,r,0x6dbe27]]);
  }
  for(let j=0;j<7;j++){
    const a=j*2.4;
    const p=(u,h,v)=>[x+s*(cos(a)*u+sin(a)*v),pool+.12+s*h,z+s*(sin(a)*u-cos(a)*v)];
    const bud=p(.29,.19,0);
    for(const side of [-1,1]){
      const rim=p(.43,.33,side*.23);
      b.tri(p(0,0,0),rim,bud,0xf52772);
      b.tri(rim,bud,p(.58,.69,0),j%3?0xff75ac:0xffacd5);
    }
  }
  b.lathe(x,pool+.11,z,6,[[0,.15*s,0xff971b],[.62*s,.21*s,0xffe931]]);
}

function rainforest(scene,material,length){
  // Keep a sliver of light between high karst peaks. Three bands of
  // broad crowns give the valley a floor even at the highest kite jumps.
  for(let start=-180;start<length+180;start+=90){
    const b=new Batch();
    for(let x=start;x<start+90;x+=30){
      const h=23+8*sin(.061*x)+4*cos(.131*x);
      b.lathe(x,-9,-96,8,[[0,29,0x356e86],[.59*h,16,0x268587],
        [.93*h,12,0x309174],[h,10,0x68ca83]],{phase:.7*x});
      for(let j=-1;j<2;j++)crown(b,x+j*5,h-10,-94,4.5+sin(j+x),0x298466,0x6cbf4e);
    }
    for(let j=0;j<10;j++){
      const u=start+9*j,r=6.2+1.7*sin(23*u);
      const y=6+3*sin(u*.36)-4*cos(u*.051);
      b.lathe(u,pool,-52,6,[[0,2.4,0x214963],[y+4,.81,0x227476,1.54]]);
      for(const k of [-1,0,1]){
        crown(b,u+k*3.65+1,y-1.1*Math.abs(k),-52+k,Math.abs(k)?r*.71:r,0x0e735d,0x5cba46);
      }
      crown(b,u,pool,-41,9+3.3*sin(u*.18),0x004958,0x239d67);
      crown(b,u+4,pool,-34,6+2.8*cos(u*.41),0x095263,0x47b544);
    }
    b.mesh(scene,material);
  }
}

function vine(b,x,y,z,length,dx=0) {
  const p=(u,d)=>[x+u*dx+.14*sin(7*u+x)+d,y-length*(dx?4*u*(1-u):u),z+.19*sin(u*PI)];
  const count=dx?17:8;
  for(let j=0;j<count;j++){
    const u=j/count,v=(j+1)/count;
    const a=p(u,-.055),c=p(u,.055);
    b.quad(a,c,p(v,.055),p(v,-.055),0x264e36);
    const s=j%2?1:-1;
    b.tri(a,p(v,0),[a[0]+s*.39,a[1]-.29,a[2]+.18],j%3?0x5bbb2b:0xa3d739);
  }
}

function kapok(b,x,z,h) {
  const y=pool+h;
  b.lathe(x,pool,z,7,[[0,2.81,0x293e42],[3,1.14,0x41423b,-.74],[h*.61,.83,0x53453d,.26],
    [h*.84,1,0x583b40,.74],[h,2.63,0x134e3d,.92]]);
  for(let j=-2;j<=2;j++){
    const r=4.5+1.31*sin(j*3.7+x);
    crown(b,x+j*2.47,y+.76*cos(j*2.9+x)-1.34*Math.abs(j),z,r,0x006441,j%2?0x2da836:0x73bd32);
    vine(b,x+j*2.64,y+1,z+1.29,4.7+3.6*sin(j*1.39+x));
  }
  for(const side of [-1,1]){
    vine(b,x,y,z+1.64,5.4,side*6);
    palm(b,x+side*2.63,pool,z+1.6,1.42,side*1.93);
    crown(b,x+side*1.43,pool,z+3.45,2.08,0x035645,0x6aae24);
  }
}

function viaduct(b,x,z,h){
  for(const u of [-10,-5,5,10]){
    const v=x+u;
    slab(b,v,pool,z,2.37,h-pool,2.33,0x687260);
    slab(b,v,h-1.52,z,2.69,.36,2.54,jade);
    slab(b,v,h-1.16,z,3.19,.45,2.76,stone);
    slab(b,v,h-.71,z,3.83,.71,2.95,0xb0a565);
    vine(b,v+.62,h+1.4,z+1.72,5.48+2.5*cos(u+x));
  }
  slab(b,x,h,z,23.95,1.15,3.21,0x799972);
  slab(b,x,h+.91,z,24.16,.27,3.33,jade);
  slab(b,x,h+1.18,z,24.16,.33,3.35,0x4d9350);
  for(let j=-9;j<=9;j++){
    const u=x+j*1.19;
    b.quad([u-.34,h+.48,z+1.64],[u,h+.81,z+1.64],[u+.34,h+.48,z+1.64],
      [u,h+.16,z+1.64],j%2?aqua:jade);
  }
  for(let j=-6;j<=6;j++)crown(b,x+1.8*j,h+1.42,z,.94+.44*sin(j*7.4),0x0c704d,0x86b93a);
  vine(b,x-5,h,z+1.76,1.76,10);
  palm(b,x+7,h+1.49,z,1.27,1.43);
}

function falls(scene,material,water,x,i) {
  const b=new Batch();
  const h=i===0?7.13:8.73+2.61*sin(i*1.27),z=-17.2-3.1*sin(i*4.91);
  if([2,6,12,16,20,23].includes(i)){
    // A jet emerges between the guardian's teeth.
    const s=4.17+.87*sin(i*2.1);
    canopyTemple(b,x,pool,z-5,s);
    waterfall(scene,water,b,x,pool+s*1.86,z-5+s*1.09,s*1.07);
    for(const side of [-1,1]){
      vine(b,x+side*s*1.49,pool+s*3.66,z-5+s*1.19,s*1.27);
      palm(b,x+side*s*2.56,pool+s*.46,z-5,1.83,-side*1.41);
    }
  }else{
    // Water pushes out over the basalt lip, in either a broad single
    // curtain or two thinner strands on opposite sides of a buttress.
    const twin=i%3===1,terrace=twin && i%2===0;
    const w=twin?10.92:6.93+1.64*cos(i);
    slab(b,x,pool,z-3.17,w+2,h-pool,5.71,0x215365);
    slab(b,x,h-.63,z-3.22,w+2.1,.65,6.29,0x16d3df);
    for(const side of [-1,1]){
      const u=x+side*w*.5;
      for(let j=0;j<3;j++){
        const k=u+side*(j*2.13+.87);
        const height=h-pool+1.01+1.78*sin(j*1.83+i)-j*(i===0?3.21:1.72);
        b.lathe(k,pool,z,6,[[0,3.21,0x23475b],[.57*height,2.4,0x325055],[.78*height,2.35,0x42686a],
          [height-.73,2.26,0x136b45],[height,2.47,0x5fbf31]],{phase:.4*x});
        vine(b,k,pool+height,z+2.47,3.18+1.35*sin(k));
        crown(b,k,pool+height-.22,z,1.31,0x289138,0x9ad82e);
        if(j===1)palm(b,k,pool+height,z,1.49,side*1.35);
        crown(b,k,pool,z+3,1.36+.47*sin(k),0x006245,0x52b436);
      }
      if(twin)waterfall(scene,water,b,x+side*w*.26,h,z,.34*w,terrace?h*.43:pool);
    }
    if(twin){
      b.lathe(x,pool,z+.26,6,[[0,2.6,0x1b4b55],[h+3.53,1.14,0x189644],[h+3.86,1.34,0x67b726]]);
      crown(b,x,h+.4,z,1.73,0x289138,0x9ad82e);
      if(terrace){
        slab(b,x,pool,z+2.34,w,h*.43-pool,4.18,0x325055);
        slab(b,x,h*.43-.41,z+2.34,w+.18,.41,4.24,0x0ecfd4);
        waterfall(scene,water,b,x,h*.43,z+4.46,w*.78);
      }
    }else waterfall(scene,water,b,x,h,z,w);
    if([0,3,9,14,18,19,24].includes(i)){
      const u=x+(i===19?18:i===0?-15.26:-13.41);
      canopyTemple(b,u,pool,-29,i===0?3.29:3.53+(i%3)*.68);
    }
    if([5,11,17,22].includes(i))viaduct(b,x,-9.63,i===11?6.36:h*.43);
  }
  // Offset the near bank between cascades, leaving the water visible.
  if(i!==19)kapok(b,x+17.27,-12+2.4*sin(i),12.44+4.03*cos(i));
  if(i%3===1)kapok(b,x-18.3,-22,20.53+2.44*cos(i));
  lilies(b,x+6.47,-8.98,.92);
  lilies(b,x-9.37,-8.34,.74);
  lilies(b,x+26.92,-6.74,1.13);
  for(let j=0;j<9;j++){
    const u=x+8.77+j*2.04;
    crown(b,u,pool,-7.2+sin(4*u),1.92+.95*sin(u),0x064c42,j%2?0x38b443:0x80ca33);
  }
  b.mesh(scene,material);
}

const cube=new T.BoxGeometry(),gem=new T.OctahedronGeometry();
const tile=(b,c,x,y,z,w,h,d,a=0)=>b.add(cube,c,x,y,z,w,h,d,0,0,a);

function garden(b,x,y,z,s,bloom) {
  // Folded banana leaves with the newest growth pointing straight up.
  for(let i=0;i<7;i++){
    const a=2.4*i+x,d=s*(.98-.1*i),rise=s*(.14+.14*i);
    const at=(u,h,v)=>[x+d*u*cos(a)+s*v*sin(a),y+rise*u+h*s,z+d*u*sin(a)-s*v*cos(a)];
    const base=at(0,0,0),tip=at(1,0,0),spine=at(.63,.29,0);
    for(const side of [-1,1]){
      const edge=at(.54,.14,side*.23);
      b.tri(i<3?0x0a7242:0x229a35,base,spine,edge);
      b.tri(side===1?0x5dc924:0xa4d62a,edge,spine,tip);
    }
  }
  if(!bloom)return;
  for(let i=0;i<5;i++){
    const a=i*2*PI/5;
    b.add(gem,i%2?0xff2170:0xff5457,x+s*.21*cos(a),y+s*(.84+.19*sin(a)),z+.28*s,
      .29*s,.173*s,.11*s,0,0,a);
  }
  b.add(gem,0xffcc10,x,y+s*.84,z+s*.43,.13*s,.13*s,.18*s);
}

function creeper(b,x,y,size){
  const p=(u,v)=>[x+.084*sin(u*13+x)+v,y-size*u,2.05+.13*cos(3.5*u+x)];
  for(let i=0;i<7;i++){
    const u=i/7,t=(i+1)/7;
    b.tri(0x14613a,p(u,-.042),p(u,.042),p(t,-.042));
    b.tri(0x14613a,p(t,-.042),p(t,.042),p(u,.042));
    const s=i%2?1:-1;
    const [px,py,pz]=p(u,s*.137);
    b.add(gem,i%3?0x36b027:0x94d425,px,py-.16,pz,.147,.24,.063,0,0,s*.68);
  }
}

function landing(scene,stage,span,index) {
  const {left,right,top,mat}=span;
  const b=new Terrain(),moss=mat==='moss',w=right-left,x=left+w*.5;
  const colors=moss?[0x863d36,0xa05034,0x733547,0x914436]:[0x57605a,0x6f786c,0x646961,0x50605e];
  tile(b,moss?0x4b2936:jade,x,(pool+top)/2-.41,0,w-.16,top-pool,3.22);
  for(let j=0;top-j>pool;j++){
    const n=Math.ceil(w/(moss?3.23:2.05))+j%2;
    for(let i=0;i<n;i++){
      const u=left+(i+.5)*w/n,d=3.39+.122*sin(i*32+j*5+index);
      tile(b,colors[(i+3*j+index)%4],u,top-j-1.07,0,w/n-.025,.974,d);
    }
  }
  if(moss){
    tile(b,0x198b2b,x,top-.43,0,w,.44,3.75);
    tile(b,0x8fd52b,x,top-.11,0,w,.22,3.86);
    for(let i=0;i<w*2.5;i++){
      const u=left+(i+.5)*.4;
      b.add(gem,i%2?0x137542:0x258d25,u,top-.53,1.85,.36,.33+.17*sin(12*u),.113);
      b.add(gem,0xb5e93b,u,top-.21,1.91,.31,.12+.067*sin(15*u),.064);
      const z=1.21+.52*sin(17*u);
      b.add(gem,i%3?0xceeb27:0x46aa28,u,top+.008,z,.185,.007,.112);
    }
    for(let u=left+.75;u<right-.49;u+=1.73+.77*sin(u))creeper(b,u,top-.27,1.44+.8*cos(3*u));
  }else{
    tile(b,jade,x,top-.48,0,w,.62,3.74);
    const count=Math.ceil(w/1.42);
    for(let j=0;j<count;j++){
      const u=left+(j+.5)*w/count;
      tile(b,j%3?0xd8c980:0xb4bc7c,u,top-.105,0,w/count-.024,.21,3.92);
      for(const s of [-1,1])tile(b,0x89b884,u+s*.29,top-.48,1.885,.58,.088,.065,s*.51);
      tile(b,aqua,u,top-.397,1.89,.17,.17,.067,PI/4);
    }
    tile(b,0x989860,x,top-.802,0,w,.106,3.82);
    for(const s of [-1,1]){
      const u=x+s*(w*.5-.48);
      tile(b,0x687360,u,top-2.31,1.73,.79,2.89,.26);
      tile(b,0x939765,u,top-1,1.73,1.01,.29,.47);
      creeper(b,u,top-.17,2.43+.79*sin(u));
    }
  }
  const flag=stage.flags.find(u=>u>left && u<right);
  if(!index)coconutPalm(b,-4.4,top,-1.51,1.39,-.87);
  if(flag || right>stage.finish){
    const end=!flag;
    for(const s of [-1,1]){
      const u=(flag||stage.finish)+s*(end?4.77:3.58);
      const h=end?5.11:2.32+.57*sin(u);
      tile(b,stone,u,top+h*.5,-1.32,1.14,h,1.06);
      tile(b,jade,u,top+h-.45,-1.31,1.18,.46,1.11);
      tile(b,gold,u,top+h-.46,-.74,.37,.37,.09,PI/4);
      tile(b,0x83b82e,u,top+h-.11,-1.32,1.45,.22,1.24);
      tile(b,0x416665,u,top+.14,-1.32,1.37,.28,1.25);
      for(let j=0;j<h-1.5;j++){
        tile(b,jade,u,top+.71+.95*j,-.781,.38,.38,.053,PI/4);
        tile(b,0x8bd3a0,u,top+.71+.95*j,-.75,.19,.19,.046,PI/4);
      }
      garden(b,u,top+h,-1.37,.65,true);
    }
  }
  const bed=plantBed(b.verts,span);
  if(moss)grass(bed,span,b.tri.bind(b));
  for(let u=left+1.07;u<right-.62;u+=2.21+.67*sin(u)){
    if(Math.abs(u-(flag??stage.finish))<2.19 || stage.springs.some(a=>Math.abs(a-u)<1.19))continue;
    const size=Math.abs(u)<1.49?.35:moss?.68+.29*sin(u*3):.49;
    bed.grow(u,()=>garden(b,u,top,-1.27,size,sin(4*u)>.08),.69);
  }
  for(let u=left+.94;u<right-.62;u+=3.76)bed.grow(u,()=>garden(b,u,top,1.59,.32,true));
  return bed.bind(b.build(scene));
}

export function createJungle(scene,stage){
  const uniforms={clock:{value:0},aspect:{value:1},pan:{value:0},evening:{value:0}};
  const material=valleyLight(uniforms);
  const water=cataractMaterial(uniforms);
  riverValley(scene,uniforms,stage.finish);
  rainforest(scene,material,stage.finish);
  stage.waterfalls.forEach((x,i)=>falls(scene,material,water,x,i));
  const beds=stage.spans.map((span,i)=>landing(scene,stage,span,i)).filter(Boolean);
  return (time,camera,reduced,run)=>{
    for(const update of beds)update(time,run,reduced);
    const evening=T.MathUtils.smoothstep(camera.position.x,stage.finish*.65,stage.finish);
    uniforms.clock.value=reduced?0:time;
    uniforms.pan.value=camera.position.x;
    uniforms.aspect.value=camera.aspect;
    uniforms.evening.value=evening;
  };
}
