import * as T from 'three';

const {sin,cos}=Math;
const rgb=c=>[(c>>16)&255,(c>>8)&255,c&255];

// The valley is painted in display space. Keep glowing windows and the
// light inside the glacier independent of the changing light outdoors.
function alpineLight(uniforms) {
  return new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,
    vertexShader:`
      attribute vec3 paint;
      attribute float lit;
      uniform float evening,night;
      varying vec3 color;
      void main(){
        vec3 c=paint;
        float snow=smoothstep(.49,1.,c.r);
        vec3 sunset=c*vec3(.87,.65,.85)+vec3(.15,.005,.04);
        sunset+=snow*vec3(.19,.10,-.05);
        vec3 moon=c*vec3(.4,.52,.7)+vec3(.01,.0,.07);
        moon+=snow*vec3(.17,.23,.17);
        color=mix(mix(c,sunset,evening),moon,night);
        color=mix(color,c,lit);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 color;
      void main(){gl_FragColor=vec4(color,1.);}
    `
  });
}

function winterSky(scene,uniforms) {
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,
    vertexShader:`
      varying vec2 screen;
      void main(){
        screen=position.xy*.5;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      uniform float evening,night,clock,aspect,pan;
      varying vec2 screen;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.132,.149,.169));
        q+=dot(q,q.yzx+18.03);
        return fract((q.x+q.y)*q.z);
      }
      vec3 curtain(vec2 p,float layer){
        float x=p.x*.83+clock*.021+layer*3.;
        float wave=.065*sin(x*6.)+.022*sin(14.*x)+.007*sin(30.*x);
        float d=p.y-.27-wave-layer*.13;
        float edge=smoothstep(-.022,.015,d);
        float streak=.66+.11*cos(x*114.+2.*sin(x*159.))+.075*sin(x*393.);
        float span=.056+.102*(.5+.5*sin(8.*x));
        float fade=exp(-max(0.,d)/span);
        vec3 aurora=mix(vec3(.19,.04,.66),vec3(.04,.94,.62),fade);
        return aurora*(edge*streak*fade+.23*exp(-abs(d)*21.));
      }
      void main(){
        vec2 p=screen*vec2(aspect,1.);
        float h=smoothstep(.075,.53,p.y);
        vec3 c=mix(vec3(.93,.972,1.),vec3(.38,.82,.986),smoothstep(.036,.27,p.y));
        c=mix(c,vec3(.09,.477,.887),h*h);
        c=mix(c,mix(vec3(1.,.74,.57),vec3(.39,.29,.76),h),evening);
        c=mix(c,mix(vec3(.28,.56,.81),vec3(.014,.047,.25),h),night);
        vec2 q=p+vec2(pan,0.);
        vec2 cell=46.*q;
        float seed=hash(floor(cell));
        vec2 d=abs(fract(cell)-.1-.8*fract(vec2(143.,253.)*seed));
        float star=(1.-smoothstep(.004,.061,length(d)))*step(.80,seed);
        star+=step(.99,seed)*max(0.,1.-length(d)*3.9)*max(0.,1.-min(d.x,d.y)*32.);
        c+=star*(.64+.28*sin(seed*393.+clock*1.6))*night*h;
        c+=(curtain(q,0.)+.53*curtain(q,1.))*night;
        // A broad halo around the winter sun becomes a silver moon.
        float sunX=min(.345*aspect,.61)-pan*.72;
        vec2 v=p-vec2(sunX,.324-.142*evening+.034*night);
        float r=length(v);
        float size=min(.071,.091*aspect);
        c+=mix(vec3(1.,.80,.38),vec3(.26,.63,1.),night)*
          (.42*exp(-r*r*47.)+.09*exp(-abs(r-.158)*245.)+.24*exp(-abs(r-size)*121.));
        c=mix(c,vec3(1.,1.,.917+.083*night),1.-smoothstep(size-.001,size+.001,r));
        // Wind-sheared cloud banks.
        for(int i=0;i<3;i++){
          float k=float(i);
          float x=q.x*1.68+.75*k+.014*clock;
          float y=p.y-.143-.079*k-.014*sin(x*2.7);
          float scale=.55+.26*sin(18.*x)+.17*cos(39.*x)+.14*sin(68.*x);
          float height=(.035-.008*k)*scale;
          float cloud=smoothstep(-.004,.001,y)*(1.-smoothstep(height-.004,height+.003,y));
          cloud*=smoothstep(.08,.31,.45*cos(6.8*x)+.38*sin(5.2*x));
          c=mix(c,mix(vec3(.98,.99,1.),vec3(1.,.72,.6),evening),
              cloud*(.75-.48*k*.5)*(1.-night));
        }
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=100;
  scene.add(sky);
}

// Bake static pieces in short stretches so culling costs one test per
// group of trees, ridge or chalet, independent of its detail.
class Batch {
  vertices=[];
  colors=[];
  lights=[];
  lit=0;
  tri(a,b,c,u,v=u,w=u) {
    this.vertices.push(...a,...b,...c);
    for(const color of [u,v,w])this.colors.push(...(typeof color==='number'?rgb(color):color));
    this.lights.push(this.lit,this.lit,this.lit);
  }
  quad(a,b,c,d,u,v=u) {
    this.tri(a,b,c,u,u,v);
    this.tri(a,c,d,u,v,v);
  }
  rect(x,y,z,w,h,c,base=c) {
    const l=x-w*.5,r=l+w;
    this.quad([l,y+h,z],[r,y+h,z],[r,y,z],[l,y,z],c,base);
  }
  line(a,b,w,c) {
    const dx=b[0]-a[0],dy=b[1]-a[1],d=w*.5/Math.hypot(dx,dy);
    const p=([x,y,z],s)=>[x+dy*d*s,y-dx*d*s,z];
    this.quad(p(a,1),p(a,-1),p(b,-1),p(b,1),c);
  }
  build(scene,material) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3));
    g.setAttribute('paint',new T.Uint8BufferAttribute(this.colors,3,true));
    g.setAttribute('lit',new T.Float32BufferAttribute(this.lights,1));
    const mesh=new T.Mesh(g,material);
    scene.add(mesh);
    return mesh;
  }
}

// Offset slices down each massif give a serrated silhouette. The crest
// splits the windward snow from a steep, blue face on the left.
function mountains(scene,mat,rand) {
  for(const far of [true,false]) {
    const palette=far ?
      [0xf6fcff,0xd6f1ff,0xa4d3f6,0x8ebbec,0x81b5e9,0xb1ddfa] :
      [0xfffdf6,0xd2eeff,0x8ab9ef,0x558adc,0x4177c1,0x9edcfb];
    const [white,ice,pale,shade,rock,mist]=palette;
    const peaks=far ? Array.from({length:26},(_,i)=>[-210+i*40+rand()*12,1+rand()*29,77+rand()*45]) : [
      [-117,14,98],[-71,2,125],[-46,16,86],[-14,3,82],[18,1,82],[49,13,104],
      [97,6,92],[129,14,89],[168,4,92],[207,23,105],[242,5,92],[280,12,109],
      [332,19,116],[392,4,104],[434,21,130],[491,9,117],[540,2,126],
      [594,17,101],[633,9,97],[689,19,146]
    ];
    for(const [x,top,width] of peaks) {
      const b=new Batch(),z=(far?-184:-108)-rand()*12;
      const base=far?-74:-55;
      // Each side has its own incline. Sample a folded, sloping ridge
      // and follow its gullies down the face, through rock into valley haze.
      const drift=(rand()-.5)*.71;
      const slope=.79+rand()*.4;
      const spine=[-.69,-.47,-.36,-.21,-.11,.03,.18,.26,.45,.65];
      const depth=[-.12,.08,.02,.16,.11,.23,.13,.16,.01,-.12];
      const bright=[false,true,false,true,false,true,false,true,true];
      let row=spine.map(()=>[x,top,z]);
      const iceLine=spine.map(()=>.16+rand()*.18);
      for(let j=1;j<=9;j++){
        const k=j/9;
        const spread=width*(k**1.17)*slope;
        const next=spine.map((u,i)=>{
          const ridge=drift*(1.3-k)+u+(rand()-.5)*.151;
          const y=top+(base-top)*k+5*(rand()-.5)+sin(i*2.72)*2.6;
          return [x+ridge*spread,y,z+spread*(depth[i]+(rand()-.5)*.066)];
        });
        for(let i=0;i<spine.length-1;i++){
          const a=row[i],l=next[i],r=next[i+1],d=row[i+1];
          const light=bright[i],cap=k<iceLine[i];
          const u=light?(cap?white:ice):(cap?pale:shade);
          const v=light?(cap?ice:pale):(cap?shade:rock);
          const f=k<.41?u:mist;
          if(i%2){
            b.tri(a,l,d,u,f,u);
            b.tri(d,l,r,u,f,k<.64?v:f);
          }else{
            b.tri(a,l,r,u,k<.64?v:f,f);
            b.tri(a,r,d,u,f,u);
          }
        }
        row=next;
      }
      b.build(scene,mat);
    }
  }
}

// A frosted fir. A broken hem of snow sits above each dark tier.
function fir(b,x,y,z,h,near) {
  const green=near?0x185379:0x32679a, dark=near?0x153d65:0x275184;
  const snow=near?0xe8faff:0xb7dff7,shadow=near?0x82b8e6:0x70a4d9;
  b.rect(x,y,z,h*.066,h*.35,dark);
  for(const [base,top,w] of [[.15,.63,.25],[.38,.82,.206],[.607,1,.157]]){
    const p=(u,v,d=0)=>[x+h*w*u,y+h*(base+v*(top-base)),z+h*w*d];
    const tip=p(.05,1),l=p(-1,.03),m=p(-.14,-.06,.79),r=p(1,.045);
    b.tri(l,m,tip,dark);
    b.tri(m,r,tip,green);
    const a=p(-1.04,.24,.055),c=p(-.19,.134,.81),d=p(1.04,.25,.055);
    b.tri(a,c,tip,shadow);
    b.tri(c,d,tip,snow);
    b.tri(a,p(-.76,.077,.39),c,shadow);
    b.tri(c,p(.59,.105,.456),d,snow);
  }
}

function forest(scene,mat,rand,stage) {
  for(const [z,base,sway,step] of [[-70,-8,3.4,.91],[-48,-8.8,3.7,1.18],[-30,-8.4,4.4,1.87],[-12,-11.2,4.7,2.7]]){
    // In the glacier, drop the near bank below the ice walls.
    const high=x=>base-(z===-12?18*stage.caveAmount(x):0)+sway*(.68*sin(x*.119+z)+.32*cos(x*.21)+.08*sin(x*1.4));
    for(let x=-126;x<711;x+=42) {
      const b=new Batch();
      for(let i=x;i<x+42;i+=3.5) {
        const a=high(i),y=high(i+3.5);
        b.quad([i,a,z],[i+3.5,y,z],[i+3.5,-35,z],[i,-35,z],z<-40?0x88b5e4:0x649bd6,0x24529d);
        b.quad([i,a,z+.01],[i+3.5,y,z+.01],[i+3.5,y-2,z+4],[i,a-2,z+4],
          z<-40?0xb6dffc:0xddf6ff,z<-40?0x83b5e4:0x8ebfe9);
      }
      for(let i=x;i<x+42;i+=step){
        const px=i+rand()*step;
        const y=high(px)-1;
        if(z<-40) {
          const h=1+rand()*5;
          b.tri([px-step*1.37,y,z+.56],[px+step*1.37,y,z+.56],[px,y+h,z+.56],
            z<-60?0x87b8e7:0x6ba0d9,z<-60?0x87b8e7:0x6ba0d9,z<-60?0x679fd6:0x4d84c1);
        }else{
          const near=z>-15;
          if(near && stage.caveAmount(px)>.1)continue;
          if(near && sin(i*.34)<-.39)continue;
          fir(b,px,y,z+1+rand()*1.64,(near?5:3)+rand()*(near?6:4),near);
        }
      }
      b.build(scene,mat);
    }
  }
}

// Attic windows, warm timber and deep snow on a row of chalets.
function village(scene,mat,rand) {
  for(const [center,n] of [[-8,2],[64,1],[166,3],[212,2],[355,2],[449,1],[570,3]]) {
    const b=new Batch();
    for(let i=-n;i<=n;i++){
      const x=center+i*7.45,y=-10+rand()*.6,z=-22-Math.abs(i)*3.57-rand();
      const w=2.74+rand()*1.34,h=(!i?9.65:5.5)+rand()*1.95;
      const point=(a,u,v)=>[x+a*w,y+h+u*w,z+v*w];
      const cedar=i%2?0x926378:0x834d67;
      b.rect(x,y,z,w*2,h,cedar,0x565081);
      b.tri(point(-1,0,0),point(1,0,0),point(0,.93,0),cedar);
      for(const side of [-1,1]){
        b.quad(point(side,0,0),point(side,0,-1.56),point(side,-h/w,-1.56),point(side,-h/w,0),0x4e3f62);
        b.quad(point(0,1,-1.7),point(0,1,.15),point(side*1.21,-.09,.15),
               point(side*1.21,-.09,-1.7),side===1?0xe5f8ff:0x97c3ec);
        b.line(point(0,.90,.18),point(side*1.23,-.19,.18),.55,0x513353);
        b.line(point(0,1,.2),point(side*1.23,-.09,.2),.49,0xbddafd);
        b.line(point(0,1.07,.21),point(side*1.22,-.02,.21),.23,0xfff8f1);
        for(const k of [.17,.89])b.rect(x+side*w*k,y,z+.02,.17,h,0x4d3250);
        b.rect(x+side*.53*w,y+h-1.8,z+.04,w*.46,1.52,0x463453);
        b.lit=1;
        b.rect(x+side*.53*w,y+h-1.66,z+.08,w*.368,1.24,0xfff7ab,0xff8f4d);
        b.lit=0;
        b.rect(x+side*.53*w,y+h-1.66,z+.1,.12,1.26,0x674052);
        b.rect(x+side*.53*w,y+h-1.06,z+.12,w*.42,.12,0x674052);
        b.rect(x+side*.53*w,y+h-1.88,z+.15,w*.54,.19,0xcfeaff);
      }
      b.rect(x,y+h+.14,z+.04,.96,.98,0x493151);
      b.lit=1;
      b.rect(x,y+h+.25,z+.07,.65,.68,0xffed8d,0xff9f51);
      b.lit=0;
      b.rect(x+.68*w,y+h+.14,z-1.27,.56,2.56,0x654054);
      b.rect(x+.68*w,y+h+2.6,z-1.25,.77,.25,0xd3ebff);
      b.rect(x,y+h-2.37,z+.27,w*2.1,.37,0x4b3c58);
      b.rect(x,y+h-2.04,z+.33,w*2.12,.21,0xa2c5eb);
      b.rect(x,y+h-4.96,z+.04,1.43,2.58,0x4c385c);
      b.lit=1;
      b.rect(x,y+h-3.72,z+.06,.72,.95,0xffcd84);
      b.lit=0;
      if(!i){
        for(let j=-4;j<=4;j++){
          const u=j*.24;
          b.lit=1;
          b.rect(x+u*w,y+h+(.59-.87*Math.abs(u))*w,z+.24,.16,.19,j%2?0xffbf67:0xffeb9b);
          b.lit=0;
        }
      }
    }
    // Snow drifts across each doorstep then falls away into the valley.
    const radius=(n+1)*8;
    const crest=u=>-4.72-.003*u*u+.45*sin(u*.81)-Math.max(0,Math.abs(u)-radius+7);
    for(let u=-radius;u<radius;u+=2){
      const x=center+u,a=crest(u),d=crest(u+2);
      b.quad([x,a,-20],[x+2,d,-20],[x+2,d-2,-19],[x,a-2,-19],0xe9fbff,0x9ac7ee);
      b.quad([x,a-2,-19],[x+2,d-2,-19],[x+2,-28,-19],[x,-28,-19],0x82b5e9,0x305b99);
    }
    b.build(scene,mat);
  }
}

// The gondolas follow parabolic cable spans. Their hangers stay upright
// as they crest each support. Return points are hidden behind mountains.
function cableways(scene,mat) {
  const cars=[];
  for(const [left,right,z,base,slope] of [
    [-68,107,-36,7.1,.065],[112,259,-33,12,-.041],[401,647,-39,7.5,.052]
  ]){
    const b=new Batch();
    const n=Math.ceil((right-left)/57),span=(right-left)/n;
    const height=d=>{
      const u=d/span%1;
      return base+d*slope-8*u*(1-u);
    };
    for(let i=0;i<=n;i++){
      const x=left+span*i,y=base+span*i*slope;
      b.quad([x-.84,-15,z-.22],[x+.84,-15,z-.22],[x+.37,y,z-.22],[x-.37,y,z-.22],0x456d9d);
      b.rect(x,y-.24,z-.15,2.8,.44,0x315b87);
      b.rect(x,y+.15,z-.11,2.94,.16,0xccedff);
      for(const s of [-1,1])b.line([x,y-1.52,z-.1],[x+s*1.12,y-.1,z-.1],.22,0x3f6089);
      if(i===n)continue;
      for(let j=0;j<16;j++) {
        const a=(i+j/16)*span,d=a+span/16;
        b.line([left+a,height(a),z],[left+d,height(d),z],.099,0x314d77);
      }
    }
    b.build(scene,mat);
    const count=n*2;
    for(let i=0;i<count;i++) {
      const gondola=new Batch();
      gondola.rect(0,-1.94,0,.185,2.01,0x30496c);
      gondola.rect(0,-.14,.03,1.03,.27,0x345682);
      gondola.rect(0,-4.55,0,3.15,2.76,0xbd3349);
      gondola.rect(0,-4.71,-.01,2.55,.24,0x602e50);
      gondola.rect(0,-4.44,.04,2.92,1,0xff6449,0xe33245);
      gondola.rect(0,-3.71,.07,3.19,.185,0xffc755);
      gondola.rect(0,-2.21,.03,3.49,.37,0x9c2942);
      gondola.rect(0,-1.91,.08,3.37,.28,0xdaeeff);
      for(const side of [-1,1]){
        gondola.rect(side*.696,-3.35,.036,1.30,1.12,0x162f57);
        gondola.rect(side*.696,-3.21,.065,1.06,.95,0x254b75,0x69b8cc);
        gondola.line([side*.696-.34,-2.8,.09],[side*.696,-2.34,.09],.11,0x90c8db);
      }
      const car=gondola.build(scene,mat);
      cars.push(t=>{
        const d=(6+i*span*.5+t*2.47)%(right-left);
        car.position.set(left+d,height(d),z+.33);
      });
    }
  }
  return t=>{for(const move of cars)move(t);};
}

function glaciers(scene,mat,rand,tunnels) {
  const colors=[
    [0x195493,0x216bb4,0x68eaf9,0xc0ffff],
    [0x283378,0x434691,0x7f92ed,0xf5c9ff],
    [0x0b4275,0x146c93,0x58deb7,0xa0ffe5]
  ];
  tunnels.forEach(([left,right],i)=>{
    const [rock,blue,crystal,frost]=colors[i];
    const b=new Batch();
    b.lit=1;
    const w=(right-left)/8;
    for(let j=0;j<8;j++){
      const x=left+w*j,z=-18;
      b.rect(x+w/2,-40,z,w+.002,45,blue,0x10204c);
      b.rect(x+w/2,5,z,w+.002,40,0x0e1748,blue);
      for(const sign of [-1,1]){
        const p=(u,v,d)=>[x+u*w,5+sign*v,z+d];
        for(let k=0;k<4;k++) {
          const u=k*.25;
          const edge=v=>p(v,8.78+.52*cos(5.31*(j+v))+.48*sin(18.6*(j+v)),12);
          const lo=edge(u),hi=edge(u+.25);
          b.quad(p(u,34,12),p(u+.25,34,12),hi,lo,0x0d123f,0x172552);
          b.tri(lo,hi,p(u+.2,10.5,12.03),rock,blue,0x142052);
        }
        const a=p(0,1+rand()*4,1),tip=p(.65,rand()*2-2,5),d=p(1,3,1);
        b.tri(a,tip,p(.34,15,2),blue,rock,0x212552);
        b.tri(d,tip,p(.34,15,2),blue,rock,blue);
        b.quad(p(0,18,2),p(1,18,2),p(1,9,10),p(0,9,10),0x172254,rock);
        b.tri(p(0,10,8),p(1,10,8),p(.27,5+rand()*3,10),rock,blue,crystal);
        for(let k=0;k<4;k++){
          const u=(k+rand())/4,start=8+rand()*3;
          const q=p(u,start,10),r=p(u+.10,start,10),s=p(u+.28,start,10);
          const end=p(u+.12,start-1.74-rand()*3.53,11);
          b.quad(q,s,p(u+.28,13,10),p(u,13,10),rock,blue);
          b.tri(q,r,end,blue,rock,frost);
          b.tri(r,s,end,crystal,blue,frost);
        }
      }
      // Prisms along the cave floor. Keep the middle open to silhouette
      // the actual pickup path and the floating snowflakes.
      const foot=-4.34+.4*sin(j*2);
      for(let k=0;k<3;k++){
        const h=3.6+2.4*cos(1.87*j+1.4*k);
        const u=x+w*.4+.77*k,z=-9.1+.32*k;
        const p=(a,d)=>[u+a+(k-1)*d*.29,foot+d,z];
        const m=p(.06,h-.67),top=p(.05,h);
        b.quad(p(-.48,0),p(.05,0),m,p(-.48,h-.87),rock,blue);
        b.quad(p(.05,0),p(.53,0),p(.53,h-.96),m,blue,crystal);
        b.tri(m,p(-.48,h-.87),top,blue,frost,crystal);
        b.tri(m,p(.53,h-.96),top,frost,crystal,frost);
      }
      // Blue-white glints behind the play path.
      for(let k=0;k<12;k++){
        const u=x+rand()*w,y=rand()*14-1,s=.047+rand()*.1;
        b.tri([u-s,y,-10],[u,y+s*1.5,-10],[u+s,y,-10],crystal);
        b.tri([u-s,y,-10],[u,y-s*1.5,-10],[u+s,y,-10],blue,crystal,crystal);
      }
    }
    // Enormous columns of shifting blue ice frame each mouth.
    for(const side of [-1,1]){
      const edge=side===1?right:left;
      const p=(u,y,z)=>[edge+u*side,y,z];
      for(let k=0;k<5;k++){
        const dx=(rand()*4-2.2)*(k===0?0:1),z=-8-k*1.4;
        const start=p(dx,-34,z),top=p(dx*.1,40,z);
        if(!k)b.rect(edge,-34,z-.6,2.5,74,rock);
        const outer=p(dx+3,4+k*1.44,z),inner=p(dx-3,5-k*.74,z);
        const ridge=p(dx,9-k*1.36,z+3);
        b.tri(start,outer,ridge,rock,crystal,blue);
        b.tri(start,inner,ridge,rock,rock,blue);
        b.tri(top,outer,ridge,blue,frost,crystal);
        b.tri(top,inner,ridge,0x17194b,rock,blue);
      }
    }
    b.build(scene,mat);
  });
}

// Snow wraps in a world-space volume behind the player. Its parallax comes
// from the same camera as the mountains, even on very high jumps.
function snowfall(scene,uniforms,rand) {
  const g=new T.BufferGeometry(),points=[];
  for(let i=0;i<1000;i++)points.push(rand()*105,rand()*46,-.9-rand()*29);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const flakes=new T.Points(g,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,resolution,weather;
      varying float alpha;
      void main(){
        vec3 p=position;
        float id=fract(p.x*482.17);
        p.x+=.59*sin(clock*1.24+p.y)-clock*(.42+id);
        p.y-=clock*(.82+id*1.45);
        vec2 wrap=vec2(105.,46.);
        p.xy=cameraPosition.xy+mod(p.xy-cameraPosition.xy,wrap)-wrap*.5;
        vec4 pos=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((.115+.116*id)*resolution/(-pos.z),1.,8.);
        gl_Position=projectionMatrix*pos;
        alpha=(.47+.41*id)*weather;
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        gl_FragColor=vec4(1.,1.,1.,alpha*(1.-smoothstep(.19,.5,length(gl_PointCoord-.5))));
      }`
  }));
  flakes.frustumCulled=false;
  scene.add(flakes);
  return flakes;
}

export function createAlps(scene,stage) {
  let seed=7329;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const uniforms={clock:{value:0},pan:{value:0},evening:{value:0},night:{value:0},
    aspect:{value:1},resolution:{value:720},weather:{value:1}};
  const material=alpineLight(uniforms);
  winterSky(scene,uniforms);
  mountains(scene,material,rand);
  forest(scene,material,rand,stage);
  village(scene,material,rand);
  const move=cableways(scene,material);
  glaciers(scene,material,rand,stage.tunnels);
  const flakes=snowfall(scene,uniforms,rand);
  return (time,camera,reduced,run)=>{
    const t=reduced?0:time,x=camera.position.x;
    uniforms.pan.value=x*.00075;
    uniforms.aspect.value=camera.aspect;
    uniforms.resolution.value=innerHeight;
    uniforms.clock.value=t;
    // The original daylight route reaches the aurora by distance. On
    // replays the snow lets up at dusk, even if Pip waits on the first bank.
    const weather=run?.weather;
    let snow=1;
    if(weather){
      const night=reduced?1:T.MathUtils.smoothstep(run.clock/run.speed,2,8+4*weather.phase);
      uniforms.evening.value=weather.warm?1:.64;
      uniforms.night.value=night;
      snow=.82*(1-night);
    }else{
      uniforms.evening.value=T.MathUtils.smoothstep(x,203,314);
      uniforms.night.value=T.MathUtils.smoothstep(x,355,438);
    }
    uniforms.weather.value=(1-stage.caveAmount(x))*snow;
    flakes.visible=!reduced && uniforms.weather.value>0;
    move(t);
  };
}
