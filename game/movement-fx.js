import * as T from 'three';

const {sin,cos,PI}=Math;
// Match the rim and the core of each island's airborne lift.
const liftColors={
  2:[0xc94aff,0x93ffef],3:[0xff39a7,0x6cffff],4:[0x57bfff,0xeaffff],
  5:[0x00efd8,0xb5ffff],6:[0x10e4e4,0xe3ffff],7:[0x258bff,0x6fffff],
  8:[0x1f95ff,0xffcf34],9:[0x0aebd9,0xdbffff],10:[0xff389e,0xffe387],
  11:[0xff59ab,0xffec65],12:[0xff4c35,0xffcf2c],13:[0xd747ff,0x82fffd],
  14:[0xffad15,0xfff6a2],15:[0x36baff,0xb4ffff],16:[0xffc31d,0xfff5c3],
};

// Dust, debris, highlights. Group related materials across the different acts.
const surfaces={
  grass:[0xffedb6,0x53a922,0xc1f638], moss:[0xbdffcd,0x129d76,0x64ffae],
  cap:[0xffc0f8,0xbf51ff,0xfff8cf], wood:[0xffe2ad,0xb26b32,0xf9bb6d],
  sand:[0xffdb7a,0xdb8435,0xffefb2], sandstone:[0xffd78d,0xb65b39,0xe79e44],
  snow:[0xffffff,0xb9edff,0xffffff], ice:[0xa5faff,0x5bb6ff,0xeaffff],
  crust:[0x873335,0xff5520,0xffef54], stone:[0xe6e3f5,0x857591,0xd3cada],
  cake:[0xfff1eb,0xff98ce,0xfff2ca], melon:[0xffcab7,0xe73565,0xffc69f],
  sandwich:[0xffebb4,0xde953c,0xffd481], alloy:[0xa9efff,0x2ec4ff,0xfffeca],
  brass:[0xffc256,0xff9412,0xfffa8d], jade:[0x7fffe4,0x0eb2ac,0x97ffff],
  coral:[0xefb8ff,0xeb57af,0xfff4b5], moon:[0xe0daff,0xa89adb,0xfaf5ff],
};
const aliases={
  turf:'grass',cedar:'wood',timber:'wood',plank:'wood',basalt:'crust',sponge:'cake',
  chocolate:'cake',grid:'alloy',lid:'alloy',copper:'brass',shell:'coral',
};
const sprinkles=[0xff317e,0x59ebff,0xffcf19,0x99ee4f];

// One dynamic mesh for all active bursts. Anchor them in the world, so a
// midair turn doesn't drag a landing puff, lift halo or dash wake along.
export function movementFX(scene){
  // The lift has the highest vertex count, four 20-segment arcs and 16 flecks.
  const bursts=[],limit=6,capacity=limit*(4*20+16)*6;
  const geometry=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',xyz);
  geometry.setAttribute('color',rgba);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  }));
  mesh.name='Movement bursts';
  mesh.frustumCulled=mesh.visible=false;
  scene.add(mesh);
  const ink=new T.Color();
  let index;
  function point(x,y,z,a){
    xyz.setXYZ(index,x,y,z);
    rgba.setXYZW(index++,ink.r,ink.g,ink.b,a);
  }
  function fleck(x,y,angle,w,h,tint,alpha){
    const s=sin(angle),c=cos(angle);
    ink.setHex(tint);
    point(x-c*w,y-s*w,.37,alpha);
    point(x-s*h,y+c*h,.37,alpha);
    point(x+c*w,y+s*w,.37,alpha);
    point(x-c*w,y-s*w,.37,alpha);
    point(x+s*h,y-c*h,.37,alpha);
    point(x+c*w,y+s*w,.37,alpha);
  }
  function puff(x,y,w,h,tint,alpha,edge=.08){
    ink.setHex(tint);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      point(x,y,.24,alpha);
      point(x+w*cos(a),y+h*sin(a),.24,alpha*edge);
      point(x+w*cos(a+PI/4),y+h*sin(a+PI/4),.24,alpha*edge);
    }
  }
  // Taper the ends of each wind stroke. The front and back sweep past
  // opposite sides of Pip's boots on the double jump.
  function arc(x,y,rx,ry,phase,length,width,tint,alpha,depth){
    ink.setHex(tint);
    let px,py,qx,qy,pz;
    for(let i=0;i<=20;i++){
      const u=i/20,a=phase+u*length,c=cos(a),s=sin(a);
      const r=width*sin(PI*u),z=-s*depth;
      const bx=x+c*rx,by=y+s*ry,dx=c*r,dy=s*r;
      if(i){
        point(px,py,pz,alpha);point(qx,qy,pz,alpha);point(bx+dx,by+dy,z,alpha);
        point(bx+dx,by+dy,z,alpha);point(bx-dx,by-dy,z,alpha);point(qx,qy,pz,alpha);
      }
      px=bx+dx;py=by+dy;qx=bx-dx;qy=by-dy;pz=z;
    }
  }
  function contact({x,y,mat,power,drift},u){
    const [dust,chip,tip]=surfaces[mat]??surfaces.stone;
    const powder=mat==='snow'||mat==='sand'||mat==='moon';
    const heat=mat==='crust',ice=mat==='ice',cake=mat==='cake';
    const blades=mat==='grass'||mat==='moss';
    const reach=.4+.73*power,fade=1-u*u;
    // Powder rolls along the platform while the fragments travel in arcs.
    const count=ice?0:powder?8:4;
    for(let i=0;i<count;i++){
      const side=i%2?1:-1,d=(.31+.16*i)*reach;
      const size=(powder?.4:.29)*reach*(.46+sin(u*PI*.8))*(.94+.18*sin(i*2));
      puff(x+side*(.14+d*u*1.35)+drift*u,y+.05+u*(.36+.22*cos(i*1.6)),size,size*.74,dust,fade*.78);
    }
    const pieces=Math.round((mat==='wood'?5:10)*power)+2;
    for(let i=0;i<pieces;i++){
      const side=i%2?1:-1,b=.5+.5*sin(i*3.73+1),height=.5+.5*cos(i*1.44);
      const px=x+side*(.09+reach*u*(.57+1.38*b))+drift*u;
      const py=y+.06+reach*(heat?u*(.51+height):u*(1-u)*(1.22+1.7*height));
      const angle=side*(1.2+u*(blades?3:6)+i);
      const r=(.047+.052*b)*reach*fade;
      if(cake && i%2===0)puff(px,py,r,r*1.3,i%4?tip:chip,fade,.9);
      else if(ice){
        fleck(px,py,angle,r*1.45,r*.63,chip,fade);
        fleck(px,py,angle+PI/2,r*.96,r*.31,tip,fade);
      }else{
        const tint=cake?sprinkles[(i>>1)%4]:i%3?chip:tip;
        fleck(px,py,heat?side*1.24:angle,r*(blades||heat?1.74:1.12),r*(powder?.88:.48),tint,fade);
      }
    }
  }
  function wind({type,x,y,dir,island},u){
    const fade=1-u*u,r=.36+1.17*(1-(1-u)**2);
    if(type==='dash'){
      // Leave the centre clear for the equipped trail.
      arc(x,y,.18+r*.29,r*.61,1.4+u*2,PI*1.86,.082,0xcdffff,fade,.32);
      for(let i=0;i<6;i++){
        const side=i%2?1:-1;
        fleck(x+dir*(.63+i*.12-u*(2+i*.21)),y+side*(.32+.09*i+.28*u),0,
          (.34+.07*i)*fade,.042*fade,i%3?0xffffff:0x88faff,fade);
      }
      return;
    }
    const lift=type==='bloom',tint=lift?liftColors[island]:null;
    const [rim,light]=tint??[0x75eaff,0xffffff];
    const phase=u*dir*3,h=lift?r*.87:r*.24;
    for(const a of [phase,phase+PI]){
      arc(x,y,r,h,a,3.06,.096*fade,rim,fade,.62);
      arc(x,y,r,h,a+.14,2.5,.038*fade,0xffffff,fade,.62);
    }
    for(let i=0;i<(lift?16:8);i++){
      const a=i*PI/(lift?8:4)+phase*.25,d=1.04+u*(.48+.42*sin(i*1.8));
      fleck(x+r*d*cos(a),y+h*d*sin(a),a,.15*fade,.065*fade,i%2?light:rim,fade);
    }
  }
  function motionEvent(type,x,y,strength,run,reduced){
    const land=type.startsWith('land-'),jump=type==='jump';
    if(!land && !jump && type!=='sail' && type!=='dash' && type!=='bloom')return false;
    if(reduced||run.cheats.active('invisible'))return true;
    const p=run.player;
    if(bursts.length===limit)bursts.shift();
    if(land||jump){
      // The landing event fires before player.floor changes. A late jump
      // within ledge grace should kick up dust at the edge, not in midair.
      const floor=p.floor,mat=jump?floor.mat:type.slice(5);
      if(jump){
        x=Math.max(floor.left,Math.min(x,floor.right));
        y=floor.top;
      }
      const power=jump?.32:.35+.65*T.MathUtils.clamp((strength-.6)/.45,0,1);
      const drift=T.MathUtils.clamp(p.vx/10,-1,1)*(jump?-.38:.27);
      bursts.push({x,y,mat:aliases[mat]??mat,power,drift,age:0,life:.24+.21*power});
    }else{
      if(type!=='bloom')y=p.y+(type==='dash'?.74:.09);
      bursts.push({type,x,y,dir:p.facing,island:run.stage.id,age:0,
        life:type==='dash'?.21:type==='sail'?.29:.36});
    }
    return true;
  }
  function clear(){
    bursts.length=0;
    mesh.visible=false;
    geometry.setDrawRange(0,0);
  }
  function update(dt,reduced,invisible){
    if(!bursts.length)return;
    if(reduced||invisible)return clear();
    index=0;
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i],u=(b.age+=dt)/b.life;
      if(u>=1){bursts.splice(i,1);continue;}
      if(b.mat)contact(b,u);
      else wind(b,u);
    }
    geometry.setDrawRange(0,index);
    mesh.visible=index>0;
    if(index)for(const attr of [xyz,rgba]){
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,index*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  return {motionEvent,clear,update};
}
