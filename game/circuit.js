import * as T from 'three';

const dark=0x101532, ink=0x080c27, blue=0x324584;
const white=0xe8ffff, cyan=0x37f7ff, pink=0xff3ba8, mint=0x97ff55, yellow=0xffcf24;
const districts=['VOLT PLAZA','THE LINK','SKYWAY','RELAY','THE CORE','ORBIT','REDLINE','APEX'];

// Bake the layered hull, painted markings and strip lights by deck. This keeps
// each platform independently culled and avoids a draw per grille or rivet.
function batch() {
  const vertices=[],colors=[],indices=[],tint=new T.Color();
  function quad(color,a,b,c,d,fade=color) {
    const start=vertices.length/3;
    indices.push(start,start+2,start+1,start,start+3,start+2);
    vertices.push(...a,...b,...c,...d);
    tint.setHex(color);
    colors.push(tint.r,tint.g,tint.b,tint.r,tint.g,tint.b);
    if(fade!==color) tint.setHex(fade);
    colors.push(tint.r,tint.g,tint.b,tint.r,tint.g,tint.b);
  }
  function box(color,x,y,z,w,h,d) {
    const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z+d/2,k=z-d/2;
    quad(color,[l,t,f],[r,t,f],[r,b,f],[l,b,f]);
    quad(color,[l,t,k],[r,t,k],[r,t,f],[l,t,f]);
    quad(color,[l,t,k],[l,t,f],[l,b,f],[l,b,k]);
    quad(color,[r,t,f],[r,t,k],[r,b,k],[r,b,f]);
    quad(color,[l,b,f],[r,b,f],[r,b,k],[l,b,k]);
    quad(color,[r,t,k],[l,t,k],[l,b,k],[r,b,k]);
  }
  function panel(color,x,y,z,w,h,base=w,shear=0,fade=color) {
    quad(color,[x-w/2,y,z],[x+w/2,y,z],[x+base/2+shear,y-h,z],[x-base/2+shear,y-h,z],fade);
  }
  function build(parent,material) {
    const geometry=new T.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if(material.isMeshLambertMaterial) geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,material);
    mesh.receiveShadow=material.isMeshLambertMaterial;
    parent.add(mesh);
    return mesh;
  }
  return {quad,box,panel,build};
}

function deck(scene,{left,right,top,mat},materials) {
  const grid=mat==='grid',width=right-left,half=width/2;
  const lit=grid?pink:cyan,edge=grid?0xff99e4:0xabffff;
  const paint=grid?0x633f9b:0x385ca3,trim=grid?0xbe288f:0x117aba;
  const hull=batch(),light=batch(),glow=batch();
  const body=new T.Group();
  body.position.set((right+left)/2,top,0);
  scene.add(body);

  // Flush runway. Keep the contact plane at y=0 and leave the shadow clear.
  hull.box(dark,0,-.26,0,width,.5,4);
  hull.box(grid?0x382967:0x27356c,0,-.072,0,width-.12,.144,3.38);
  for(const z of [-1.84,1.84]) {
    hull.box(paint,0,-.1,z,width,.2,.35);
    light.box(lit,0,-.087,z,width+.016,.105,.4);
    light.box(edge,0,.002,z,width,.008,.09);
    light.box(trim,0,.003,z*.79,width,.009,.038);
  }
  const tiles=Math.round(width/(grid ? .87 : 1.98)),unit=width/tiles;
  for(let i=0;i<tiles;i++){
    const x=-half+(i+.5)*unit;
    hull.box(ink,x-unit/2+.02,.002,0,.034,.004,3.37);
    if(grid) light.box(trim,x-unit/2+.02,.005,0,.025,.004,2.9);
    else for(const z of [-1.22,1.22]) light.box(0x60b3ef,x,.004,z,unit*.53,.008,.066);
  }
  if(grid) for(const z of [-.73,0,.73]) light.box(trim,0,.005,z,width,.006,.025);

  // Bevel the forward skirt and taper each end into a floating engine pod.
  hull.box(ink,0,-.97,0,width-1.5,1.12,3.4);
  hull.panel(paint,0,-.29,2.02,width,1.17,width-1.47);
  hull.panel(dark,0,-.39,2.03,width-.3,.94,width-1.48);
  for(const side of [-1,1]){
    const outer=side*half;
    hull.quad(blue,[outer,-.29,2.02],[outer,-.29,-1.7],
      [outer-side*.735,-1.46,-1.7],[outer-side*.735,-1.46,2.02]);
    light.box(lit,outer,-.105,0,.03,.108,4.06);
    light.box(white,outer-side*.155,.002,0,.11,.009,3.95);
    for(let j=0;j<3;j++){
      const x=outer-side*(.28+j*.23);
      light.panel(j===2?trim:edge,x,-.45,2.05,.118,.69,.118,-side*.43);
    }
  }
  light.panel(lit,0,-.09,2.05,width,.115);
  light.panel(edge,0,-.08,2.055,width,.048);
  glow.panel(trim,0,-.12,2.071,width,.58,width,0,0);

  const count=Math.max(1,Math.round(width/4.05)),bay=(width-2.24)/count;
  for(let i=0;i<count;i++){
    const x=(i+.5)*bay-half+1.12;
    hull.panel(blue,x,-.43,2.04,bay-.05,.8,bay-.44);
    hull.panel(ink,x,-.52,2.05,bay-.3,.56,bay-.62);
    const bar=bay-.95;
    if(grid || i%3===1) {
      const slats=Math.floor(bar/.22);
      for(let j=0;j<slats;j++){
        const color=j<2 ? edge : j<slats*.6 ? lit : trim;
        light.panel(color,x+(j+.5-slats/2)*.21+.076,-.64,2.06,.115,.31,.115,-.15);
      }
    } else {
      light.panel(trim,x,-.72,2.06,bar,.135,bar-.124);
      light.panel(lit,x-bar*.31,-.72,2.067,bar*.37,.135,bar*.37-.03);
    }
    for(const s of [-1,1]) hull.box(0x83a4c6,x+s*(bay/2-.34),-1.14,2.056,.086,.075,.04);
  }
  const pods=Math.max(2,Math.round(width/5));
  for(let i=0;i<pods;i++){
    const x=(i/(pods-1)-.5)*(width-3.64);
    hull.box(dark,x,-1.5,0,1.9,.42,2.95);
    hull.box(blue,x,-1.73,0,1.51,.24,2.56);
    hull.box(ink,x,-1.92,0,1.16,.22,2.15);
    light.box(trim,x,-1.61,0,1.75,.074,3);
    light.box(lit,x,-2.04,0,1.18,.095,2.16);
    light.box(edge,x,-2.1,0,1.08,.06,2.05);
    const dim=grid?0x490d4b:0x032d63;
    glow.panel(trim,x,-2.08,1.1,1.17,.42,1.12,0,dim);
    glow.panel(dim,x,-2.5,1.1,1.12,1.35,.84,0,0);
    glow.panel(lit,x,-2.08,1.12,1,.33,.88,0,0);
    for(const s of [-1,1]) glow.panel(dim,x+s*.39,-2.16,1.12,.105,.78,.042,-.06*s,0);
  }
  hull.build(body,materials.metal);
  light.build(body,materials.light);
  glow.build(body,materials.glow);
}

// Use the same up arrow for the spring plate and the aerial relays.
function up(b,color,y,z,width,height) {
  for(const s of [-1,1]){
    const x=s*width/2;
    b.quad(color,[0,y,z],[x,y-height*.56,z],[x,y-height,z],[0,y-height*.44,z]);
  }
}

function launcher(scene,x,y,materials) {
  const frame=batch(),trim=batch(),piston=batch(),symbol=batch();
  frame.box(ink,0,-.32,0,1.94,.65,4.3);
  frame.box(0xaa4216,0,-.255,0,1.72,.47,4.4);
  trim.box(yellow,0,-.31,0,1.65,.14,4.42);
  piston.box(0xd37c27,0,-.21,0,.97,.46,1.97);
  piston.box(ink,0,.073,0,1.91,.15,3.32);
  piston.box(0xf45613,0,.17,0,1.86,.14,3.31);
  piston.box(0xfbb115,0,.23,0,1.6,.163,2.56);
  piston.box(yellow,0,.285,0,1.32,.085,2.08);
  piston.box(white,0,.306,0,.86,.075,1.68);
  for(const s of [-1,1]) {
    frame.box(blue,.92*s,-.215,0,.15,.58,4.45);
    trim.box(white,.92*s,-.12,0,.094,.16,4.49);
  }
  trim.panel(ink,0,-.103,2.24,1.34,.97,1.06);
  up(trim,yellow,-.19,2.25,.86,.42);
  up(trim,yellow,-.56,2.25,.86,.42);
  up(symbol,yellow,.43,-.28,1.17,.52);
  up(symbol,white,.89,-.28,1.17,.52);
  const base=frame.build(scene,materials.metal);
  base.position.set(x,y,0);
  trim.build(base,materials.light);
  const plate=piston.build(base,materials.light);
  const arrows=symbol.build(base,materials.light);
  let strike=-Infinity;
  return (t,run)=>{
    const p=run.player;
    if(!t)strike=-Infinity;
    else if(p.vy>15 && Math.abs(p.x-x)<1.87 && Math.abs(p.y-y)<2.52 && t-strike>.5) strike=t;
    const age=t-strike;
    plate.position.y=age<.5 ? .59*Math.exp(-7*age)*Math.max(0,Math.sin(28*age)) : 0;
    arrows.position.y=.52+.114*Math.sin(5*t);
    arrows.visible=age>.34;
  };
}

function accelerator(scene,x,y,materials) {
  const group=new T.Group();
  scene.add(group);
  group.position.set(x-1.2,y,0);
  const plate=batch(),rays=batch(),glow=batch();
  plate.box(ink,0,-.31,0,3.91,.65,4.28);
  for(const s of [-1,1]){
    plate.box(mint,0,.024,s*1.96,3.82,.029,.09);
    plate.box(0x36b479,0,-.29,s*2.15,3.85,.58,.05);
    plate.box(0x033a37,0,-.27,s*2.2,3.71,.48,.06);
    plate.box(white,s*1.82,.022,0,.069,.023,3.86);
  }
  for(let i=-1;i<=1;i++){
    const x=i*1.11;
    for(const s of [-1,1]){
      rays.quad(mint,[x-.58,.039,s*1.71],[x-.005,.039,s*1.71],[x+.66,.039,0],[x+.085,.039,0]);
    }
    rays.panel(white,x-.18,-.06,2.24,.5,.21,.5,.38);
    rays.panel(mint,x+.2,-.27,2.24,.5,.21,.5,-.38);
  }
  glow.panel(0x209b50,0,-.51,2.24,3.87,.54,3.66,0,0);
  plate.build(group,materials.light);
  const arrows=rays.build(group,materials.light);
  glow.build(group,materials.glow);
  return t=>{arrows.position.x=.091*Math.sin(t*7);};
}

function lift(scene,spore,materials) {
  const hub=new T.Group(),rim=new T.Group();
  scene.add(hub);
  hub.add(rim);
  hub.position.set(spore.x,spore.y,0);
  const active=batch(),light=batch();
  up(active,white,.465,.1,.83,.451);
  up(active,0xffcb53,.043,.1,.83,.451);
  active.build(hub,materials.light);
  const n=32;
  for(let i=0;i<n;i++){
    const angle=i*2*Math.PI/n, arc=(i+1)*2*Math.PI/n;
    const point=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
    light.quad(pink,point(angle,.66,0),point(arc,.66,0),point(arc,.795,0),point(angle,.795,0));
    light.quad(white,point(angle,.695,.01),point(arc,.695,.01),point(arc,.756,.01),point(angle,.756,.01));
    if(i%8<5) light.quad(cyan,point(angle,.86,0),point(arc,.86,0),point(arc,.92,0),point(angle,.92,0));
    if(i%8===6) light.quad(white,point(angle,1.02,.02),point(angle+.15,.87,.02),
      point(angle,.749,.02),point(angle-.15,.87,.02));
  }
  light.build(rim,materials.light);
  const field=new T.Mesh(new T.CircleGeometry(.68,n),materials.field);
  hub.add(field);
  return (t,run)=>{
    hub.visible=!run.spentSpores.has(spore);
    rim.rotation.z=t*1.55;
    hub.scale.setScalar(1+.052*Math.sin(t*4.7));
  };
}

// The sign itself is a single cached texture drawn at course creation.
function signTexture(name,index) {
  const canvas=document.createElement('canvas');
  canvas.width=768; canvas.height=192;
  const g=canvas.getContext('2d');
  g.beginPath();
  g.moveTo(42,6); g.lineTo(684,6); g.lineTo(759,96); g.lineTo(684,186);
  g.lineTo(10,186); g.lineTo(10,38); g.closePath();
  g.fillStyle='#0b1035'; g.fill();
  g.lineWidth=9; g.strokeStyle='#fafcff'; g.stroke();
  g.fillStyle='#fff';
  g.font='italic 1000 92px Arial, sans-serif';
  g.textAlign='left';
  g.fillText(name,41,143,543);
  g.font='900 32px Arial, sans-serif';
  g.fillText(index?'CHECKPOINT   0'+index:'NEON OVERDRIVE',48,57,316);
  g.fillRect(386,38,197,14);
  for(let x=601;x<695;x+=54) {
    g.beginPath(); g.moveTo(x,40); g.lineTo(x+43,96); g.lineTo(x,152);
    g.lineTo(x+34,152); g.lineTo(x+77,96); g.lineTo(x+34,40); g.fill();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// Reuse the lit sign texture on the rain-slick roof. Break the inverted
// lettering into rippling bands and let the dark background disappear.
function reflection(sign) {
  const mirror=new T.Mesh(sign.geometry,new T.ShaderMaterial({
    uniforms:{poster:{value:sign.material.map},tint:{value:sign.material.color},clock:{value:0}},
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 panel;
      void main(){
        panel=vec2(uv.x,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 panel;
      uniform sampler2D poster;
      uniform vec3 tint;
      uniform float clock;
      void main(){
        float ripple=panel.y*28.+clock*3.1;
        vec2 p=panel+vec2(.019*sin(ripple),.033*cos(panel.x*41.+clock*2.8));
        float ink=texture2D(poster,p).r;
        float alpha=ink*(.32+.18*cos(ripple*1.8))*(1.-smoothstep(.76,1.,panel.y));
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }`
  }));
  mirror.rotation.x=-Math.PI/2;
  mirror.position.set(0,.016,1.63);
  mirror.scale.y=1.95;
  sign.parent.add(mirror);
  return mirror;
}

function checkpoint(scene,x,y,index,materials,sheltered) {
  const station=new T.Group();
  scene.add(station);
  station.position.set(x,y,-1.63);
  const frame=batch(),lamp=batch();
  frame.box(ink,0,1.38,0,.32,2.77,.33);
  for(const s of [-1,1]) {
    frame.box(blue,s*.105,1.36,0,.085,2.68,.37);
    frame.box(blue,s*.29,.18,0,.144,.36,.58);
  }
  frame.box(dark,0,.18,0,.56,.365,.56);
  frame.box(dark,0,2.55,0,.764,.315,.49);
  lamp.box(white,0,1.39,.19,.077,2.51,.019);
  lamp.box(white,0,.21,0,.562,.11,.59);
  lamp.box(white,0,2.58,0,.766,.08,.5);
  frame.build(station,materials.metal);
  const strip=lamp.build(station,materials.light.clone());
  const sign=new T.Mesh(new T.PlaneGeometry(5.5,1.375),new T.MeshBasicMaterial({
    map:signTexture(districts[index],index),alphaTest:.31,
  }));
  station.add(sign);
  const check=batch();
  check.quad(white,[-.51,0,0],[-.4,.12,0],[-.122,-.115,0],[-.11,-.38,0]);
  check.quad(white,[-.11,-.38,0],[-.122,-.115,0],[.38,.4,0],[.5,.278,0]);
  const tick=check.build(station,materials.light);
  tick.position.y=4.7;
  let activated,mirror;
  return (t,run)=>{
    // Keep the starting district readable behind Pip on narrow screens.
    if(!index) {
      const narrow=innerWidth/innerHeight<.83;
      station.position.x=narrow?-1.65:x;
      sign.position.x=narrow?1:0;
      sign.scale.setScalar(narrow?.86:1);
    }
    const saved=index>0 && run.checkpoint>=x;
    const tint=!index?0xff94cc:saved?0x63ffd5:0xffc35b;
    sign.material.color.setHex(tint);
    strip.material.color.setHex(tint);
    if(run.weather && !sheltered){
      mirror??=reflection(sign);
      mirror.visible=true;
      mirror.position.x=sign.position.x;
      mirror.scale.x=sign.scale.x;
      mirror.material.uniforms.clock.value=t;
    }else if(mirror)mirror.visible=false;
    sign.position.y=3.52+Math.sin(t*2.3)*.068;
    tick.visible=saved;
    activated=saved && t ? activated??t : undefined;
    const age=t-(activated??t);
    tick.scale.setScalar(1+.57*Math.sin(age*12)*Math.exp(-5*age));
  };
}

function finish(scene,x,y,materials) {
  const arch=new T.Group(),frame=batch(),neon=batch();
  arch.position.set(x,y,-1.34);
  scene.add(arch);
  for(const s of [-1,1]){
    const col=s*2.68;
    frame.box(dark,col,1.88,0,.62,3.76,.7);
    frame.box(blue,col,.47,0,.9,.94,.92);
    frame.box(dark,col,.15,0,1.1,.3,1.08);
    neon.box(s<0?cyan:pink,col,1.99,.362,.263,3.15,.05);
    neon.box(white,col,1.99,.392,.08,3.15,.033);
    for(let i=0;i<3;i++) neon.box(yellow,col,.38+i*.178,.473,.66,.072,.05);
    frame.panel(dark,1.92*s,5.27,.376,.822,1.61,.64,.76*s);
    neon.panel(s<0?cyan:pink,1.92*s,5.3,.39,.319,1.674,.27,.76*s);
    neon.panel(white,1.92*s,5.3,.4,.085,1.674,.08,.76*s);
    // Three swept wings carry the chequered finish colors.
    for(let j=0;j<3;j++){
      const w=1.84-j*.36;
      neon.panel(j===0?white:j===1?yellow:0xff872c,s*(2.57+w/2),4.29-j*.46,.121,w,.335,w,-.24*s);
    }
  }
  frame.box(blue,0,5.36,0,4.8,1.01,.98);
  neon.box(yellow,0,5.375,.495,4.62,.857,.03);
  for(let i=0;i<16;i++) for(let j=0;j<3;j++){
    neon.panel((i+j)%2?ink:white,(i-7.5)*.267,5.77-j*.267,.52,.267,.267);
  }
  neon.box(cyan,0,.007,0,4.72,.014,.46);
  frame.build(arch,materials.metal);
  neon.build(arch,materials.light);
  const bell=new T.Group();
  arch.add(bell);
  bell.position.set(0,4.9,.18);
  const gold=new T.MeshPhongMaterial({color:0xffb622,emissive:0x823109,flatShading:true,shininess:36});
  const flare=new T.MeshBasicMaterial({color:0xffeb83});
  function tier(y,r1,r2,h,mat) {
    const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,h,16),mat);
    mesh.position.y=y;
    bell.add(mesh);
  }
  tier(-.31,.15,.15,.65,gold);
  tier(-.67,.35,.708,.39,gold);
  tier(-1.156,.708,.822,.6,gold);
  tier(-1.556,.822,1.099,.21,gold);
  tier(-1.676,1.099,1.099,.13,flare);
  tier(-1.345,.824,.834,.092,flare);
  const clapper=new T.Mesh(new T.SphereGeometry(.272,12,7),gold);
  clapper.position.y=-1.86;
  bell.add(clapper);
  let struck;
  return (t,run)=>{
    struck=run.player.won && t ? struck??t : undefined;
    const age=t-(struck??t);
    const swing=.82*Math.exp(-1.09*age)*Math.sin(8.8*age);
    bell.rotation.z=.07*Math.sin(2.6*t)+swing;
    clapper.position.x=-.55*swing;
  };
}

export function createCircuit(scene,stage) {
  const materials={
    metal:new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}),
    light:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
    glow:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,blending:T.AdditiveBlending,
      depthWrite:false,transparent:true,forceSinglePass:true}),
    field:new T.MeshBasicMaterial({color:0x350661,opacity:.79,transparent:true,depthWrite:false}),
  };
  for(const span of stage.spans) deck(scene,span,materials);
  const top=x=>stage.floorAt(x).top;
  const update=[
    ...stage.springs.map(x=>launcher(scene,x,top(x),materials)),
    ...stage.boosts.map(x=>accelerator(scene,x,top(x),materials)),
    ...stage.spores.map(spore=>lift(scene,spore,materials)),
    ...[-3.6,...stage.flags].map((x,i)=>checkpoint(scene,x,top(x),i,materials,stage.caveAmount(x))),
    finish(scene,stage.finish,top(stage.finish),materials),
  ];
  return (t,run,reduced)=>{
    const time=reduced?0:t;
    materials.glow.opacity=.86+.12*Math.sin(5.2*time);
    for(const fn of update) fn(time,run);
  };
}
