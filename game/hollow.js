import * as T from 'three';

const { sin, cos, PI } = Math;
const TAU=2*PI, waterline=-3.4;
const rgb=(hex,k=1)=>[(hex>>16)*k/255,((hex>>8)&255)*k/255,(hex&255)*k/255];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const shade=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const add=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z];

// Static meshes are batched in short stretches of the forest, including the
// baked light cast by the gills. Colors are interpolated in display space.
class Grove {
  points=[];
  colors=[];
  lights=[];
  tri(a,b,c,u,v=u,w=u) {
    this.points.push(...a,...b,...c);
    this.colors.push(...u,...v,...w);
  }
  quad(a,b,c,d,u,v=u) {
    this.tri(a,b,c,u,u,v);
    this.tri(a,c,d,u,v,v);
  }
  thread(a,b,width,u,v=u) {
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]), dx=sin(angle)*width, dy=-cos(angle)*width;
    this.quad(add(a,dx,dy,0),add(a,-dx,-dy,0),add(b,-dx,-dy,0),add(b,dx,dy,0),u,v);
  }
  // A point, horizontal and vertical sizes, intensity, and animation type.
  light(p,w,h,color,amount,kind=0,span=0) {
    this.lights.push([...p,kind,w,h,amount,span,...rgb(color)]);
  }
  jewel(p,w,h,ink) {
    const top=add(p,0,h,0), base=add(p,0,-h,0), left=add(p,-w,0,0),
      right=add(p,w,0,0), front=add(p,0,0,w);
    this.tri(left,top,front,shade(ink,.8),ink,ink);
    this.tri(front,top,right,ink,ink,shade(ink,.66));
    this.tri(left,front,base,ink,ink,shade(ink,.55));
    this.tri(base,front,right,shade(ink,.55),ink,shade(ink,.76));
  }
  // Along each profile, use matching rings with different offsets to form
  // curved stems and fluted spires without per-object transforms.
  loft(sides,rows) {
    const ring=([x,y,z,r])=>Array.from({length:sides},(_,i)=>[x+r*cos(TAU*i/sides),y,z+r*sin(TAU*i/sides)]);
    let prev=ring(rows[0]);
    for (let j=1; j<rows.length; j++) {
      const next=ring(rows[j]);
      for (let i=0; i<sides; i++) {
        const k=(i+1)%sides, a=TAU*(i+.5)/sides;
        const lit=.77-.18*cos(a)+.09*sin(a);
        this.quad(prev[i],prev[k],next[k],next[i],shade(rows[j-1][4],lit),shade(rows[j][4],lit));
      }
      prev=next;
    }
  }
  finish(scene,body,mirror,glow) {
    if (this.points.length) {
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(this.points,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
      const mesh=new T.Mesh(geometry,body);
      scene.add(mesh);
      if (mirror) {
        const reflected=new T.Mesh(geometry,mirror);
        reflected.scale.y=-1;
        reflected.position.y=2*waterline;
        scene.add(reflected);
      }
    }
    if (!this.lights.length) return;
    const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
    geo.instanceCount=this.lights.length;
    const data=new T.InstancedInterleavedBuffer(new Float32Array(this.lights.flat()),11);
    geo.setAttribute('origin',new T.InterleavedBufferAttribute(data,4,0));
    geo.setAttribute('shape',new T.InterleavedBufferAttribute(data,4,4));
    geo.setAttribute('ink',new T.InterleavedBufferAttribute(data,3,8));
    const box=new T.Box3();
    for (const [x,y,z,,w,h] of this.lights) {
      box.expandByPoint(new T.Vector3(x-w*.5-1,y-h*.5-2,z));
      box.expandByPoint(new T.Vector3(x+w*.5+1,y+h*.5+2,z));
    }
    geo.boundingSphere=box.getBoundingSphere(new T.Sphere());
    scene.add(new T.Mesh(geo,glow));
  }
}

const atmosphere=`
  uniform float time, night, mint, dusk;
  vec3 haze(float y){
    vec3 base=mix(vec3(.13,.62,.73),vec3(.39,.43,.81),smoothstep(1.,14.,y));
    base=mix(base,vec3(.24,.86,.72),mint*.57);
    base=mix(base,vec3(.22,.15,.51)+vec3(.05,.21,.18)*(1.-smoothstep(-3.,13.,y)),night);
    base=mix(base,mix(vec3(.79,.43,.71),vec3(.32,.29,.71),smoothstep(.5,17.,y)),dusk);
    return mix(base,vec3(.075,.082,.24),smoothstep(10.,26.,y));
  }
`;
const output=`
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
`;

function environment(scene,uniforms) {
  const body=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexColors:true,
    vertexShader:atmosphere+`
      varying vec3 ink;
      void main(){
        vec4 point=modelMatrix*vec4(position,1.);
        float depth=-position.z;
        float fog=.079+.85*smoothstep(5.,67.,depth);
        vec3 c=color*(1.-night*.17);
        ink=mix(c,haze(position.y),fog);
        #ifdef MIRROR
          point.y=min(point.y,-3.4);
          point.x+=.08*sin(12.*point.y+.97*point.x+time*2.);
          ink=mix(ink,vec3(.032,.18,.29),.36+smoothstep(-4.,14.,position.y)*.42);
        #endif
        gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader:`
      varying vec3 ink;
      void main(){gl_FragColor=vec4(ink,1.);
        ${output}
      }`,
  });
  const mirror=body.clone();
  mirror.defines={MIRROR:1};
  mirror.uniforms=uniforms;

  const sky=new T.Mesh(new T.SphereGeometry(185,30,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 ray;
      void main(){
        vec3 dir=normalize(ray);
        float y=cameraPosition.y+dir.y*72.;
        vec3 c=haze(y);
        float angle=dir.x+.005*cameraPosition.x;
        float shaft=.5+.5*sin(26.*angle+dir.y*4.+2.*sin(11.*angle));
        c+=vec3(.2,.18,.16)*shaft*shaft*(1.-night*.56);
        c=mix(c,vec3(.036,.095,.21),smoothstep(.18,.49,dir.y));
        gl_FragColor=vec4(c,1.);
        ${output}
      }`,
  }));
  sky.renderOrder=-100;
  sky.frustumCulled=false;
  scene.add(sky);

  // A translucent rippled surface over the mirrored silhouettes, without a
  // second camera or offscreen color copy.
  const pool=new T.Mesh(new T.PlaneGeometry(680,138),new T.ShaderMaterial({
    transparent:true,uniforms,depthWrite:false,
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 world;
      float glint(vec2 p,float t){
        p.x+=.27*sin(42.*floor(p.y));
        float a=fract(dot(fract(floor(p)*vec2(.139,.281)),vec2(17.3,55.2)));
        vec2 q=abs(fract(p)-vec2(.5+.17*sin(a*31.+t),.5));
        return (1.-smoothstep(.54,.95,2.8*q.x+6.5*q.y))*(.5+.5*sin(87.*a+t))*a;
      }
      void main(){
        vec2 p=world.xz;
        float r=glint(p*vec2(.36,1.63),time*1.41);
        r+=.39*glint(p*vec2(.16,.72),-time*.97);
        vec3 ink=mix(vec3(.045,.46,.55),vec3(.068,.17,.39),night);
        float clarity=1.-smoothstep(38.,100.,-world.z);
        gl_FragColor=vec4(mix(ink,vec3(.56,.96,.94),r),(.48+r*.5)*clarity);
        ${output}
      }`,
  }));
  pool.rotation.x=-PI/2;
  pool.position.set(185,waterline,-41);
  pool.renderOrder=-3;
  scene.add(pool);
  const glow=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms,
    vertexShader:atmosphere+`
      attribute vec4 origin,shape;
      attribute vec3 ink;
      varying vec4 glow;
      varying vec2 radial;
      void main(){
        vec3 p=origin.xyz;
        float seed=p.x*5.1+p.z*3.8;
        float pulse=sin(seed+time*1.38);
        float opacity=shape.z*(.94+.06*pulse);
        if(origin.w==3.){
          float fall=fract(seed*.69+time*(.46+.11*sin(seed)));
          p.y-=shape.w*fall;
          opacity*=smoothstep(.02,.19,fall)*(1.-smoothstep(.82,1.,fall));
        }else if(origin.w==1.){
          p.xy+=vec2(.55*sin(time*.51+seed),1.25*sin(time*.34+seed*2.));
          opacity*=.39+.61*pow(.5+.5*pulse,2.);
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        eye.xy+=position.xy*shape.xy;
        if(origin.w==2.) eye.x+=position.y*shape.y*.23;
        radial=2.*position.xy;
        glow=vec4(ink,opacity);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec4 glow;
      varying vec2 radial;
      void main(){
        float d=max(0.,1.-length(radial));
        gl_FragColor=vec4(glow.rgb,glow.a*d*d);
        ${output}
      }`,
  });
  return {sky,body,mirror,glow};
}

// Cap rim, crown, lamellae, highlight. The lamellae form a pleated cone
// underneath the tilted brim. Spots follow the slope of the cap.
const caps=[
  [0x392894,0xb284fa,0x4dede7,0xc0fff8],
  [0x442083,0xe778df,0xa080ff,0xffd9fc],
  [0x22206c,0x568bff,0x4cc4fe,0x90ffff],
  [0x173a74,0x32c8cb,0x48efd4,0xb7fff2],
];
function mushroom(b,x,z,y,r,bend,type,detail=1,base=waterline-.04) {
  const [edge,crown,light,gleam]=caps[type];
  const deep=rgb(0x151344), lit=rgb(light), dark=rgb(edge);
  const h=y-base, n=detail ? 16 : 9;
  const stem=(f,width,ink)=>[x-bend*(1-f*f)+r*.084*sin(f*TAU),base+h*f,z,r*width,ink];
  const neck=mix(deep,lit,.29);
  b.loft(detail?10:6,[
    stem(0,.38,deep),stem(.21,.2,neck),stem(.57,.123,mix(deep,rgb(0x7257b5),.54)),
    stem(.83,.11,neck),stem(1,.24,mix(dark,lit,.79)),
  ]);
  const slant=.107*sin(x*.37);
  const point=(a,t,f)=>[x+r*t*cos(a),y+r*(f+t*(.196*sin(a)+slant*cos(a)+.035*sin(3*a+x))),z+r*t*sin(a)];
  const profile=[[1,0],[.948,.129],[.7,.346],[.38,.477],[0,.56]];
  const bands=[mix(dark,lit,.48),dark,mix(dark,rgb(crown),.53),rgb(crown),rgb(crown,1.19)];
  const step=detail?1:2;
  for (let i=0; i<n; i++) {
    const a=i*TAU/n, c=(i+1)*TAU/n;
    const k=.91-.11*cos(a)+.042*sin(6*a);
    for (let j=step; j<profile.length; j+=step) {
      const u=profile[j-step], v=profile[j];
      b.quad(point(a,...u),point(c,...u),point(c,...v),point(a,...v),shade(bands[j-step],k),shade(bands[j],k));
    }
    if (!detail) {
      b.tri(point(a,1,0),point(c,1,0),point(0,0,-.19),lit,lit,dark);
      continue;
    }
    const half=(a+c)/2;
    for (const angle of [a,c]) {
      b.quad(point(angle,1,0),point(half,.97,-.016),point(half,.15,-.22),point(angle,.15,-.174),
        shade(lit,angle===a?1.13:.64),mix(dark,lit,.25));
    }
    b.tri(point(a,1,0),point(c,1,0),point(half,.97,-.016),lit);
    b.quad(point(a,1,0),point(c,1,0),point(c,.993,.024),point(a,.993,.024),rgb(gleam,.88));
    if (i%2===0 && sin(a)>-.15) {
      const pos=point(a,.864,.226);
      const size=r*(.047+.022*cos(a*7+x));
      // Small, faceted inlays lifted off the surface by the cap normal.
      const spot=t=>add(pos,size*(-sin(a)*cos(t)+cos(a)*sin(t)*.7),-size*sin(t)*.64,size*(cos(a)*cos(t)+sin(a)*sin(t)*.7));
      for (let j=0; j<6; j++) b.tri(pos,spot(j*TAU/6),spot((j+1)*TAU/6),rgb(gleam,.96));
    }
  }
  if (!detail) return;
  b.light([x,y-.025*r,z+r*1.05],2.48*r,r*.91,light,.24);
  for (const a of [.47,1.05,1.99,2.6]) {
    const p=point(a,.91,-.019);
    const tip=add(p,.05,-r*(.19+.135*(1+sin(x*2+a*7))),0);
    b.thread(p,tip,.011*r,rgb(0x58356d),lit);
    b.jewel(tip,r*.025,r*.048,rgb(gleam));
    b.light(tip,.43*r,.51*r,light,.57);
  }
}

function root(b,from,bow,to,width,secondBow) {
  const n=20;
  function centerline(t) {
    const p=mix(from,bow,t), q=mix(bow,secondBow||to,t);
    if (!secondBow) return mix(p,q,t);
    return mix(mix(p,q,t),mix(q,mix(secondBow,to,t),t),t);
  }
  const path=(u,angle,r=1)=>{
    const center=centerline(u), next=centerline(u+.001);
    const a=Math.atan2(next[1]-center[1],next[0]-center[0]);
    const size=r*width*(.68+.19*cos(u*TAU)+.104*sin(u*14));
    return add(center,-size*sin(a)*cos(angle),size*cos(a)*cos(angle),size*sin(angle));
  };
  for (let j=0; j<6; j++) {
    const a=j*PI/6;
    for (let i=0; i<n; i++) {
      const f=i/n,t=(i+1)/n;
      const ink=rgb(j<2?0x352967:0x181540,.86+.19*cos(j*8+i*.6));
      b.quad(path(f,a),path(t,a),path(t,a+PI/6),path(f,a+PI/6),ink,shade(ink,1.14));
    }
  }
  // Forking hyphae grow over the root surface.
  const line=(i,offset=0)=>path(i/n,PI/2+.34*sin(i*.65+from[0])+offset,1.04);
  for (let i=0; i<n; i++) {
    const a=line(i), c=line(i+1);
    b.thread(a,c,.029,rgb(0x4acabb),rgb(0x77fbdf));
    if (i%3===1) {
      const d=line(i+.41,.58), e=line(i+1,.81), f=line(i+.88,.37);
      b.thread(a,d,.018,rgb(0x6cdad6));
      b.thread(d,e,.014,rgb(0x6296de));
      b.thread(d,f,.013,rgb(0x6cdad6));
      b.light(a,.55,.55,0x34f6cd,.68);
    }
  }
  return centerline;
}

function lantern(b,p,scale,ink=0xa7fff3) {
  b.jewel(p,scale*.61,scale,rgb(ink));
  b.light(add(p,0,0,scale),scale*8,scale*8,ink,.51);
}

function gallery(b,x,z,y,r) {
  const foot=rgb(0x191942), wall=rgb(0x623c7a), gold=rgb(0xffcb81);
  b.loft(12,[
    [x,y-1.29*r,z,r*.56,foot],[x,y-.83*r,z,r*1.23,wall],[x,y-.71*r,z,r*1.21,foot],
    [x,y-.68*r,z,r*.92,foot],[x,y+.12*r,z,r*.86,wall],[x,y+.16*r,z,r*1.1,foot],
    [x,y+.19*r,z,r*1.1,rgb(0xb77094)],[x,y+.48*r,z,r*.69,wall],
  ]);
  for (let i=0;i<5;i++) {
    const a=(i+.68)*PI/5.33;
    const pane=(s,h)=>[x+r*.94*cos(a+s),y+r*h,z+r*.94*sin(a+s)];
    b.quad(pane(-.112,-.55),pane(.112,-.55),pane(.112,-.29),pane(-.112,-.29),gold,rgb(0xfff0b0));
    b.tri(pane(-.112,-.29),pane(.112,-.29),pane(0,-.165),rgb(0xfff0b0));
    b.light(pane(0,-.34),1.12*r,1.4*r,0xff996e,.43);
  }
}

function cable(b,start,end,drop,count) {
  const cord=rgb(0x413063);
  const node=t=>add(mix(start,end,t),0,-4*t*(1-t)*drop,0);
  for (let i=0;i<count;i++) {
    const a=node(i/count), c=node((i+1)/count);
    b.thread(a,c,.038,cord);
    if (i%2===1) {
      const tip=add(a,0,-.22,0);
      b.thread(a,tip,.018,cord);
      lantern(b,tip,.149,0xffd284);
    }
  }
}

function village(b,x,z,h) {
  for (const [dx,dy,r,type] of [[-5,-1.9,2.6,1],[0,0,4,0],[5.32,-2.68,2.33,2]]) {
    mushroom(b,x+dx,z,h+dy,r,dx*.22,type);
    gallery(b,x+dx,z,h+dy-r*.26,r*.38);
    const roof=h+dy+r*.51;
    b.loft(7,[[x+dx,roof,z,.34,rgb(0x4e356a)],[x+dx,roof+1.25,z,.06,rgb(0xb29af1)]]);
    lantern(b,[x+dx,roof+1.37,z],.19,0xffdf9a);
  }
  cable(b,[x-5,h-3.14,z+1],[x,h-1.91,z+1.7],1.3,10);
  cable(b,[x,h-1.91,z+1.7],[x+5.32,h-3.71,z+1],1.39,10);
}

function canopy(b,x,height,alternate) {
  const z=-11;
  const crest=(height+2.63-waterline*.25)/.75;
  const arch=root(b,[x-9,waterline-1,z],[x-13,crest,z-2],[x+10,waterline-1,z],2.3,[x+13,crest,z]);
  const hue=x>200?0x7ffde9:alternate?0x94beff:0xdb8bff;
  // A loose, branching mesh spans the arch. The lights hang from its nodes.
  const thread=(i,j)=>{
    const top=arch(.216+.035*i);
    const node=[x-8+i,height-1+.48*sin(.54*i+2)+.016*(i-8)**2,z+.63];
    return mix(top,node,j*.5);
  };
  for (let i=0;i<16;i++) {
    for (let j=0; j<3; j++) {
      const a=thread(i,j),c=thread(i+1,j);
      b.thread(a,c,.018,rgb(j===2?0x6d79b7:0x55c2bd));
      if (j>0 && (i+j)%2===1) b.thread(a,thread(i+(i%3-1),j-1),.018,rgb(0x649fad));
    }
  }
  for (let i=0;i<15;i++) {
    const node=thread(i+1,2);
    const tip=add(node,0,-.88-1.8*(1+sin(i*3.5+x)),0);
    b.thread(node,tip,.024,rgb(0x7785a5),rgb(hue,.74));
    lantern(b,tip,.16+.14*(1+cos(x+2.9*i)),hue);
    if (x>200 && i%2===0) {
      const tether=mix(node,tip,.61);
      for (const offset of [-1,1]) {
        b.thread(thread(i+1+offset,2),tether,.021,rgb(0x4a9bad));
        lantern(b,add(tether,.13*offset,.15,0),.11,hue);
      }
    }
  }
}

function falls(b,x,z,h) {
  mushroom(b,x,z,h,5.3,1,3);
  for (let i=-2; i<=2; i++) {
    const px=x+i*.47, bottom=waterline+.05;
    const a=[px,h+1.02,z+5.54], c=[px,bottom,z+5.63];
    b.thread(add(a,0,.18,-.66),a,.25,rgb(0xb2ffff));
    b.thread(a,c,.247,rgb(i%2===0?0x6cf0ec:0x57bfdf),rgb(0x299baf));
    b.light(add(a,0,0,.09),1.66,1.17,0xaaffff,.38);
    b.light([px,h*.5-1.4,z+7],1.6,h+4,0x7bfef4,.21);
    for (let j=0;j<6;j++) {
      const p=add(a,.19*cos(j*2.1+i),0,.27+j*.17);
      b.light(p,.14,2.1,0xc5fffe,.91,3,h+4.42);
    }
    b.light(add(c,0,.34,.31),2.7,1.53,0x81ffed,.61);
  }
}

export function createHollow(scene) {
  let seed=9671,clock=0,last=0;
  const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const uniforms={time:{value:0},night:{value:0},mint:{value:0},dusk:{value:0}};
  const {sky,body,mirror,glow}=environment(scene,uniforms);
  scene.fog=new T.Fog(0x4895bc,25,80);

  // A distant roof of caps above a second forest fading into the mist.
  for (let start=-88;start<450;start+=58) {
    const b=new Grove();
    for (let x=start;x<start+58;x+=9+random()*7) {
      mushroom(b,x,-57-random()*11,9+random()*19,8+random()*10,random()*12-6,2,0);
      mushroom(b,x+6,-38-random()*10,2+random()*9,4+random()*6,random()*5-2.5,0,0);
      b.light([x,8,-34],9+random()*7,43,0x9ffaff,.21,2);
    }
    b.finish(scene,body,null,glow);
  }

  // Each landmark is anchored in world space so tall caps move more slowly
  // across the screen than nearby vines and the walkable foreground.
  for (const [x,kind] of [
    [-11,'edge'],[14,'welcome'],[34,'arch'],[51,'homes'],[73,'edge'],
    [94,'roots'],[116,'vault'],[138,'roots'],[160,'falls'],[181,'arch'],
    [203,'falls'],[224,'vault'],[247,'roots'],[269,'vault'],[290,'edge'],
    [311,'homes'],[332,'arch'],[355,'homes'],[378,'welcome'],
  ]) {
    const b=new Grove();
    if (kind==='welcome') {
      mushroom(b,x,-13,5.94,5.47,.96,0);
      gallery(b,x-.59,-12.91,4.33,1.73);
      mushroom(b,x-5.58,-11,2.2,2.58,-1.07,1);
      cable(b,[x-5.58,1.48,-10.77],[x-.59,3.08,-11.29],1.19,10);
    } else if (kind==='homes') {
      village(b,x,-16,8.33);
    } else if (kind==='edge') {
      mushroom(b,x,-10,5.1,3.85,-1.17,1);
      mushroom(b,x+4.19,-13,1.82,2.62,.68,2);
      mushroom(b,x-5.39,-17,11,5.7,.9,0);
    } else if (kind==='arch') {
      root(b,[x-9,waterline-1,-22],[x,21,-25],[x+9,waterline-1,-22],2.57);
      mushroom(b,x-6.3,-15,7.4,4.01,-.96,0);
      mushroom(b,x+5.6,-14,4.78,3.62,1.22,2);
      cable(b,[x-6.3,5.94,-14.5],[x+5.6,3.91,-13.5],2.05,20);
    } else if (kind==='falls') {
      falls(b,x,-20,10.71);
      mushroom(b,x-6,-16,5.77,3.84,-1,0);
      mushroom(b,x+5.17,-13,3.39,3.16,1.78,2);
    } else {
      canopy(b,x,kind==='vault'?9.1:11.48,kind==='vault');
      mushroom(b,x+4,-16,5.92,4.11,-1,kind==='vault'?1:2);
      mushroom(b,x-5,-15,3.63,2.7,-1,kind==='vault'?2:0);
    }
    b.finish(scene,body,mirror,glow);
  }

  for (let start=-29; start<409; start+=24) {
    const b=new Grove();
    const z=-8-random()*3;
    for (let i=0;i<3;i++) {
      const x=start+8*i+random()*4;
      const h=.56+random()*3.71;
      mushroom(b,x,-23-random()*6,h,2+random()*2.3,1.4*random()-.7,i,0);
    }
    root(b,[start-2,waterline-1,z],[start+12,waterline+4.9+random()*3,z-.83],[start+26,waterline-1,z],1.1);
    for (let i=0;i<6;i++) {
      const x=start+2+random()*20, y=-1+random()*1.82;
      mushroom(b,x,z-1,y,.5+random()*.91,.4*random(),i%4,0);
    }
    for (let i=0;i<123;i++) {
      const p=[start+random()*24,random()*17-2,-4-random()*21];
      const size=.067+random()*.21, ink=i%3?0xa4fff3:0xffc2f1;
      b.light(p,size,size,ink,1.42,1);
      if (i%3===0) b.light(p,size*4.8,size*4.8,ink,.29,1);
    }
    b.finish(scene,body,mirror,glow);
  }

  return (time,camera,reduced)=>{
    sky.position.copy(camera.position);
    const x=camera.position.x;
    const region=(a,b)=>T.MathUtils.smoothstep(Math.min(x-a,b-x),-3,12);
    uniforms.night.value=Math.max(region(85,144),region(216,287));
    uniforms.mint.value=region(151,210);
    uniforms.dusk.value=T.MathUtils.smoothstep(x,294,342)*.79;
    if (!reduced) clock+=Math.max(0,time-last);
    last=time;
    uniforms.time.value=clock;
  };
}
