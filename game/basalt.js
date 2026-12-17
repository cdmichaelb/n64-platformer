import * as T from 'three';
import {BREAK_AFTER,REBUILD_AFTER} from './cinder-stage.js';

const {sin,cos,abs,exp,PI,min,max}=Math, tau=2*PI;
const ink=0x17142c, plum=0x332442, flint=0x52405b, slate=0x706377;
const copper=0xac4426, orange=0xff8028, gold=0xffc035, sun=0xffeb87, ivory=0xfffdeb;
const teal=0x007581, cyan=0x21f9dc, mint=0xb5ffef;
const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const rock=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});

// Batch each shelf or moving piece independently so the renderer can cull it.
class Facets {
  vertices=[]; colors=[]; tint=new T.Color();
  pt(p,c) {
    this.vertices.push(...p);
    this.tint.setHex(c).toArray(this.colors,this.colors.length);
  }
  tri(c,a,b,d,end=c) {this.pt(a,c);this.pt(b,c);this.pt(d,end);}
  quad(c,a,b,d,e,end=c) {
    this.tri(c,a,b,d,end);this.tri(end,d,e,a,c);
  }
  box(c,x,y,z,w,h,d,a=0) {
    const corners=z=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>[
      x+(cos(a)*w*i-sin(a)*h*j)/2,y+(sin(a)*w*i+cos(a)*h*j)/2,z
    ]);
    const f=corners(z+d/2),b=corners(z-d/2);
    this.quad(c,...f);this.quad(c,...b);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      this.quad(c,f[i],f[j],b[j],b[i]);
    }
  }
  ring(c,x,y,z,r,h,cap=r,n=10) {
    const p=(i,w,height)=>[x+w*sin(i*tau/n),height,z+w*cos(i*tau/n)];
    for(let i=0;i<n;i++){
      const a=p(i,r,y), b=p(i+1,r,y), d=p(i+1,cap,y+h), e=p(i,cap,y+h);
      this.quad(c,a,b,d,e);
      this.tri(c,d,e,[x,y+h,z]);
      this.tri(c,a,b,[x,y,z]);
    }
  }
  mesh(g,mat=rock) {
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    if(mat!==lit)geom.computeVertexNormals();
    const m=new T.Mesh(geom,mat);
    m.receiveShadow=!!mat.isMeshLambertMaterial;
    g.add(m);
    return m;
  }
}
function anchor(parent,x,y,z=0) {
  const o=new T.Group();
  o.position.set(x,y,z);
  parent.add(o);
  return o;
}

// Fractured cap over a cliff of jointed hexagonal basalt. Column faces are
// lit from below by the lava. The cool flat top is the stable running lane.
function mesa(scene,stage,{left,right,top},rand) {
  const width=right-left, half=width*.5, center=left+half;
  const deck=anchor(scene,center,top);
  const floor=new Facets(),wall=new Facets(),props=new Facets();
  floor.box(0x685d80,0,-.127,0,width,.254,3.68);
  const palette=[0x514666,0x504365,0x493d5e,0x625072,0x5c4c71];
  for(let x=-half+.35;x<half-.45;x+=.38+rand()*.93){
    const z=(rand()-.5)*3.1,s=.07+rand()*.31;
    floor.tri(0x8c8297,[x-s,.003,z],[x,.003,z-.09],[x+s,.003,z+.05]);
    floor.tri(0x413951,[x-s,.003,z],[x,.003,z+.044],[x+s,.003,z+.05]);
  }
  for(const side of [1,-1]) {
    // Orient a pair of opposite edges along the length and another pair
    // along the sides. The visible corners meet at the collision bounds.
    for(const end of [false,true]) {
      const face=end?half:1.84, extent=end?1.84:half;
      const p=(x,y,s=0)=>end?[side*(face+s),y,x]:[x,y,side*(face+s)];
      const count=Math.ceil(2*extent/1.16),unit=2*extent/count;
      let last=-.39;
      for(let i=0;i<count;i++) {
        const x=-extent+i*unit,x1=x+unit;
        const y=i===count-1?-.39:-.281-rand()*.235;
        const tint=palette[Math.floor(rand()*palette.length)];
        wall.quad(0xccad99,p(x,0),p(x1,0),p(x1,-.096,.035),p(x,-.096,.035),0x977d87);
        wall.quad(tint,p(x,-.096,.035),p(x1,-.096,.035),p(x1,y),p(x,last),plum);
        wall.quad(ink,p(x,last),p(x1,y),p(x1,-top-5,-.22),p(x,-top-5,-.22),0x6d1934);
        // Each column has a narrow light side, a broad plane, and a shadow.
        const flare=.12+rand()*.135,cut=.63+rand()*1.22;
        const q=(f,v,d)=>p(x+f*unit,last+(y-last)*f-v,d);
        const angles=[[0,-.063],[.22,flare],[.81,flare],[1,-.063]];
        for(let j=0;j<3;j++){
          const [f,d]=angles[j],[g,h]=angles[j+1];
          const stone=[tint,0x352946,0x241d35][j];
          const reflected=[0xbf3545,0x842136,0xef4e32][j];
          wall.quad(plum,q(f,0,0),q(g,0,0),q(g,.18,h),q(f,.18,d),stone);
          wall.quad(stone,q(f,.18,d),q(g,.18,h),q(g,cut,h*.76),q(f,cut,d*.76),ink);
          wall.quad(ink,q(f,cut,d*.76),q(g,cut,h*.76),q(g,top+3,h*.6),q(f,top+3,d*.6),reflected);
        }
        if(rand()<.32){
          // Small red-hot runnels in the joints between columns.
          const len=.51+rand()*2.03;
          wall.tri(0xfb4823,q(.033,.12,.045),q(.115,.124,.11),q(.12,len,.108),0x8f2040);
          wall.tri(sun,q(.051,.126,.063),q(.083,.136,.093),q(.098,len*.48,.138),orange);
        }
        last=y;
      }
    }
  }
  const clear=x=>abs(x)>2.1 && abs(x-stage.finish)>3.7 &&
    stage.flags.every(a=>abs(x-a)>1.6) && stage.springs.every(a=>abs(x-a)>1.32);
  for(let x=-half+.48;x<half-.46;x+=.9+rand()*1.55){
    if(!clear(x+center))continue;
    const r=.12+rand()*.27;
    props.ring(flint,x,-.05,-1.5,r,.11+r*.4,r*.59,5);
    if(rand()<.47){
      // Radiating deposits of dark volcanic glass.
      for(let j=-1;j<=1;j++){
        const h=(j===0?.96:.58)*(.39+rand()*.78);
        const k=x+j*.22,z=-1.57;
        for(let i=0;i<5;i++){
          const v=l=>[k+.166*sin(l*tau/5),0,z+.166*cos(l*tau/5)];
          wall.tri([0x504177,0x282746,0x3f2a58,0x826592,0x78669e][i],
            v(i),v(i+1),[k+.235*j,h,z],j===0?0xb794cb:slate);
        }
      }
    }
  }
  if(left<0)sentinel(props,wall,-3.35-center);
  if(right>stage.finish)sentinel(props,wall,stage.finish+4.51-center);
  floor.mesh(deck);
  wall.mesh(deck,lit);
  if(props.vertices.length)props.mesh(deck).castShadow=true;
}

// A small carved guardian at the trailhead and its twin by the bell.
function sentinel(b,l,x) {
  const z=-1.25;
  b.box(ink,x,.22,z,1.8,.46,1.13);
  b.box(gold,x,.44,z,1.86,.108,1.16);
  b.box(plum,x,1.03,z,1.58,1.22,.984);
  b.box(flint,x,1.61,z,1.77,1.21,1.01);
  b.box(ink,x,1.62,z+.515,1.68,.57,.054);
  for(const s of [-1,1]){
    b.box(copper,x+s*.998,1.31,z,.333,.91,.614);
    l.box(gold,x+s*1.02,1.28,z+.321,.185,.615,.065);
    l.box(teal,x+s*.396,1.592,z+.574,.567,.289,.042,.142*s);
    l.box(cyan,x+s*.396,1.616,z+.61,.431,.206,.045,.142*s);
    l.box(mint,x+s*.395,1.625,z+.659,.108,.189,.031);
    b.box(slate,x+s*.449,1.92,z+.576,.909,.289,.25,.182*s);
    b.box(0x928395,x+s*.477,2.037,z+.59,.909,.092,.27,.182*s);
    b.box(gold,x+s*.602,.906,z+.551,.136,.42,.125);
    b.box(slate,x+s*.65,2.281,z,.549,.51,.972);
    l.box(cyan,x+s*.663,2.277,z+.506,.22,.189,.046);
  }
  b.box(slate,x,1.391,z+.614,.307,.539,.372);
  b.box(ink,x,.837,z+.551,.89,.197,.072);
  for(let i=-1;i<=1;i++)l.box(orange,x+.242*i,.843,z+.613,.101,.099,.03);
  b.box(orange,x,2.445,z,.747,.691,.818,PI/4);
  b.box(copper,x,2.445,z+.436,.581,.581,.059,PI/4);
  l.box(cyan,x,2.445,z+.476,.361,.361,.059,PI/4);
  l.box(mint,x,2.505,z+.514,.159,.159,.051,PI/4);
}


// Each seam is sampled once, then used by BOTH neighboring pieces. The
// tops meet until the first tremor. Slabs separate on their own pivots.
function brittle(scene,span,rand) {
  const {left,right,top}=span;
  const width=right-left, n=5, dx=width/n;
  const group=anchor(scene,(left+right)/2,top);
  const seams=Array.from({length:n+1},(_,i)=>
    Array.from({length:7},()=>i*dx-width/2+(i===0||i===n?0:(rand()-.5)*.51)));
  const parts=[];
  const cap=rock.clone(),heat=lit.clone();
  for(let i=0;i<n;i++){
    const x=dx*(i+.5)-width/2;
    const pivot=anchor(group,x,-.56);
    const b=new Facets(),f=new Facets();
    const a=seams[i],d=seams[i+1];
    const v=(seam,j,y=0,pad=0)=>[seam[j]-x+pad,y+.56,(j-3)*.601];
    const color=[0xea8c3e,0xffb24d,0xe9913f,0xfca74a,0xf6963b][i];
    for(let j=0;j<6;j++){
      const k=j+1;
      b.quad(color,v(a,j),v(d,j),v(d,k),v(a,k));
      for(const [seam,s] of [[a,1],[d,-1]]) {
        const crack=.045+rand()*.034;
        f.quad(0x782838,v(seam,j,.005),v(seam,k,.005),v(seam,k,.005,s*.044),v(seam,j,.005,s*crack));
        f.quad(0x803332,v(seam,j),v(seam,k),v(seam,k,-.52),v(seam,j,-.52),0x46152b);
        f.tri(0x46152b,v(seam,j,-.52),v(seam,k,-.52),[.03,-1.153,0],orange);
        if(j===2||j===4)f.tri(0x8e3235,v(seam,j,.006),v(seam,j,.006,s*.16),v(seam,k,.006,s*.49));
      }
    }
    // Broken ochre crust sits above an exposed glowing interior.
    for(const j of [0,6]) {
      const q=j===0?-1:1;
      const front=(seam,y,dz=0,u=0)=>[seam[j]-x+u,y+.56,q*(1.803+dz)];
      const y=-.37-rand()*.23, base=-.94-rand()*.38;
      f.quad(sun,front(a,0),front(d,0),front(d,-.092,.026),front(a,-.092,.026),0xffac31);
      f.quad(0xd76a21,front(a,-.092,.026),front(d,-.092,.026),
        front(d,y,.011,-.05),front(a,y-.137,.011,.08),0x912c31);
      f.quad(0x853331,front(a,y-.137,.011,.08),front(d,y,.011,-.05),
        front(d,-.794,0,-.107),front(a,-.771,0,.113),0x562039);
      f.quad(0xff4b1b,front(a,-.771,0,.113),front(d,-.794,0,-.107),
        front(d,base+.07,-.171,-.21),front(a,base,-.19,.22),0xffb335);
      f.tri(0x552139,front(a,base,-.19,.22),front(d,base+.07,-.171,-.21),
        [0,-1.153,0],0xd12c21);
      f.tri(0x541b32,front(a,-.1,.038),front(a,-.1,.038,.071),front(a,-.596,.035,.15));
      f.tri(0x692234,front(d,-.1,.038,-.106),front(d,-.1,.038),front(d,-.385,.035,-.245));
      f.tri(0x702738,front(d,-.329,.037,-.23),front(d,-.245,.037,-.141),front(d,-.422,.037,-.466));
      // Branching pressure cracks brighten as the fault opens.
      f.tri(orange,front(a,-.72,.039,.175),front(a,-.71,.039,.26),front(a,-.265,.036,.088));
      f.tri(orange,front(a,-.714,.039,.286),front(a,-.681,.039,.207),front(a,-.493,.039,.496));
    }
    if(i===1 || i===3) {
      // Point along the dash route. Each arrow drops with its own slab.
      for(const x of [-.19,.19]) for(const s of [-1,1]) {
        const y=.29+s*.19;
        f.quad(ink,[x,.29,1.852],[x-.17,y,1.852],[x+.02,y,1.852],[x+.19,.29,1.852]);
        f.quad(ivory,[x+.03,.29,1.862],[x-.095,y-.04*s,1.862],
          [x-.01,y-.04*s,1.862],[x+.115,.29,1.862]);
      }
    }
    if(i===2) {
      // Shape cue for players who cannot distinguish the warm and cool surfaces.
      f.box(ink,0,.089,1.881,.697,.697,.048,PI/4);
      f.box(gold,0,.089,1.923,.567,.567,.048,PI/4);
      f.box(ink,0,.174,1.97,.097,.311,.047);
      f.box(ink,0,-.1,1.97,.104,.085,.047);
    }
    b.mesh(pivot,cap);
    f.mesh(pivot,heat);
    parts.push({pivot,x,spin:(rand()-.5)*6,drift:rand()*1.45-.72,drop:rand()*3});
  }
  let last;
  return (t,run,reduced)=>{
    const age=run.crumbling.get(span);
    if(age===last)return;
    last=age;
    const dt=max(0,(age??0)-BREAK_AFTER);
    // Do not show a pre-emptive landing surface while collision is disabled.
    group.visible=age===undefined || age<min(REBUILD_AFTER,BREAK_AFTER+(reduced?0:.9));
    if(!group.visible)return;
    const pressure=min(1,(age??0)/BREAK_AFTER);
    const shake=reduced?0:pressure*pressure;
    cap.color.setRGB(1+.42*pressure,1-.47*pressure,1-.72*pressure);
    heat.color.setRGB(1+pressure*.88,1-.44*pressure,1-.61*pressure);
    for(const {pivot,x,spin,drift,drop} of parts){
      const jitter=shake*sin(62*t+x*9);
      pivot.position.set(x*(1+.035*shake+.52*dt),-.56+.061*jitter-dt*(1.5+drop+22*dt),drift*dt);
      pivot.rotation.set((spin+drift)*dt,.31*dt*spin,jitter*.048+spin*dt);
    }
  };
}

function up(b,c,y,z,w,h) {
  for(const s of [-1,1]){
    const x=w*.5*s;
    b.quad(c,[0,y,z],[x,y-h*.53,z],[x,y-h,z],[0,y-h*.47,z]);
  }
}
function piston(scene,x,y) {
  const g=anchor(scene,x,y),b=new Facets(),face=new Facets(),marker=new Facets();
  b.box(ink,0,-.285,0,1.86,.78,3.92);
  b.box(copper,0,-.28,0,1.63,.58,4.04);
  b.box(ink,0,-.153,0,1.89,.22,4.091);
  b.box(gold,0,.017,0,1.88,.119,4.09);
  b.box(plum,0,-.337,2.093,1.09,.867,.14);
  for(const s of [-1,1])b.box(orange,.741*s,-.299,2.08,.161,.31,.029);
  up(b,sun,.016,2.179,.87,.372);
  up(b,orange,-.341,2.179,.87,.372);
  b.mesh(g,lit);
  face.ring(copper,0,-.28,0,.732,.425);
  face.ring(gold,0,.078,0,.959,.168,.895);
  face.ring(sun,0,.246,0,.866,.054,.807);
  face.ring(ivory,0,.3,0,.47,.025);
  const disk=face.mesh(g,lit);
  up(marker,ink,.947,0,1.113,.56);
  up(marker,ink,1.362,0,1.113,.56);
  up(marker,gold,.911,.02,.954,.409);
  up(marker,ivory,1.313,.02,.954,.409);
  const chevrons=marker.mesh(g,lit);
  let fired=-1;
  return (t,run)=>{
    const p=run.player;
    if(t && p.vy>15 && abs(p.x-x)<1.47 && abs(p.y-y)<2.52 && t-fired>.42)fired=t;
    const age=t-fired;
    chevrons.position.y=.085*sin(4.35*t)+.118;
    chevrons.visible=!t||age>.41;
    disk.position.y=t && age<.48?max(0,.54*sin(22*age)*exp(-4*age)):0;
  };
}

function vortex(scene,spore) {
  const g=anchor(scene,spore.x,spore.y),jewel=new Facets(),air=new Facets();
  for(let i=0;i<4;i++){
    const p=(k,r,z)=>[sin(PI*.5*k)*r,cos(PI*.5*k)*r*1.15,z];
    jewel.tri(0x07203a,p(i,.761,0),p(i+1,.761,0),[0,0,0]);
    jewel.tri(mint,p(i,.688,.032),p(i+1,.688,.032),[0,0,.032]);
    jewel.tri([0x27f7e5,0x008cbd,0x065096,0x00ddcc][i],p(i,.62,.067),p(i+1,.62,.067),[0,0,.284],0x13b6bc);
  }
  up(jewel,0x053363,.45,.311,.781,.488);
  up(jewel,ivory,.43,.319,.639,.335);
  jewel.mesh(g,lit);
  // Twin corkscrews pick up a thin highlight along their leading edge.
  for(const s of [1,-1]){
    const p=(i,flip)=> {
      const u=i/27,r=.36+.72*u,a=u*tau*1.27;
      return [s*r*sin(a),-1.13+u*1.29+flip*.11*sin(PI*u),s*r*cos(a)];
    };
    for(let i=0;i<27;i++){
      air.quad(i>20?mint:cyan,p(i,0),p(i+1,0),p(i+1,1),p(i,1),teal);
    }
  }
  const coil=air.mesh(g,lit);
  return (t,run)=>{
    g.visible=!run.spentSpores.has(spore);
    g.position.y=spore.y+.063*sin(t*3.3);
    coil.rotation.y=-t*3.83;
  };
}


function beacon(scene,x,y) {
  const g=anchor(scene,x,y,-1.28),pole=new Facets(),cloth=new Facets();
  pole.ring(ink,0,0,0,.406,.62,.294);
  pole.ring(gold,0,.539,0,.324,.117);
  pole.ring(plum,0,.55,0,.102,3.249);
  for(const h of [.7,2.05,3.534])pole.ring(orange,0,h,0,.138,.135);
  pole.box(gold,0,3.88,0,.315,.315,.308,PI/4);
  pole.mesh(g);
  cloth.quad(ivory,[0,.62,0],[1.371,.515,0],[1.371,-.515,0],[0,-.62,0]);
  cloth.tri(ivory,[1.37,.515,0],[1.824,.469,0],[1.37,0,0]);
  cloth.tri(ivory,[1.37,-.515,0],[1.824,-.469,0],[1.37,0,0]);
  const flag=cloth.mesh(g,lit.clone());
  const badge=new Facets(),check=new Facets();
  badge.box(sun,.728,0,.036,.539,.539,.045,PI/4);
  badge.box(copper,.728,0,.068,.315,.315,.035,PI/4);
  badge.box(ivory,.728,0,.09,.155,.155,.021,PI/4);
  const mark=badge.mesh(flag,lit);
  check.box(ivory,.527,-.095,.075,.172,.457,.072,PI/4);
  check.box(ivory,.86,.022,.075,.172,.739,.069,-PI/4);
  const done=check.mesh(flag,lit);
  let touched;
  return (t,run)=>{
    const saved=run.checkpoint>=x;
    touched=saved?touched??t:undefined;
    const age=max(0,t-(touched??t));
    flag.position.y=saved?3.08+.25*sin(14*age)*exp(-4*age):2.38;
    flag.rotation.y=.144*sin(t*4.1+x);
    flag.rotation.z=.05*cos(t*3.76+x);
    flag.material.color.setHex(saved?0x059069:0xb41853);
    mark.visible=!saved;done.visible=saved;
  };
}

function shrine(scene,x,y) {
  const g=anchor(scene,x,y,-1.341),b=new Facets(),trim=new Facets();
  for(const s of [-1,1]){
    const col=2.27*s;
    b.ring(plum,col,0,0,.65,4.76,.376,8);
    b.ring(ink,col,0,0,.778,.643,.722);
    b.ring(copper,col,.498,0,.766,.199);
    b.ring(gold,col,.659,0,.71,.11);
    b.ring(gold,col,3.743,0,.51,.225);
    b.ring(flint,col,3.939,0,.549,.606,.878,8);
    b.ring(orange,col,4.426,0,.878,.178);
    b.box(ink,col,2.34,.552,.321,2.927,.157);
    trim.box(cyan,col,2.35,.633,.075,2.74,.042);
    for(let j=0;j<3;j++){
      const v=2.99+j*.283;
      b.box(copper,col,v,.682,.29,.29,.104,PI/4);
      trim.box(sun,col,v,.76,.147,.147,.061,PI/4);
      // Upswept obsidian fins along the crown.
      const a=s*(2.37+.27*j);
      b.tri(flint,[a,4.91,0],[a+s*.39,4.91,0],[a+s*.614,5.91+.29*j,0],gold);
    }
  }
  b.box(ink,0,4.913,0,6.021,.851,1.34);
  b.box(copper,0,5.375,0,5.59,.264,1.389);
  b.box(gold,0,5.543,0,5.73,.129,1.406);
  for(let i=0;i<18;i++)for(let j=0;j<2;j++)
    trim.box((i+j)%2===0?ivory:ink,(i-8.5)*.296,4.789+j*.294,.691,.297,.298,.049);
  b.box(ink,0,5.804,0,1.265,1.265,1.221,PI/4);
  b.box(gold,0,5.831,.656,.983,.983,.129,PI/4);
  trim.box(teal,0,5.819,.731,.761,.761,.089,PI/4);
  trim.box(cyan,0,5.819,.797,.591,.591,.063,PI/4);
  trim.box(mint,0,5.917,.853,.288,.288,.085,PI/4);
  b.mesh(g).castShadow=true;
  trim.mesh(g,lit);
  const axle=anchor(g,0,4.505,.182);
  const bell=new Facets(),clapper=new Facets();
  bell.ring(copper,0,-.485,0,.228,.5);
  bell.ring(gold,0,-.649,0,.734,.368,.473,16);
  bell.ring(orange,0,-1.468,0,.911,.847,.706,16);
  bell.ring(gold,0,-1.42,0,.919,.097,.918,16);
  bell.ring(gold,0,-1.81,0,1.172,.391,.882,16);
  bell.ring(sun,0,-1.902,0,1.198,.108,1.186,16);
  bell.ring(copper,0,-1.926,0,1.133,.036,1.134,16);
  bell.box(copper,0,-1.012,.844,.49,.49,.12,PI/4);
  bell.box(ink,0,-1.012,.928,.374,.374,.072,PI/4);
  bell.box(cyan,0,-1.012,.979,.242,.242,.05,PI/4);
  bell.box(mint,0,-.965,1.01,.112,.112,.04,PI/4);
  bell.mesh(axle,new T.MeshPhongMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,shininess:28}));
  clapper.ring(copper,0,-2.23,0,.101,.612);
  clapper.ring(gold,0,-2.337,0,.141,.216,.262);
  clapper.ring(gold,0,-2.124,0,.262,.148,.145);
  const tongue=clapper.mesh(axle);
  let struck;
  return (t,run)=>{
    struck=run.player.won?struck??t:undefined;
    const age=max(0,t-(struck??t)),swing=sin(age*8.47)*exp(-1.18*age);
    axle.rotation.z=.055*sin(t*2.08)+.765*swing;
    tongue.rotation.z=-.24*swing;
  };
}

export function createBasalt(scene,stage) {
  let seed=35177;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const top=x=>stage.floorAt(x).top;
  const updates=[];
  for(const span of stage.spans) {
    if(span.mat==='crust')updates.push(brittle(scene,span,rand));
    else mesa(scene,stage,span,rand);
  }
  for(const x of stage.flags)updates.push(beacon(scene,x,top(x)));
  for(const x of stage.springs)updates.push(piston(scene,x,top(x)));
  for(const s of stage.spores)updates.push(vortex(scene,s));
  updates.push(shrine(scene,stage.finish,top(stage.finish)));
  return (t,run,reduced)=>{
    for(const fn of updates)fn(reduced?0:t,run,reduced);
  };
}
