import * as T from 'three';
import {spans} from './stage.js';
import {nearby} from './nearby.js';
import {kiteId} from './collection.js';
import {kiteMesh,kiteMaterial} from './flight.js';
import {movementFX} from './movement-fx.js';
import {plantBed,grass} from './foliage.js';

const {sin,cos,PI} = Math;
let seed = 1721;
const random = () => (seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
const choose = list=>list[Math.floor(random()*list.length)];
const box=new T.BoxGeometry(), rock=new T.DodecahedronGeometry(1,0), gem=new T.OctahedronGeometry();
const shapes = new Map();
const material = new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
export class Batch {
  verts=[];
  colors=[];
  add(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
    const p = new T.Vector3(), color=new T.Color(c);
    for(let i=0;i<(geo.index?.count||geo.attributes.position.count);i++){
      p.fromBufferAttribute(geo.attributes.position,geo.index?geo.index.getX(i):i).applyMatrix4(m);
      this.verts.push(p.x,p.y,p.z);
      this.colors.push(color.r,color.g,color.b);
    }
  }
  tri(c,a,b,d) {
    const {r,g,b:blue}=new T.Color(c);
    this.verts.push(...a,...b,...d);
    for(let i=0;i<3;i++) this.colors.push(r,g,blue);
  }
  rod(c,a,b,r,ratio=1,sides=8) {
    const key=ratio+'-'+sides;
    if (!shapes.has(key)) shapes.set(key,new T.CylinderGeometry(ratio,1,1,sides));
    const delta=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a));
    const h=delta.length();
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()),'YXZ');
    this.add(shapes.get(key),c,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,h,r,rot.x,rot.y,rot.z);
  }
  build(scene,mat=material) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.verts,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.computeVertexNormals();
    const obj=new T.Mesh(g,mat);
    obj.castShadow=obj.receiveShadow=true;
    scene?.add(obj);
    return obj;
  }
}

// A folded central vein gives the fan-shaped leaves two facets.
function leaf(b,x,y,z,a,l,h,drop,w,color,tip=color) {
  const point=(u,v,offset=0)=>[x+l*u*cos(a)-v*sin(a), y+h*u-drop*u*u+offset, z+l*u*sin(a)+v*cos(a)];
  const at=(u,v)=>point(u,v*Math.sin(u*PI)**.72*w,-Math.abs(v)*.085*l*Math.sin(u*PI));
  for (let k=0;k<4;k++) {
    const u=k/4,t=(k+1)/4;
    for (const s of [-1,1]) {
      const col=k>1?tip:color;
      if(k>0)b.tri(col,at(u,0),at(u,s),at(t,0));
      if(k<3)b.tri(col,at(t,0),at(u,s),at(t,s));
    }
  }
}

export function palm(b,x,y,z,size,bend) {
  const point=t=>[x+size*bend*(t+t*t)/2,y+size*t*3.73,z+.13*t];
  for(let i=0;i<11;i++){
    b.rod(i%2?0xca7238:0x9f5329,point(i/11),point((i+1)/11),size*(.24-i*.0105),.81);
  }
  const [px,py,pz]=point(1);
  for(let j=0;j<10;j++){
    const high=j>5;
    leaf(b,px,py,pz,j*2.39,size*(high?1.68:2.29),size*(high?3.13:1.58),
      size*(high?2.35:2.69+random()*.5),size*(high?.31:.48),
      high?0x74bc26:0x149741,high?0xbada29:choose([0x65cf25,0x25ae4d]));
  }
  for(let i=0;i<3;i++){
    b.add(rock,0xc96c1d,px+size*.23*cos(2.1*i),py-size*(.27+random()*.17),pz+.16+size*.22*sin(i*2.1),size*.213,size*.26,size*.22);
  }
}

function flower(b,x,y,z,r) {
  const color=choose([0xff5c27,0xff3755,0xfff7cd,0xffb112]);
  b.rod(0x267936,[x,y,z],[x,y+r*2.3,z],r*.14);
  for(let i=0;i<5;i++){
    const a=PI*2*i/5;
    b.add(gem,color,x+cos(a)*r*.71,y+(2.3+sin(a)*.67)*r,z-.27*r*sin(a),r*.82,r*.47,r*.35,-.34,0,a);
  }
  b.add(rock,0xffb407,x,y+r*2.3,z+.25*r,r*.465,r*.465,r*.4);
}
function plant(b,x,y,z,size) {
  for(let i=0;i<7;i++) {
    const k=.5+random()*.58;
    leaf(b,x,y,z,i*2.4,size*(.5+random()*.48),size*k*2.2,size*1.29*k,size*.23,
      0x116f47,choose([0x77be1f,0x228b37,0x2ead45]));
  }
}
function bluff(b,l,r,y,stone,bed) {
  const w=r-l,c=(l+r)/2;
  const dark=stone?0x414365:0xa35136;
  b.add(box,dark,c,(y-5)/2-.2,0,w-.36,y+4.57,3.22);
  // Stepped strata and irregular, split boulders under an unbroken walkable cap.
  for(let i=0; i*1.14<y+4.38; i++) {
    const row=y-i*1.14-1.16;
    let x=l+.09;
    while(x<r-.2) {
      const size=Math.min(1.37+random()*1.57,r-.06-x);
      const color=stone ? choose([0x575580,0x68648c,0x484876,0x4a4d72]) :
        choose([0xbf663a,0xd27640,0xbb5234,0xcd6b3b,0xe18b4e]);
      const a=random(), angle=(random()-.5), tilt=(random()-.5);
      b.add(rock,color,x+size/2,row+(i===0?a*.08-.22:a*.28-.1),.43+tilt*.22,size*.78,1.06+a*.06,
        1.79+angle*.17,tilt*.27,angle*.53,tilt*.46);
      x+=size;
    }
  }
  const top=stone?0x9897b5:0x80cc24;
  const band=stone?0x6c668e:0x48a322;
  b.add(box,band,c,y-.31,0,w,.4,4.08);
  b.add(box,top,c,y-.092,0,w,.184,4.16);
  for(let x=l+.05;x<r;x+=.38+random()*.47){
    const a=Math.min(.23+random()*.36,x-l+.014,r-x+.014);
    b.add(gem,band,x,y-.49,2.02,a,.13+random()*.33,.068);
    if (!stone) {
      b.add(gem,top,x,y-.165,2.08,a*.83,.064+random()*.087,.025);
      b.add(gem,0xd3e739,x+.04,y-.033,2.09,a*.45,.034,.02);
    }
  }
  for(let i=0;i<w*4;i++) {
    const x=l+.22+random()*(w-.44);
    const z=(.48+random()*1.47)*choose([-1,1]);
    b.add(gem,stone?0x74739b:choose([0x65b827,0x9fd929,0xb1dd43]),x,y+.007,z,.08+random()*.2,.006,.09);
    if(stone) {
      if(random()<.33) b.add(rock,0x666790,x,y,z,.17,.07,.18);
    } else if(random()<.5){
      bed.grow(x,()=>{
        for(let j=0;j<3;j++) b.add(gem,choose([0x69ba24,0xa9dd18,0x539c11]),x+j*.053,y+.048,z,.027,.061+.079*random(),.029,0,0,.5-j*.5);
      },1.25);
    }
  }
  if(stone) {
    for(let x=l+1;x<r;x+=5.1) {
      b.rod(0x433456,[x,y,-1.53],[x,y+1.94,-1.53],.078);
      b.add(box,0xffae21,x,y+1.89,-1.53,.36,.53,.36);
      b.add(box,0xfff493,x,y+1.89,-1.346,.26,.37,.03);
      b.add(gem,0x443463,x,y+2.19,-1.53,.4,.24,.4);
    }
  } else {
    for(let i=0;i<w*.69;i++) {
      const x=l+.42+random()*(w-.84);
      if(i%3===0) {
        bed.grow(x,()=>plant(b,x,y,-1.57,.5+random()*.58),.52);
      } else {
        const z=random()<.68?1.74:-1.37;
        for(let j=-1;j<=1;j++){
          const u=x+.33*j;
          bed.grow(u,()=>flower(b,u,y,z+random()*.19,.071+random()*.085));
        }
      }
    }
  }
}
function pier(b,l,r,y) {
  const n=Math.ceil((r-l)/.62);
  for(let i=0;i<n;i++){
    const x=l+(i+.5)*(r-l)/n;
    const wood=choose([0xd0793b,0xe89852,0xe89b55,0xda8a4f]);
    b.add(box,wood,x,y-.137,0,(r-l)/n-.015,.275,3.38+random()*.22);
    for(const z of [-1.39,1.39]) b.add(box,0x80442e,x,y,z,.062,.017,.062);
  }
  for(const z of [-1.19,1.19]) b.add(box,0x7b3d29,(l+r)/2,y-.428,z,r-l,.32,.42);
  const posts=Math.ceil((r-l)/3.55);
  for(let i=0;i<=posts;i++){
    const x=l+.48+i*(r-l-.96)/posts;
    for(const z of [-1.41,1.41]){
      const h=z>0?.07:.91;
      b.rod(0x97502f,[x,-4,z],[x,y+h,z],.172);
      for(let j=0;j<3;j++) {
        const a=y+(z>0?-.53:.53)+j*.086;
        b.rod(0xe9b86b,[x,a,z],[x,a+.083,z],.216);
      }
      if(i<posts) {
        b.rod(0x9a5932,[x,y-2.67,z],[x+1.42,y-.56,z],.148,1,5);
        if(z<0){
          const pt=t=>[x+(r-l-.96)/posts*t,y+.636-1.41*t*(1-t),z];
          for(let j=0;j<6;j++) b.rod(0xf0bf78,pt(j/6),pt((j+1)/6),.047,1,6);
        }
      }
    }
  }
}
function sign(b,x,y) {
  const z=-1.4;
  b.rod(0x83422b,[x,y,z],[x,y+1.82,z],.105);
  b.add(box,0x813423,x,y+1.17,z,1.63,.85,.21,0,0,.06);
  b.add(box,0xe5954b,x,y+1.2,z+.119,1.54,.75,.07,0,0,.06);
  b.add(box,0xfff5bf,x-.13,y+1.18,z+.177,.76,.18,.045,0,0,.08);
  for (const s of [-1,1]) b.add(box,0xfff5bf,x+.29,y+1.2+s*.121,z+.18,.5,.18,.048,0,0,-s*.601);
}

export function createIslands(scene) {
  const beds=[];
  for(const span of spans){
    const {left:l,right:r,top:y,mat}=span;
    const b=new Batch(),bed=plantBed(b.verts,span);
    if (mat==='wood') pier(b,l,r,y);
    else bluff(b,l,r,y,mat==='stone',bed);
    if(mat==='grass')grass(bed,span,b.tri.bind(b));
    for(const [x,size,bend] of [[-6.5,1.58,1.17],[-3.72,1.07,-.68],[13.42,1.11,.93],[20,1.26,-1],
      [45,1.32,-1],[54,1.03,.55],[69,1.03,-.82],[124.4,.93,.91],[126.6,.73,-.69],
      [155.84,.69,.48],[166,1.04,1.25],[178,1.33,-.8],[192.55,1.32,.28]]) {
      if(x>=l && x<=r) {
        palm(b,x,y,-1.57,size,bend);
        plant(b,x,y,-1.53,.97);
      }
    }
    if(l===-14) sign(b,1.65,y);
    if(l===44 || l===161.4) sign(b,r-1.41,y);
    const update=bed.bind(b.build(scene));
    if(update)beds.push(update);
  }
  return (t,run,reduced)=>{for(const update of beds)update(t,run,reduced);};
}

function goldRing(outline) {
  const b=new Batch();
  const rim=new T.TorusGeometry(.297,.079,7,16);
  b.add(rim,0xffac00,0,0,0,1,1,1);
  b.add(new T.TorusGeometry(.3,.029,4,16),0xffef6b,0,0,.064,1,1,1);
  b.add(new T.TorusGeometry(.3,.029,4,16),0xffef6b,0,0,-.064,1,1,1);
  const ring=b.build();
  // A dark silhouette keeps the gold edge visible against bright magma and sunlit sand.
  if (outline) ring.add(new T.Mesh(new T.TorusGeometry(.297,.116,8,16),
    new T.MeshBasicMaterial({color:0x472135,side:T.BackSide})));
  return ring;
}

// Previously collected designs keep their full value on subsequent runs.
function collectedCheck(kite){
  const b=new Batch(),disc=new T.CircleGeometry(1,20);
  b.add(disc,0xffffff,0,0,0,.133,.133,1);
  b.add(disc,0x007f76,0,0,.002,.113,.113,1);
  b.add(box,0xffffff,-.043,-.014,.006,.088,.034,.004,0,0,-.78);
  b.add(box,0xffffff,.026,0,.006,.139,.034,.004,0,0,.82);
  const check=b.build(kite,new T.MeshBasicMaterial({vertexColors:true}));
  check.castShadow=false;
  check.position.set(.24,-.18,.01);
  return check;
}

// A single translucent surface keeps the route visible through each ring.
// The deep blue edge reads on snow and sand, the bright center in caves.
function guideTrail(scene,capacity) {
  const shape=new T.TorusGeometry(.297,.104,24,24);
  const {position}=shape.attributes;
  const colors=[],tint=new T.Color();
  for(let i=0;i<position.count;i++){
    const z=position.getZ(i);
    tint.setHex(z<.055?0x052f92:z<.09?0x007bff:z<.102?0x20bdff:0xaff8ff);
    tint.toArray(colors,colors.length);
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.7,depthWrite:false});
  const trail=new T.InstancedMesh(shape,material,capacity);
  trail.count=0;
  trail.frustumCulled=false;
  scene.add(trail);
  return trail;
}

export function createPickups(scene,items,outline=false) {
  const ring=goldRing(outline);
  const trail=guideTrail(scene,items.length);
  const sparkle=new T.MeshBasicMaterial({color:0xffffdd});
  // Reuse just enough meshes for the visible stretch of a long course.
  const visibleAt=nearby(items,22);
  const pools={ring:[],kite:[]};
  function model(kind){
    const obj=kind==='kite'?kiteMesh(1.8):ring.clone();
    obj.castShadow=false;
    const check=kind==='kite'?collectedCheck(obj):null;
    const shine=new T.Group();
    for(const scale of [[.118,.025,.02],[.028,.171,.02]]) {
      const m=new T.Mesh(gem,sparkle);
      m.scale.set(...scale);
      shine.add(m);
    }
    scene.add(obj,shine);
    return {obj,shine,check};
  }
  return (time,run,reduced)=>{
    trail.count=0;
    const used={ring:0,kite:0};
    for(const item of visibleAt(run.player.x)) {
      const {x,y,kind}=item;
      if(Math.abs(run.player.x-x)>=22)continue;
      const guide=run.guideCoins.has(item);
      if(run.taken.has(item) && !guide)continue;
      const {obj,shine,check}=pools[kind][used[kind]++]??=model(kind);
      obj.visible=shine.visible=!guide;
      const t=kind==='kite' && reduced?0:time*2.62+x*.55;
      obj.position.set(x,y+.086*sin(t),0);
      if (guide) {
        // Keep guides facing the player so the jump arc never turns edge-on.
        obj.rotation.set(0,.24*sin(t),0);
        obj.updateMatrix();
        trail.setMatrixAt(trail.count++,obj.matrix);
        continue;
      }
      if(kind==='kite'){
        const id=kiteId(run.stage,item);
        obj.material=kiteMaterial(id);
        check.visible=run.collectedKites?.has(id)??false;
        obj.rotation.set(-.13,.42*sin(t),.15*sin(t*.75));
        shine.position.set(x+.32,obj.position.y+.39,.28);
      } else {
        obj.rotation.set(0,t,.12);
        shine.position.set(x+.205,obj.position.y+.224,.28);
      }
      shine.scale.setScalar(Math.pow(Math.max(0,sin(t*1.36)),6));
    }
    for(const kind of ['ring','kite']){
      const pool=pools[kind];
      for(let i=used[kind];i<pool.length;i++)pool[i].obj.visible=pool[i].shine.visible=false;
    }
    trail.visible=trail.count>0;
    if (trail.visible) trail.instanceMatrix.needsUpdate=true;
  };
}

// Debris from a direct hit and a ground strike use the same material.
const debris={
  acorn:{colors:[0x89372b,0xff9c26,0xffda70,0x673529],speed:6.8,size:.17,stretch:1.3},
  crumbs:{colors:[0xfff4b2,0xeeb24a,0xffdfa0],speed:6.9,size:.14,stretch:1.1},
  'hay bale':{colors:[0xffbf23,0xffde64,0xc16e21,0xe49732],speed:6.2,size:.12,stretch:2.6},
  petals:{colors:[0xff4087,0xffdf42,0xfffad6],speed:5.4,size:.16,stretch:1.48},
  teapot:{colors:[0xfffff6,0x529cff,0x274ac5,0xffa830],speed:6.6,size:.175,stretch:1.33},
  urchin:{colors:[0xa340ff,0x48118c,0xff4dda],speed:6.3,size:.14,stretch:2.25},
  bubbles:{colors:[0x50cfff,0x45ffff,0xffefff],speed:6.6,size:.13,stretch:1},
  gear:{colors:[0xffca47,0xd16b27,0xfff6c4,0x8e4029],speed:7,size:.13,stretch:1.94},
  'dragon egg':{colors:[0xffe789,0x0fc889,0x026c6e],speed:6.3,size:.18,stretch:1.32},
  pumpkin:{colors:[0xff6c17,0xffb61c,0xffef55,0x79eb41],speed:6.1,size:.175,stretch:1.5},
  mist:{colors:[0x9958ec,0xd0a2ff,0x9cddff],speed:6.8,size:.19,stretch:1.2},
  saucer:{colors:[0x91caff,0xff267c,0xffbf69,0x36fcff],speed:7,size:.135,stretch:2.3},
  stardust:{colors:[0xfd6dff,0x59fcff,0xfffbd8,0xba8dff],speed:7.3,size:.108,stretch:2.7},
  cupcake:{colors:[0x7a3331,0xffd069,0xff255d,0xfff2d4,0xff78b2],speed:6.3,size:.17,stretch:1.3},
  confetti:{colors:[0x02e3ff,0xff3c7e,0xffca2c,0x84fa5f,0xfff4da],speed:6.6,size:.105,stretch:2.4},
  milk:{colors:[0xff659f,0xffadd5,0xfff5e8],speed:8.8,size:.18,stretch:1.17},
  coconut:{colors:[0x542222,0xb3541f,0xffeeb8,0x7bce26],speed:5.5,size:.19,stretch:1.7},
  'spore drop':{colors:[0x0dd889,0xabff27,0xefff91,0x62ff33],speed:7,size:.135,stretch:.74},
  'pulse bomb':{colors:[0x3231ae,0xff32c5,0x30faff,0xffffff],speed:8,size:.1,stretch:3},
  snowball:{colors:[0x5386d6,0xb7efff,0xfcfeff,0xe9f7ff],speed:4.8,size:.2,stretch:1.32},
  scarab:{colors:[0x154485,0xfdb918,0x24f9ec,0x752867],speed:6.7,size:.15,stretch:1.32},
  quicksand:{colors:[0xbf5e28,0xffcc58,0xffe590,0xfff9da],speed:8.4,size:.19,stretch:1.31},
  meteor:{colors:[0x31213f,0xff2847,0xffab29,0xfffced],speed:6,size:.14,stretch:1},
};

export function particles(scene) {
  const movement=movementFX(scene);
  const fx=new T.InstancedMesh(gem,new T.MeshBasicMaterial(),220);
  fx.frustumCulled=false;
  fx.count=0;
  scene.add(fx);
  const sparks=[];
  const single=new T.Object3D(),color=new T.Color();
  function burst(type,x,y,dir) {
    const pieces=debris[type];
    const lava=type==='lava', drift=type==='drift', glitch=type==='glitch', water=lava||drift||type==='splash'||type==='milk'||glitch, star=['ring','kite','flag','return'].includes(type);
    const braking=type==='brake-ice', skating=braking||type==='glide-ice';
    const run=type.startsWith('step')||skating, boost=type==='boost';
    const n=pieces||type==='crumble'?24:skating?(braking?3:1):type==='step-ice'?5:boost?24:water?44:run?2:type==='kite'?30:10;
    const colors=pieces?pieces.colors:lava||type==='crumble'||type==='crack'?[0xff7611,0xffdf63,0xff3c18]:
      type.endsWith('sponge')?[0xffba55,0xffe59d]:type.endsWith('chocolate')?[0x813245,0xee9444]:
      type.endsWith('sand')||type.endsWith('sandstone')?[0xffdfa0,0xd68236,0xffca5a]:
      type.endsWith('crust')?[0xd37c31,0xf9c966]:type.endsWith('basalt')?[0x655272,0x9890ac]:drift||type.endsWith('snow')?[0xfffaff,0xf6fdff,0xadceff]:
      type.endsWith('ice')?[0x73eeff,0xf0fdff,0x9acaff]:glitch?[0xff3292,0x5576ff,0x36fbff]:boost?[0x13ffc4,0xb3fff0,0x00e8ff]:
      type.endsWith('cap') ? [0xff7bce,0xd7fff4,0x55fdea] :
      type.endsWith('moss')?[0x30d6c9,0x92ffcf]:water?[0xe3ffff,0x55ddff,0x33b4ff]:
      star?[0xffdf26,0xfff8ce,0xffb900]:
      type.endsWith('grass')?[0xe7fa6a,0x8ee226]:[0xfffce4,0xf7ffff];
    for(let i=0;i<n;i++){
      const speed=pieces?pieces.speed:skating?(braking?4.4:2.2):water?8:star?4.9:run?1.25:2.93;
      const t=random()*2*PI;
      const life=(skating?.24:water?.84:run?.16:.39)*(random()*.54+.68);
      sparks.push({x,y,z:.52+random()*.55,vx:skating?-dir*speed*random():boost?-dir*random()*6:cos(t)*speed*random(),
        vy:(star?sin(t):random())*speed,
        age:0,life, tint:choose(colors),size:(pieces?pieces.size:run?.055:star?.123:.14)*(.57+random()*.92),
        stretch:pieces?pieces.stretch:skating?(braking?1:3):type==='step-ice'?3:boost?7:glitch?2:1,gravity:star?11:17});
    }
  }
  return {
    burst,motionEvent:movement.motionEvent,
    clear(){sparks.length=0;movement.clear();},
    update(dt,reduced,invisible) {
      movement.update(dt,reduced,invisible);
      let n=0;
      for(let i=sparks.length-1;i>=0;i--){
        const p=sparks[i];
        if((p.age+=dt)>=p.life || n>=220){sparks.splice(i,1);continue;}
        p.vy-=p.gravity*dt;
        p.y+=p.vy*dt; p.x+=p.vx*dt;
        const k=p.size*(1-p.age/p.life);
        single.position.set(p.x,p.y,p.z);
        single.rotation.z=p.stretch===1?p.age*4:0;
        single.scale.set(k*p.stretch,k*1.41,k);
        single.updateMatrix();
        fx.setMatrixAt(n,single.matrix);
        fx.setColorAt(n++,color.setHex(p.tint));
      }
      fx.count=n;
      fx.instanceMatrix.needsUpdate=true;
      if(fx.instanceColor) fx.instanceColor.needsUpdate=true;
    }
  };
}
