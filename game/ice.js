import * as T from 'three';

const {PI,cos,sin,abs,min,max}=Math;
const tau=2*PI, snow=0xf4faff, red=0xe22647, wine=0x782441, navy=0x17254b;
const spruce=0x156471, brass=0xffa925, honey=0xffdf55, white=0xffffff;
const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
const cube=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,10,7);
const cylinder=new T.CylinderGeometry(1,1,1,8);
const axis=new T.Vector3(0,1,0), point=new T.Vector3(), obj=new T.Object3D();

// Static facets and decorations share a buffer per ledge, so a whole family
// of icicles or the snowman's individual buttons cost no extra draw calls.
class Batch {
  pos=[]; rgb=[]; tint=new T.Color();
  vertex(p,color) {
    this.pos.push(...p);
    this.tint.setHex(color).toArray(this.rgb,this.rgb.length);
  }
  tri(color,a,b,c,fade=color) {
    this.vertex(a,color);this.vertex(b,color);this.vertex(c,fade);
  }
  quad(color,a,b,c,d,fade=color) {
    this.tri(color,a,b,c,fade);this.tri(fade,c,d,a,color);
  }
  stamp(primitive,color,x,y,z,w,h,d,rot=0) {
    obj.position.set(x,y,z);
    obj.scale.set(w,h,d);
    if(typeof rot==='number') obj.rotation.set(0,0,rot);
    else obj.quaternion.setFromUnitVectors(axis,rot);
    obj.updateMatrix();
    const {index,attributes}=primitive;
    this.tint.setHex(color);
    for(let i=0;i<index.count;i++) {
      point.fromBufferAttribute(attributes.position,index.getX(i)).applyMatrix4(obj.matrix);
      point.toArray(this.pos,this.pos.length);
      this.tint.toArray(this.rgb,this.rgb.length);
    }
  }
  box(c,x,y,z,w,h,d,rot){this.stamp(cube,c,x,y,z,w,h,d,rot);}
  post(c,x,y,z,r,h){this.stamp(cylinder,c,x,y,z,r,h,r);}
  ball(c,x,y,z,r,h=r,d=r){this.stamp(sphere,c,x,y,z,r,h,d);}
  rod(c,a,b,r) {
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    this.stamp(cylinder,c,a[0]+v.x/2,a[1]+v.y/2,a[2]+v.z/2,r,v.length(),r,v.normalize());
  }
  build(parent,material=matte) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    if(material.isMeshLambertMaterial) g.computeVertexNormals();
    const m=new T.Mesh(g,material);
    m.receiveShadow=material.isMeshLambertMaterial;
    parent.add(m);
    return m;
  }
}

function anchor(scene,x,y,z=0) {
  const g=new T.Group();
  g.position.set(x,y,z);
  scene.add(g);
  return g;
}

// Walk the edge of a clipped rectangle. Every layer has the same samples,
// but shifts the profile independently beneath the exact collision plane.
function perimeter(width,rand) {
  const path=[];
  for(const side of [1,-1]) {
    const flat=width/2-.22, n=Math.ceil(2*flat/.65);
    for(let i=0;i<=n;i++) path.push([side*(2*i/n-1)*flat,side*1.88]);
    for(let i=0;i<=5;i++) path.push([side*width/2,side*(1-2*i/5)*1.66]);
  }
  return path.map(([x,z])=>({x,z,drop:rand(),grain:rand(),angle:rand()-.5}));
}
function band(b,path,up,down,tint,fade=tint) {
  for(let j=0;j<path.length;j++) {
    const a=path[j],v=path[(j+1)%path.length];
    const color=typeof tint==='function'?tint(a):tint;
    const low=typeof fade==='function'?fade(a):fade;
    b.quad(color,up(a),up(v),down(v),down(a),low);
  }
}
function icicle(b,x,y,z,w,h) {
  const glint=[0xf0ffff,0x90efff,0x60c5ff,0x3487d9,0xb8ffff];
  const p=i=>[x+w*sin(tau*i/5),y,z+w*cos(tau*i/5)];
  for(let i=0;i<5;i++) b.tri(glint[i],p(i),p(i+1),[x+.023,y-h,z],0x68a3ed);
}
function powder(edge,top,width,path,rand) {
  const layer=(s,y,d=0)=>p=>[p.x*(1+s/width),y-p.drop*d,p.z*(1+s/3.8)];
  const rim=layer(-.16,0),lip=layer(.045,-.08,.054);
  const cap=layer(.067,-.237,.20),curl=layer(-.034,-.348,.257);
  const shade=layer(-.23,-.43,.235);
  band(top,path,rim,lip,0xfffdff);
  band(edge,path,lip,cap,0xf5fdff,0xd7ebff);
  band(edge,path,cap,curl,0xd7ebff,0x98c8ff);
  band(edge,path,curl,shade,0x87aff6,0x637dd1);

  // Offset folds of slate, shelf snow and deeper blue glacial moraine.
  const rock=(y,d,k)=>p=>[p.x*(1-(.63+p.grain*k)/width)+p.angle*.2,
                          y-p.drop*d,p.z*(.86-p.grain*.08)];
  const seam=rock(-.66,.32,.25), ledge=rock(-1.39,.58,.74);
  const base=rock(-1.66,.62,.91), lower=rock(-3.37,.72,1.13), foot=layer(-1.66,-18);
  const palette=[0x37528b,0x5b678c,0x5778a8,0x495c97,0x3d579a,0x7088b8];
  const blue=p=>palette[Math.floor(p.grain*palette.length)];
  band(edge,path,shade,seam,0x293966,blue);
  band(edge,path,seam,ledge,blue,p=>p.drop>.61?0x394577:0x2c386b);
  band(edge,path,ledge,base,p=>p.drop>.5?0xb2ddff:0x5069a3,0x465698);
  band(edge,path,base,lower,p=>p.drop>.6?0x242e5c:0x324381,0x263464);
  band(edge,path,lower,foot,0x263464,0x111e40);
  for(let x=-width/2+.87;x<width/2-.48;x+=2.9+rand()*3.1) {
    for(let j=0;j<3;j++) icicle(edge,x+.17*j,-.39,1.784,.082+rand()*.04,.25+rand()*.82);
  }
  return rim;
}

// Diagonal bands drift as the viewing angle changes. They are clipped to the
// ice itself, without rendering the scene a second time for reflections.
function sheen() {
  return new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{time:{value:0}},
    vertexShader:`
      varying vec3 surface, tint;
      void main() {
        tint=color;
        surface=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 surface, tint;
      uniform float time;
      void main() {
        float u=surface.x-.51*surface.z-.6*surface.y+cameraPosition.x*.18+time*.41;
        float a=abs(fract(u*.19)-.5);
        float glint=.28*(1.-smoothstep(.004,.026,a));
        glint+=.17*(1.-smoothstep(.032,.048,abs(a-.074)));
        glint*=smoothstep(-1.1,-.18,surface.y);
        gl_FragColor=vec4(mix(tint,vec3(1.),glint),1.);
        #include <colorspace_fragment>
      }`,
  });
}
function glacier(edge,top,width,path,rand) {
  const rim=p=>[p.x,0,p.z];
  const lip=p=>[p.x,-.081,p.z];
  const mid=p=>[p.x*(1-.25/width)+p.angle*.19,-.52-p.drop*.44,p.z*.946];
  const toe=p=>[p.x*(1-(.66+.6*p.grain)/width),-1.14-p.grain*.55,p.z*.89];
  const foot=p=>[p.x*(1-1.68/width),-1.75-p.grain*.34,p.z*.69];
  band(edge,path,rim,lip,0xf1ffff,0x9bffff);
  for(let i=0;i<path.length;i++){
    const a=path[i], b=path[(i+1)%path.length];
    edge.tri(0x5bf4ff,lip(a),lip(b),mid(a),0x258cec);
    edge.tri(a.drop>.61?0x0f7cdb:0x19bde8,mid(a),mid(b),lip(b),0xbffeff);
    edge.tri(0x1970d5,mid(a),toe(a),mid(b),a.grain>.42?0x408ce1:0x51cfee);
    edge.tri(0x2244af,toe(a),toe(b),mid(b),0x03bbdf);
    edge.tri(0x144797,toe(a),toe(b),foot(a),0x34cded);
    edge.tri(0x429ff2,foot(a),foot(b),toe(b),0x332474);
    edge.tri(0x233585,foot(a),foot(b),[0,-1.84,0]);
  }
  // Rim lines and trapped bubbles just under the polished upper surface.
  for(const side of [-1,1]) {
    top.box(0xd5ffff,0,.005,1.844*side,width-.46,.01,.06);
    top.box(0xe9ffff,side*(width/2-.052),.005,0,.088,.01,3.35);
  }
  for(let i=0;i<width*1.5;i++) {
    const x=(rand()-.5)*(width-.56),z=rand()*3.22-1.61;
    const s=.1+rand()*.57;
    top.tri(0xb3ffff,[x-s*.34,.007,z],[x,.007,z+.045],[x+s,.007,z+.12],0x42bfef);
  }
  for(let x=-width/2+.52;x<width/2-.39;x+=.39+rand()*.46) {
    const r=.1+rand()*.23;
    icicle(edge,x,-1.14,1.42,r,r*4.3+rand()*1.24);
    if(rand()<.74) icicle(edge,x+.24,-1.26,1.55,.123,.64+rand()*.72);
  }
  return rim;
}

// Winter trail furniture is deliberately set back from the running line.
function snowman(b,x) {
  const z=-1.16, coal=0x172440;
  b.ball(0xcbdff9,x,.64,z,.75,.76,.71);
  b.ball(snow,x,1.57,z,.565);
  b.post(red,x,1.156,z,.555,.244);
  b.box(red,x-.269,.905,z+.598,.236,.625,.112,-.22);
  b.box(honey,x-.312,.735,z+.665,.241,.082,.03,-.22);
  b.ball(0x0c677e,x,1.99,z,.56,.49,.56);
  b.post(spruce,x,1.886,z,.595,.2);
  b.post(honey,x,1.92,z,.6,.053);
  b.ball(red,x-.036,2.479,z,.186);
  for(const s of [-1,1]) {
    b.ball(coal,x+.197*s,1.621,z+.517,.055,.074,.05);
    b.ball(0xff989d,x+.332*s,1.497,z+.44,.068,.045,.048);
    b.rod(0x774330,[x+s*.464,.79,z],[x+s*1.15,1.28+s*.13,z],.061);
    b.rod(0x774330,[x+s*.91,1.19+s*.074,z],[x+s*.94,1.398+s*.13,z],.039);
  }
  for(let i=-2;i<=2;i++) b.ball(coal,x+.082*i,1.332+.019*i*i,z+.512,.026);
  for(let i=0;i<3;i++) b.ball(coal,x,.884-.214*i,z+.706,.062);
  for(let i=0;i<8;i++) {
    const p=j=>[x+.083*sin(j*tau/8),1.49+.086*cos(j*tau/8),z+.55];
    b.tri(0xff7316,p(i),p(i+1),[x+.296,1.435,z+.92]);
  }
}
function shard(b,x,z,size) {
  for(const dir of [-1,1,0]) {
    const h=size*(dir?.58:1), w=.27*h, x0=x+dir*size*.27;
    const foot=j=>[x0+w*cos(j*tau/5),-.036,z+w*sin(j*tau/5)];
    const cut=j=>[x0+dir*.18*h+w*.84*cos(j*tau/5),h*.73,z+w*.84*sin(j*tau/5)];
    const hue=[0x34b7f0,0x2876da,0x49defe,0x4c58ce,0x458ad8];
    for(let i=0;i<5;i++) {
      b.quad(hue[i],foot(i),foot(i+1),cut(i+1),cut(i),0x91f4ff);
      b.tri(i%2===0?0xf2ffff:0x8ee6ff,cut(i),cut(i+1),[x0+dir*.27*h,h,z]);
    }
  }
}
function spruceTree(b,x,h) {
  const z=-1.64;
  b.post(0x432548,x,h*.192,z,.074*h,.41*h);
  for(let level=0;level<3;level++) {
    const y=(level*.213+.19)*h, r=(.3-.066*level)*h;
    const rim=(i,offset)=>[x+cos(i*tau/10)*r,y+offset+(i%2)*.043*h,z+sin(i*tau/10)*r];
    for(let i=0;i<10;i++) {
      b.tri(0x175565,rim(i,0),rim(i+1,0),[x,y+.33*h,z]);
      b.tri(i%2===0?0xaccdf2:snow,rim(i,.063*h),rim(i+1,.063*h),[x,y+.414*h,z]);
    }
  }
}
function ledge(scene,stage,span,shine,rand) {
  const {left,right,top,mat}=span;
  const ice=mat==='ice',width=right-left,center=(left+right)*.5;
  const g=anchor(scene,center,top);
  const wall=new Batch(),surface=new Batch(),dressing=new Batch();
  const path=perimeter(width,rand);
  const rim=(ice?glacier:powder)(wall,surface,width,path,rand);
  for(let i=0;i<path.length;i++) {
    surface.tri(ice?0x61ecff:0xe7f5ff,rim(path[i]),rim(path[(i+1)%path.length]),
                [0,0,0],ice?0x1499ea:0xfcfeff);
  }
  const free=x=>abs(x-stage.finish)>3.36 && abs(x)>1.9 &&
    stage.flags.every(a=>abs(x-a)>1.86) && stage.springs.every(a=>abs(x-a)>1.34);
  if(!ice) {
    for(let p=left+.72;p<right-.67;p+=1.31+rand()) {
      if(!free(p)) continue;
      const x=p-center,z=-1.56;
      if(p===left+.72 && left>0 && left<stage.finish && stage.caveAmount(p)<.5) {
        // Short slalom poles at the back mark the return to firm footing.
        dressing.post(navy,x,.57,z,.068,1.14);
        dressing.post(red,x,.87,z,.083,.38);
        dressing.post(snow,x,.904,z,.085,.087);
        dressing.ball(snow,x,1.115,z,.108,.062,.108);
      }
      if(p < -5 || p>stage.finish+5 || (rand()>.82 && abs(p+3.2)>2)) {
        const clear=stage.rings.every(a=>abs(a.x-p)>1.33 || a.y-top>2.52);
        if(clear && stage.caveAmount(p)<.56) spruceTree(dressing,x,1.22+rand()*1.18);
      }
      const r=.17+rand()*.24;
      dressing.ball(0xc9dcfa,x,.01,z,r*1.55,r*.63,r);
      dressing.ball(snow,x+.24,.04,z+.27,r,r*.58,r*.78);
    }
    if(left<0) snowman(dressing,-3.15-center);
    if(right>stage.finish) snowman(dressing,stage.finish+4.28-center);
    // Little wind-carved powder mounds along the outer edge.
    for(let x=-width/2+.56;x<width/2-.55;x+=1.62+rand()*2.1) {
      if(!free(x+center)) continue;
      const r=.22+.25*rand();
      dressing.ball(0xe4f1ff,x,-.043,1.67,r*1.27,.13,r*.63);
    }
  } else {
    for(let x=-width*.5+.83;x<width*.5-.93;x+=2.97+rand()*3.32) {
      shard(wall,x,-1.576,.49+rand()*.48);
    }
  }
  wall.build(g,ice?shine:paint);
  if(dressing.pos.length) dressing.build(g).castShadow=true;
  surface.build(g,ice?shine:matte);
}

function arrow(b,color,x,y,z,width,h) {
  for(const s of [-1,1]) {
    const side=x+width*s*.5;
    b.quad(color,[x,y,z],[side,y-.56*h,z],[side,y-h,z],[x,y-.44*h,z]);
  }
}
function spring(scene,x,y) {
  const group=anchor(scene,x,y),pad=new Batch(),base=new Batch(),marker=new Batch();
  base.box(navy,0,-.19,0,1.88,.58,4.01);
  base.box(wine,0,-.18,0,1.72,.5,4.06);
  base.box(red,0,-.117,0,1.72,.244,4.11);
  base.box(honey,0,.038,0,1.81,.084,4.13);
  base.box(navy,0,-.329,2.128,1.196,.819,.086);
  arrow(base,honey,0,-.009,2.19,.842,.37);
  arrow(base,brass,0,-.334,2.19,.842,.37);
  for(const s of [-1,1]) {
    base.post(0x7b4556,.61*s,-.19,0,.142,.614);
    base.box(honey,.75*s,-.172,2.092,.103,.336,.074);
  }
  pad.box(red,0,.152,0,1.8,.164,3.42);
  pad.box(brass,0,.222,0,1.76,.156,3.18);
  pad.box(honey,0,.29,0,1.45,.07,2.83);
  pad.box(white,0,.326,0,.72,.033,2.19);
  arrow(marker,wine,0,.85,-.2,1.108,.524);
  arrow(marker,wine,0,1.267,-.2,1.108,.524);
  arrow(marker,honey,0,.817,-.17,.943,.386);
  arrow(marker,white,0,1.235,-.17,.943,.386);
  base.build(group,paint);
  const plate=pad.build(group,paint),arrows=marker.build(group,paint);
  let fired=-1;
  return (t,run)=>{
    const p=run.player;
    if(t && p.vy>15 && abs(p.x-x)<1.61 && abs(p.y-y)<2.65 && t-fired>.4) fired=t;
    const dt=t-fired;
    plate.position.y=t && dt<.51?max(0,.46*sin(dt*24)*Math.exp(-dt*5)):0;
    arrows.position.y=.14+.103*sin(4.26*t);
    arrows.visible=!t || dt>.39;
  };
}
function snowflake(b,x,y,z,size,color,stroke) {
  for(let j=0;j<6;j++) {
    const a=j*PI/3;
    const p=(r,d)=>[x+(r*sin(a)+d*cos(a))*size,y+(r*cos(a)-d*sin(a))*size,z];
    b.quad(color,p(0,-stroke),p(0,stroke),p(1,stroke),p(1,-stroke));
    for(const s of [-1,1]) {
      const w=stroke*.88;
      b.quad(color,p(.47-w,0),p(.47+w,0),p(.73+w,s*.31),p(.73-w,s*.31));
    }
  }
}
function lift(scene,spore) {
  const group=anchor(scene,spore.x,spore.y),arms=new Batch(),gem=new Batch();
  snowflake(arms,0,0,0,1.078,0x392470,.098);
  snowflake(arms,0,0,.01,1.05,0x12e7f3,.073);
  snowflake(arms,0,0,.02,1,0xf1ffff,.036);
  for(let i=0;i<6;i++){
    const p=(j,r,z)=>[r*sin(j*PI/3),r*cos(j*PI/3),z];
    gem.tri(0x321c77,p(i,.581,.03),p(i+1,.581,.03),[0,0,.03]);
    gem.tri(i%2===0?0xfa259d:0xb529ab,p(i,.494,.04),p(i+1,.494,.04),[0,0,.18],0xff72c4);
  }
  arrow(gem,white,0,.242,.199,.624,.36);
  const flake=arms.build(group,paint);
  gem.build(group,paint);
  return (t,run)=>{
    group.visible=!run.spentSpores.has(spore);
    flake.rotation.z=t*.67;
    group.scale.setScalar(.964+.036*cos(4*t));
  };
}

function flag(scene,x,y) {
  const group=anchor(scene,x,y,-1.347),pole=new Batch(),banner=new Batch();
  pole.post(navy,0,1.638,0,.096,3.304);
  pole.post(wine,0,.35,0,.216,.7);
  for(let i=0;i<7;i++) pole.post(i%2===0?red:white,0,.59+.289*i,0,.11,.28);
  pole.post(0x71314a,0,3.441,0,.105,.722);
  pole.post(brass,0,3.838,0,.137,.136);
  pole.ball(honey,0,3.923,0,.169);
  pole.ball(snow,0,.027,0,.512,.24,.48);
  pole.build(group);
  for(let i=0;i<10;i++){
    const p=(j,d)=>[j*.172,d*.58*(1-.033*j),0];
    banner.quad(i===0 || i===9?honey:white,p(i,1),p(i+1,1),p(i+1,-1),p(i,-1));
  }
  const fabric=banner.build(group,paint.clone());
  const badge=new Batch();
  snowflake(badge,.797,0,.029,.396,white,.076);
  badge.build(fabric,paint);
  const tick=new Batch();
  tick.quad(white,[.468,.038,.04],[.573,.156,.04],[.825,-.114,.04],[.716,-.248,.04]);
  tick.quad(white,[.716,-.248,.04],[.591,-.122,.04],[1.011,.294,.04],[1.133,.175,.04]);
  const done=tick.build(fabric,paint);
  let raised;
  return (t,run)=>{
    const saved=run.checkpoint>=x;
    raised=saved?raised??t:undefined;
    const elapsed=t-(raised??t);
    fabric.position.y=2.575+(saved?.627:0)+(t?.295*sin(10*elapsed)*Math.exp(-4*elapsed):0);
    fabric.rotation.y=.19*sin(4.4*t+x);
    fabric.rotation.z=.043*cos(3*t+x);
    fabric.material.color.setHex(saved?0x00976d:0xe21f45);
    fabric.children[0].visible=!saved;
    done.visible=saved;
  };
}
function belfry(scene,x,y) {
  const g=anchor(scene,x,y,-1.46),frame=new Batch(),trim=new Batch(),bell=new Batch();
  const cedar=0x7c3541;
  for(const s of [-1,1]) {
    const col=2.18*s;
    frame.box(cedar,col,2.35,0,.461,4.7,.602);
    frame.box(0xcf7a47,col,2.4,.306,.263,4.317,.055);
    frame.box(wine,col,.38,0,.747,.76,.823);
    frame.box(brass,col,.686,0,.785,.121,.864);
    frame.ball(snow,col,.064,.316,.714,.283,.48);
    frame.box(wine,1.691*s,3.976,0,.32,1.58,.45,s*.733);
    frame.box(0xf89353,col,4.411,0,.587,.857,.727);
    frame.box(cedar,col,4.214,0,.654,.161,.794);
    frame.box(wine,1.419*s,5.763,0,3.47,.345,2.269,-s*.462);
    frame.box(snow,1.47*s,6.04,0,3.59,.377,2.412,-s*.462);
    frame.box(0xc0553c,1.412*s,5.786,1.148,3.43,.211,.078,-s*.462);
    for(let j=0;j<6;j++) icicle(trim,s*(j*.313+1.21),5.844-.155*j,1.116,.073,.48+.22*sin(j*14)**2);
    for(const h of [1.05,3.765]) frame.box(red,col,h,.033,.506,.226,.722);
    trim.post(honey,col,2.669,.488,.224,.745);
    trim.box(0xfffbc9,col,2.669,.701,.132,.626,.052);
    for(const side of [-1,1]) frame.post(wine,col+.187*side,2.669,.638,.039,.758);
    frame.post(brass,col,3.052,.488,.261,.124);
    frame.post(brass,col,2.286,.488,.261,.124);
  }
  frame.box(cedar,0,4.81,0,5.471,.574,1.82);
  frame.tri(spruce,[-2.805,5.058,.95],[2.805,5.058,.95],[0,6.437,.95]);
  snowflake(trim,0,5.644,1.15,.455,honey,.081);
  for(let j=0;j<16;j++)for(let k=0;k<2;k++)
    trim.box((j+k)%2?0xfff8df:red,(j-7.5)*.275,4.703+k*.225,.952,.276,.226,.05);
  frame.build(g).castShadow=true;
  trim.build(g,paint);

  // Separate bow and clapper pivots keep their follow-through independent.
  const pivot=anchor(g,0,4.53,.104);
  const tiers=[[0,.151,brass],[-.23,.158,0x9e4417],[-.323,.485,0xffba13],[-.519,.65,0xffcd33],
    [-1.12,.731,0xf7940a],[-1.447,1.036,honey],[-1.613,1.091,0xf7780c],[-1.692,1.094,honey]];
  for(let j=1;j<tiers.length;j++){
    const [height,r,col]=tiers[j], [prev,r0]=tiers[j-1];
    const p=(i,h,w)=>[w*sin(tau*i/16),h,w*cos(tau*i/16)];
    for(let i=0;i<16;i++) bell.quad(col,p(i,prev,r0),p(i+1,prev,r0),p(i+1,height,r),p(i,height,r));
  }
  bell.post(0x8c310f,0,-1.69,0,1.036,.032);
  bell.box(red,0,-.84,.7,.467,.467,.078,PI/4);
  bell.box(honey,0,-.84,.747,.266,.266,.036,PI/4);
  bell.build(pivot,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,shininess:28}));
  const clapper=new Batch();
  clapper.post(wine,0,-1.59,0,.083,.717);
  clapper.ball(brass,0,-1.99,0,.238);
  const tongue=clapper.build(pivot);
  let start;
  return (t,run)=>{
    start=run.player.won?start??t:undefined;
    const elapsed=t-(start??t),ring=sin(elapsed*8.81)*Math.exp(-elapsed*1.29);
    pivot.rotation.z=.039*sin(t*2.48)+.71*ring;
    tongue.rotation.z=-ring*.32;
  };
}
export function createIce(scene,stage) {
  let state=34763;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const shine=sheen();
  for(const span of stage.spans) ledge(scene,stage,span,shine,rand);
  const top=x=>stage.floorAt(x).top;
  const updates=[
    ...stage.flags.map(x=>flag(scene,x,top(x))),
    ...stage.springs.map(x=>spring(scene,x,top(x))),
    ...stage.spores.map(s=>lift(scene,s)),
    belfry(scene,stage.finish,top(stage.finish))
  ];
  return (t,run,reduced)=>{
    const time=reduced?0:t;
    shine.uniforms.time.value=time;
    for(const fn of updates) fn(time,run);
  };
}
