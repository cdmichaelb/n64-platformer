import * as T from 'three';

const {sin,cos,PI}=Math;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rgb=c=>[(c>>16)&255,(c>>8)&255,c&255];

// A painted sky behind the far rim. The sun slips behind a moon as the
// player descends into the caldera. The final ascent brings it back.
function sunset(scene,uniforms) {
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms, depthWrite:false,
    vertexShader:`
      varying vec2 screen;
      void main(){
        screen=position.xy*.5;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      uniform float aspect,clock,pan,eclipse,after;
      varying vec2 screen;
      void main(){
        vec2 p=screen*vec2(aspect,1.);
        float h=clamp(p.y*2.,0.,1.);
        vec3 noon=mix(vec3(1.,.89,.51),vec3(1.,.39,.16),smoothstep(.05,.57,h));
        noon=mix(noon,vec3(.64,.09,.29),smoothstep(.43,1.15,h));
        vec3 twilight=mix(vec3(1.,.33,.22),vec3(.13,.066,.28),smoothstep(.03,.95,h));
        vec3 sunrise=mix(vec3(1.,.78,.39),vec3(.71,.32,.57),smoothstep(.1,1.15,h));
        vec3 c=mix(mix(noon,twilight,eclipse),sunrise,after);
        vec2 q=p-vec2(-min(.36*aspect,.63)+pan*.16,.278+.071*eclipse-.091*after);
        float r=length(q);
        float radius=min(.091,.15*aspect);
        float sun=1.-smoothstep(radius-.001,radius+.001,r);
        float ring=1.-smoothstep(radius-.007,radius-.005,length(q-vec2(.27*(1.-eclipse+after),.001)));
        c+=vec3(1.,.5,.23)*(.38*exp(-r*r*34.)+.37*exp(-abs(r-radius)*75.));
        c=mix(c,vec3(1.,.997,.788),sun);
        c=mix(c,vec3(.25,.073,.245),sun*ring);
        // Thin ash clouds, lit along their lower edges.
        for(int i=0;i<5;i++){
          float j=float(i);
          float x=p.x+.6*pan+.9*j+.009*clock;
          float y=p.y-.075*j-.052-.01*sin(x*2.84+j);
          float w=.026+.014*cos(7.4*x)+.007*sin(24.*x)+.002*cos(62.*x);
          float bank=smoothstep(-.002,.002,y)*(1.-smoothstep(w-.003,w+.003,y));
          bank*=smoothstep(-.31,.23,sin(6.01*x)+.3*sin(18.*x));
          vec3 tint=mix(vec3(.41,.05,.24),vec3(.09,.055,.23),eclipse);
          tint+=vec3(1.,.56,.24)*exp(-max(y,0.)*158.);
          c=mix(c,tint,bank*(.13+.067*j));
        }
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=80;
  scene.add(sky);
}

// Ground, glowing rock and flowing magma share vertex paint. Store the
// travel distance on the stream itself so the pulse follows each bend.
function paint(uniforms) {
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      uniform float eclipse,after,clock;
      attribute vec3 pigment;
      attribute float heat;
      varying vec3 color;
      varying float height;
      void main(){
        vec3 c=pigment;
        c=mix(c,c*vec3(.52,.58,.81)+vec3(.01,.02,.104),eclipse);
        c=mix(c,pigment*vec3(.9,.88,1.)+vec3(.06,.02,.094),after);
        if(heat>0.){
          c=pigment;
          if(heat>1.){
            float pulse=sin(.86*heat-5.4*clock)+.41*cos(2.3*heat-6.1*clock);
            c+=vec3(.02,.095,.07)*pulse;
          }
        }
        // The hot mist above the lake softens the waterline of the vents.
        vec3 world=(modelMatrix*vec4(position,1.)).xyz;
        height=world.z < -44. ? world.y/clamp(-world.z/54.,1.,4.) : 1.;
        color=c;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 color;
      varying float height;
      uniform float eclipse;
      void main(){
        vec3 mist=vec3(.89,.23,.13)-vec3(.14,.09,.015)*eclipse;
        gl_FragColor=vec4(mix(mist,color,smoothstep(-3.9,-.2,height)),1.);
      }`
  });
}

class Facets {
  vertices=[];
  colors=[];
  heat=[];
  glow=0;
  tri(a,b,c,l,m=l,n=l){
    this.vertices.push(...a,...b,...c);
    for(const s of [l,m,n])this.colors.push(...(typeof s==='number'?rgb(s):s));
    this.heat.push(this.glow,this.glow,this.glow);
  }
  quad(a,b,c,d,u,v=u){
    this.tri(a,b,c,u,u,v);
    this.tri(c,d,a,v,v,u);
  }
  rect(x,y,z,w,h,u,v=u){
    this.quad([x-w/2,y+h,z],[x+w/2,y+h,z],[x+w/2,y,z],[x-w/2,y,z],u,v);
  }
  build(parent,material) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3));
    g.setAttribute('pigment',new T.Uint8BufferAttribute(this.colors,3,true));
    g.setAttribute('heat',new T.Float32BufferAttribute(this.heat,1));
    const mesh=new T.Mesh(g,material);
    parent.add(mesh);
    return mesh;
  }
}

function ranges(group,material,random) {
  for(let k=0;k<2;k++){
    const z=k===0?-164:-117;
    const dark=k===0?0xcb3445:0x942344;
    const bright=k===0?0xeb5842:0xab3043;
    for(let i=0;i<12;i++){
      const b=new Facets();
      let x=(i-4)*80+22*k;
      let y=random()*20-13;
      while(x<(i-3)*80+42+22*k){
        const u=x+8+random()*13,v=random()*20-11-k*3;
        const mid=[x-12,-63,z+4];
        b.tri([x,y,z],[u,v,z],mid,dark,bright,0xef6444);
        b.tri(mid,[u,v,z],[u-12,-63,z+4],0xef6444,dark,0xef6444);
        x=u; y=v;
      }
      b.build(group,material);
    }
  }
}

// Fold a cone into radial gullies. Each stream hugs the same triangular
// facets as its host rock, from the hot lip down to the lava lake.
function cone(group,mat,random,x,y,z,scale) {
  const b=new Facets(),n=40;
  const flows=[10,12,16,18,21,24,28,31];
  const p=(r,a,h)=>[x+scale*r*sin(a),y+scale*h,z+scale*r*cos(a)];
  const ridge=Array.from({length:n},(_,i)=>({
    r:random()*.087+(i%2)*.088,
    h:random()*1.14,
    turn:(random()-.5)*.051
  }));
  let prev;
  for(let row=0;row<=15;row++) {
    const t=row/15,r=5.8+38.5*t**1.32;
    const next=ridge.map(({r:fold,h,turn},i)=>{
      const a=(i-n/2)*2*PI/n+turn+.032*sin(row*.77+i*3);
      const f=1+fold*(.32+t*.79)+.041*random();
      return p(r*f,a,h*(.6+t)-34*t+random()*.33);
    });
    // The rear of the cone is never visible from the track.
    const trim=row===0?0:5;
    for(let i=trim;i<n-trim;i++){
      const j=(i+1)%n;
      const a=next[i],d=next[j];
      if(row===0) {
        b.glow=1;
        const lip=u=>[u[0],u[1]-.69*scale,u[2]];
        b.quad(a,d,lip(d),lip(a),0xffebb5,0xff4217);
        b.tri(a,d,[x,y+.3,z],0xff7a19,0xffad2c,0xffffb3);
        continue;
      }
      const c=prev[i],e=prev[j];
      const shade=i%2===0;
      const highlight=row<=2?0xff5330:shade?0x99253d:0x641b39;
      const dark=shade?0x702243:0x3c1a41;
      const haze=rgb(0xe84432);
      const color=s=>mix(rgb(s),haze,Math.min(1,Math.max(0,(t-.49)*1.82)));
      b.glow=0;
      b.tri(a,c,d,color(dark),color(highlight),color(dark));
      b.tri(d,c,e,color(shade?0x8e2b43:0x522544),color(dark),color(highlight));
      if(!flows.includes(i))continue;
      const width=(i%3===0?.98:.51)*Math.max(.23,1-.94*t);
      b.glow=2+row*1.3+i*.74;
      let lift=.24;
      const above=(l,r,f)=>{const q=mix(l,r,f); q[2]+=lift*scale; q[1]+=lift*.6*scale; return q;};
      // Subdivide on the shared diagonal to avoid cutting through a buttress.
      const bank=(f,color)=>{
        lift+=.034;
        const lo=above(a,d,f),hi=above(c,e,f),mid=above(c,d,f);
        b.tri(above(a,a,0),lo,mid,color);
        b.tri(above(c,c,0),above(a,a,0),mid,color);
        b.tri(above(c,c,0),mid,hi,color);
      };
      bank(width,0xf53620);
      bank(width*.69,0xff8020);
      bank(width*.21,0xffdf61);
    }
    prev=next;
  }
  b.build(group,mat);
}

// Faceted smoke lobes expand into the high wind, above arcs of molten rock.
function eruptions(group,vents,uniforms,random) {
  const cloud=new T.InstancedBufferGeometry(),lobes=31;
  const shape=new T.IcosahedronGeometry(1,0);
  cloud.setAttribute('position',shape.attributes.position);
  cloud.setAttribute('normal',shape.attributes.normal);
  const ash=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      uniform float clock,eclipse;
      varying vec3 ink;
      attribute vec4 vent;
      attribute vec3 seed;
      void main(){
        float t=fract(seed.x+clock*.118);
        float radius=(1.6+5.4*t)*smoothstep(0.,.084,t)*(1.-smoothstep(.75,1.,t));
        float x=(seed.y-.5)*(6.+14.*t)-27.*t*t+sin(8.*t+seed.z);
        vec3 p=vent.xyz+vent.w*(vec3(x,2.+34.*t,seed.z*6.-9.)+radius*position);
        float shade=.5+dot(normal,vec3(-.26,-.22,.11))+.06*seed.z;
        vec3 coal=mix(vec3(.21,.061,.24),vec3(.51,.121,.24),shade);
        coal*=vec3(1.)-vec3(.42,.21,.02)*eclipse;
        ink=mix(coal,vec3(1.,.38,.09),max(0.,(.31-t)*2.88)*shade);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 ink;
      void main(){gl_FragColor=vec4(ink,1.);}`
  });
  const smoke=new T.Mesh(cloud,ash);
  smoke.frustumCulled=false;
  const plumes=[],puffs=[];
  const geometry=new T.BufferGeometry(),origin=[],seeds=[];
  for(const vent of vents){
    for(let i=0;i<lobes;i++){
      plumes.push(...vent);
      puffs.push(i/lobes,random(),random());
    }
    for(let i=0;i<130;i++){
      origin.push(...vent);
      seeds.push(random(),random(),random());
    }
  }
  cloud.setAttribute('vent',new T.InstancedBufferAttribute(new Float32Array(plumes),4));
  cloud.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(puffs),3));
  cloud.instanceCount=lobes*vents.length;
  group.add(smoke);
  geometry.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
  geometry.setAttribute('vent',new T.Float32BufferAttribute(origin,4));
  const fire=new T.Points(geometry,new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      attribute vec4 vent;
      uniform float clock,resolution;
      varying float hot;
      void main(){
        vec3 seed=position;
        float t=fract(seed.x+clock*(.44+seed.z*.157));
        float h=seed.z*seed.z;
        float y=t*((16.+31.*h)*(1.-t))-4.*t;
        float x=(seed.y-.5)*(4.+28.*t);
        vec3 p=vent.xyz+vent.w*vec3(x,y,1.+4.*seed.z+8.*t);
        vec4 v=modelViewMatrix*vec4(p,1.);
        hot=1.-t;
        gl_PointSize=clamp((.35+.66*hot)*resolution*vent.w/-v.z,1.,14.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float hot;
      void main(){
        vec2 d=abs(gl_PointCoord-.5);
        if(d.x+d.y*.69>.38)discard;
        gl_FragColor=vec4(1.,.18+.79*hot,.04+.48*hot,1.);
      }`
  }));
  fire.frustumCulled=false;
  group.add(fire);
}

function lavaLake(scene,uniforms) {
  const g=new T.PlaneGeometry(198,72,99,24);
  g.rotateX(-PI/2);
  const pool=new T.Mesh(g,new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      uniform float clock;
      varying vec2 uvw;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        w.y+=.08*sin(w.x*2.36+w.z+clock*1.64)+.09*cos(w.x*.72-w.z*.73+clock);
        uvw=w.xz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      uniform float clock,eclipse;
      varying vec2 uvw;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1213,.1278,.1443));
        a+=dot(a,a.yxz+33.3);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec2 p=uvw*vec2(.62,.51);
        p.x+=clock*.32+.25*sin(p.y*1.13+clock*.7);
        vec2 bend=vec2(noise(p*.7+clock*.13),noise(p*.44-clock*.15));
        float d=noise(p+1.81*bend)+.21*noise(p*3.33+bend);
        float fissure=abs(d-.53);
        float haze=smoothstep(2.,30.,-uvw.y)*(.935+.065*smoothstep(34.,53.,-uvw.y));
        vec3 c=mix(vec3(.24,.031,.16),vec3(.98,.16,.054),1.-smoothstep(.15,.51,fissure));
        c=mix(c,vec3(1.,.59,.048),1.-smoothstep(.045,.224,fissure));
        c=mix(c,vec3(1.,.89,.41),1.-smoothstep(.014,.075,fissure));
        c=mix(c,vec3(.89,.23,.13)-vec3(.14,.09,.015)*eclipse,haze);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  pool.position.set(0,-3.29,-24);
  scene.add(pool);
  return pool;
}

function tower(b,x,z,bottom,top,width,dark,light,glow) {
  const ring=[];
  for(let i=0;i<7;i++) {
    const a=(i+.2)*PI/3,dx=cos(a)*width,dz=sin(a)*width;
    ring.push([x+dx,top+.11*dx,z+dz]);
  }
  const down=p=>[p[0],bottom,p[2]];
  for(let i=0;i<6;i++) {
    const a=ring[i],d=ring[i+1];
    b.tri([x,top,z],a,d,light);
    b.quad(a,d,down(d),down(a),i%2?light:dark,glow);
  }
}

function guardian(b,x,y,z,scale) {
  const dark=0x371735, mid=0x642346, red=0x9f3541, base=0xe14931;
  const box=(u,h,d,w,k,c,v=c)=>b.rect(x+u*scale,y+h*scale,z+d*scale,w*scale,k*scale,c,v);
  const pos=(u,h,d)=>[x+u*scale,y+h*scale,z+d*scale];
  box(0,-6,0,6.2,13,mid,base);
  box(0,1,.2,7.4,5.4,dark,red);
  box(0,7,.2,7.9,1.2,mid,red);
  box(0,7.9,.4,9.1,.72,dark,red);
  box(0,8.6,.1,6.7,.6,mid);
  box(0,9.2,.1,4.4,.5,dark);
  box(0,9.7,.1,2.7,.52,mid);
  box(0,7.7,.45,8.6,.15,0xf3823b);
  const diamond=(width,d,c)=>{
    b.quad(pos(0,7.81+width,d),pos(width,7.81,d),pos(0,7.81-width,d),pos(-width,7.81,d),c);
  };
  diamond(2.12,.65,dark);
  diamond(1.58,.68,red);
  b.glow=1;
  diamond(.83,.71,0xff8d37);
  diamond(.54,.74,0xffdb84);
  b.glow=0;
  box(0,2,1,1.3,4,mid,red);
  box(0,.55,1.1,4.9,.85,dark);
  box(0,0,.9,5.8,.52,red);
  for(const s of [-1,1]){
    box(4.02*s,1,.1,1.1,4.8,red,mid);
    box(1.97*s,3.8,.7,2.23,1.12,0x2b1139);
    box(2*s,4.95,.93,2.98,.94,mid);
    b.tri(pos(.5*s,5.2,.97),pos(.5*s,4.23,.97),pos(3.5*s,5.2,.97),mid);
    b.tri(pos(3.53*s,3.65,.97),pos(3.53*s,1.22,.97),pos(2.09*s,2.98,.97),red,dark,red);
    box(4.12*s,1.92,.45,.54,2.6,dark);
    box(4.12*s,2.2,.5,.24,2,0xdb6033);
    box(1.74*s,.68,1.2,.38,.58,0xe76b2b);
    box(.58*s,.72,1.2,.4,.43,0xb44a35);
    box(1.49*s,1.71,1,.94,.53,mid);
    b.glow=1;
    box(1.95*s,4.12,.86,1.64,.56,0xf95623,0xffcc64);
    b.glow=0;
  }
}

function cascade(b,x,z,top,width,random) {
  b.glow=1;
  b.rect(x,-4,z,width+1.5,top+4,0xae2c37,0xff5718);
  for(let i=0;i<9;i++){
    const w=width/9,u=x-width/2+w*(i+.5);
    const hot=i===2||i===4||i===7;
    const c=hot?0xffbd32:i%2===0?0xf65224:0xff731e;
    const phase=2+random()*9;
    for(let y=top;y>-4;y-=1.07){
      b.glow=phase-y*1.35+top;
      b.rect(u,y-1.07,z+.04,w+.002,1.072,c);
    }
    b.glow=1;
    b.rect(u,-4,z+.14,w+.21,1+random()*.94,0xff9823,0xffdb6c);
  }
  b.glow=0;
}

function cliffs(scene,stage,mat,random) {
  for(let x=-65;x<stage.finish+66;x+=36){
    const b=new Facets();
    const inCave=q=>stage.tunnels.some(([a,d])=>q>a-5&&q<d+5);
    for(let k=0;k<13;k++){
      const u=x+k*2.82;
      if(inCave(u))continue;
      const h=(u>-33&&u<37?-2.6+1.52*sin(u*.24):.3+4.43*sin(u*.13))+random()*2.9;
      tower(b,u,-35-random()*2,-5,h,2.74,0x7b2140,0xa83341,0xff6329);
      if(k%5===0 && h>4)cascade(b,u,-31,h-1,1.7,random);
    }
    // Groups of partially submerged basalt break up the hot reflection
    // behind the coin trails. All of these sit well behind the play lane.
    for(let i=0;i<3;i++){
      const u=x+i*12+2*sin(x+i*66);
      if(inCave(u))continue;
      const z=-20+3*sin(u*.72);
      for(let j=-2;j<=2;j++){
        const h=-1.22-.74*Math.abs(j)+.59*sin(u*5+j*45);
        const d=j*.94;
        const tip=[u+d+.39*sin(3*d),h,z],base=[u+d,-3.7,z+.9];
        b.tri([u+d-1.5,-3.7,z],tip,base,0xf3522c,0x8e2540,0xe3382d);
        b.tri([u+d+1.5,-3.7,z],tip,base,0xdb362e,0x4f1933,0x9f2241);
      }
    }
    if(b.vertices.length) b.build(scene,mat);
  }
  for(const x of [65,183,246,359,444,551,675]){
    const b=new Facets();
    for(let i=-3;i<=3;i++)
      tower(b,x+2.3*i,-19+random()*2,-5,random()*5+1,1.63,0x48203f,0x6b2744,0xf4572e);
    guardian(b,x,1,-15,1.09);
    b.build(scene,mat);
  }
  for(const [index,[left,right]] of stage.tunnels.entries()){
    const b=new Facets();
    const dark=[0x281637,0x231538,0x251932,0x211437][index];
    const face=[0x51214b,0x442456,0x622036,0x4f2851][index];
    const width=right-left;
    for(let i=0;i<20;i++){
      const x=left+(i+.5)*width/20,z=-18+random()*3;
      const a=[x-width*.025,5,z],d=[x+width*.025,5,z];
      b.quad([a[0],42,z],[d[0],42,z],d,a,dark,face);
      b.quad(a,d,[d[0],-6,z],[a[0],-6,z],face,0xf43d23);
      tower(b,x,z-2,-6,39,width*.065,dark,face,face);
      tower(b,x,-11,-5,random()*3+.7,1.95,dark,face,0xdf4034);
      const arch=Math.sin((i+.5)*PI/20);
      const edge=10+index*.4+arch*(4+index%2)+random()*2;
      tower(b,x,-9,edge,42,1.94,dark,face,dark);
      const tip=[x-.5,edge-random()*3,-9];
      b.tri([x-.96,edge+.7,-8],[x,edge+.24,-7],tip,face,dark,0x942b44);
      b.tri([x+.96,edge+.68,-8],[x,edge+.24,-7],tip,dark,face,0xf25e26);
    }
    const falls=[[.23,.56,.89],[.32,.73],[.15,.28,.64,.79],[.28,.77]];
    for(const f of falls[index]){
      const x=left+width*f;
      cascade(b,x,-12,19,1.36+3.56*f,random);
    }
    const relief=[.13,.49,.89,.54][index];
    guardian(b,left+width*relief,1,-9,.91);
    if(index%2)guardian(b,left+width*.16,2,-9,.79);
    for(const x of [left,right]) {
      for(let j=-1;j<=1;j++)tower(b,x+j*2.36,-9.2+random(),-5,38,2,dark,face,0xaa3434);
      for(let k=0;k<3;k++) {
        const h=k*5.02+1;
        b.rect(x,h,-6.12,7.5,.69,dark,face);
        b.glow=1;
        b.rect(x,h+.17,-6.08,7.3,.13,0xf2683a);
        b.glow=0;
      }
    }
    b.build(scene,mat);
  }
}

function embers(scene,uniforms,random) {
  const g=new T.BufferGeometry(),points=[];
  for(let i=0;i<790;i++)points.push(random()*92,random()*36,-1.3-random()*24);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const sparks=new T.Points(g,new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock,resolution;
      varying float heat;
      void main(){
        vec3 p=position;
        float seed=fract(p.x*452.83);
        p.x+=.44*sin(clock*2.+p.y)-clock*(.43+seed*1.41);
        p.y+=clock*(1.39+2.4*seed);
        p.y=mod(p.y,36.)-3.3;
        p.x=cameraPosition.x+mod(p.x-cameraPosition.x,92.)-46.;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((.09+seed*.18)*resolution/(-v.z),1.,11.);
        gl_Position=projectionMatrix*v;
        heat=(.56+.28*sin(seed*283.+clock*2.66))*(1.-smoothstep(-3.,17.,p.y));
      }`,
    fragmentShader:`
      varying float heat;
      void main(){
        vec2 p=abs(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.56,.11,heat*(1.-smoothstep(.13,.5,p.x*1.45+p.y*.81)));
      }`
  }));
  sparks.frustumCulled=false;
  scene.add(sparks);
  return sparks;
}

export function createVolcano(scene,stage) {
  let seed=12983;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const uniforms={clock:{value:0},aspect:{value:1},resolution:{value:720},
                  pan:{value:0},eclipse:{value:0},after:{value:0}};
  const material=paint(uniforms);
  sunset(scene,uniforms);
  const distant=new T.Group(),cones=new T.Group();
  scene.add(distant,cones);
  ranges(distant,material,random);
  const vents=[[-72,-3,-99,.87],[35,5.8,-77,1.06],[105,11,-89,1.39],
               [197,6,-82,1.11],[261,14,-92,1.53],[366,9,-78,1.21]];
  for(const vent of vents)cone(cones,material,random,...vent);
  eruptions(cones,vents,uniforms,random);
  cliffs(scene,stage,material,random);
  const lake=lavaLake(scene,uniforms);
  const sparks=embers(scene,uniforms,random);
  return (time,camera,reduced)=>{
    const {x,y}=camera.position;
    uniforms.clock.value=reduced?0:time;
    uniforms.pan.value=x/stage.finish;
    uniforms.aspect.value=camera.aspect;
    uniforms.resolution.value=innerHeight;
    uniforms.eclipse.value=T.MathUtils.smoothstep(x,135,337);
    uniforms.after.value=T.MathUtils.smoothstep(x,513,683);
    // Snap to the two-unit lake grid so the waves stay fixed in world space.
    lake.position.x=Math.floor(x*.5)*2;
    distant.position.set(x*.77,(y-4.6)*.33,0);
    cones.position.set(x*.61-Math.max(0,1.2-camera.aspect)*23,(y-4.6)*.21,0);
    sparks.visible=!reduced;
  };
}
