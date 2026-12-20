import * as T from 'three';
import {Batch} from './scenery.js';
import {Batch as Terrain} from './islands.js';

const {sin,cos,PI}=Math;
const tau=2*PI,abyss=-3.4;
const ink=0x19143d,stone=0x4c467d,silver=0x8c94c1,amber=0xffac37;

// Panel and mullions share the same coordinate system as the sloped wall.
function windowpane(b,x,y,z,w,h,tint) {
  const p=(u,v,d=0)=>[x+u*w,y+v*h,z+d*w];
  b.quad(p(-.62,-.09),p(.62,-.09),p(.62,.78),p(-.62,.78),ink);
  b.tri(p(-.62,.78),p(.62,.78),p(0,1.15),ink);
  b.tri(p(-.5,.78,.032),p(.5,.78,.032),p(0,1,.032),0xfff990);
  for(const s of [-1,1]){
    b.quad(p(s*.06,0,.032),p(s*.5,0,.032),p(s*.5,.47,.032),p(s*.06,.47,.032),tint);
    b.quad(p(s*.06,.54,.032),p(s*.5,.54,.032),p(s*.5,.79,.032),p(s*.06,.79,.032),0xffe074);
  }
}

// The map uses the same crooked towers as the course. A unit-scale
// manor spans six units with a 5.4-unit spire over the clock.
export function manor(b,x,y,z,s) {
  const p=(u,v,d)=>[x+s*u,y+s*v,z+s*d];
  function tower(u,d,w,h,peak,lean,roof){
    const rows=[[0,1,ink],[.21,1,0x3c346b],[.32,.84,stone],[h-.29,.97,ink],
      [h-.2,1.07,silver],[h-.13,1.07,stone],[h,1,ink],[h+.04,1.32,roof],
      [h+.17,1.19,roof],[h+peak*.38,.68,roof,lean*.26],
      [h+peak*.69,.29,roof,lean*.65],[h+peak,.036,0xe98243,lean]];
    b.lathe(...p(u,0,d),8,rows.map(([v,r,c,dx=0])=>[v*s,r*w*s,c,dx*s]),
      {phase:PI/8,stretch:.89});
    const top=h+peak;
    b.lathe(...p(u+lean,top-.05,d),5,[[0,.02*s,amber],[.09*s,.066*s,0xffd357],[.23*s,.002*s]]);
    if(h>2.2){
      b.tri(p(u+lean,top+.2,d),p(u+lean+.43,top+.14,d),p(u+lean,top-.036,d),0xff4b38);
    }
    for(let j=0;j<3;j++){
      const v=.36+j*.79;
      if(v+.49>h-.29 || (u===0 && j===2))break;
      windowpane(b,...p(u,v,d+w*.825),w*.34*s,.48*s,amber);
    }
  }
  // Rear wings, a tall clock turret and the projecting front vestibule.
  for(const side of [-1,1]){
    const front=d=>p(side*d,.03,.27),back=d=>p(side*d,1.55,.27);
    b.quad(front(.03),front(2.57),back(2.57),back(.03),0x342a61);
    b.quad(back(.03),back(2.57),p(side*2.57,1.99,-.09),p(side*.03,2.52,-.09),0x311f59);
    for(let j=0;j<2;j++)windowpane(b,...p(side*(1.06+.56*j),.38,.29),.21*s,.72*s,0xff8337);
    tower(side*1.27,-.5,.59,side<0?2.39:2.96,1.25,.28*side,0x382665);
    tower(side*2.26,.28,.54,side<0?2.77:2.16,1.12,.24*side,0x674284);
  }
  tower(0,.22,.91,3.21,1.97,-.37,0x473472);
  for(let j=-1;j<=1;j+=2)windowpane(b,...p(j*.38,1.49,.982),.205*s,.53*s,0xff9945);
  const circle=(r,a,d)=>p(r*sin(a),2.54+r*cos(a),d);
  for(let i=0;i<16;i++){
    const a=i*tau/16,t=(i+1)*tau/16;
    b.quad(circle(.37,a,1),circle(.37,t,1),circle(.46,t,1),circle(.46,a,1),ink);
    b.tri(p(0,2.54,1),circle(.37,a,1),circle(.37,t,1),0xffe482);
  }
  b.tri(p(-.035,2.52,1.01),p(.035,2.56,1.01),p(-.16,2.76,1.01),ink);
  b.tri(p(0,2.5,1.01),p(0,2.58,1.01),p(.28,2.66,1.01),ink);
  b.quad(p(-.69,0,1.1),p(.69,0,1.1),p(.61,1.05,1.1),p(-.61,1.05,1.1),0x635f99);
  b.tri(p(-.92,1.04,1.11),p(.92,1.04,1.11),p(0,1.66,1.11),ink);
  windowpane(b,...p(0,.03,1.13),.69*s,1.11*s,0xff7621);
}

function night(scene,uniforms,length){
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,
    vertexShader:`
      varying vec2 screen;
      void main(){
        screen=.5*position.xy;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      uniform float aspect,clock,pan,harvest;
      uniform vec2 moon;
      varying vec2 screen;
      float crater(vec2 p,float r){
        float shade=1.-smoothstep(r-.015,r,length(p));
        float rim=1.-smoothstep(r,r+.012,length(p-.029));
        return shade*.22-rim*.12;
      }
      void main(){
        vec2 p=screen*vec2(aspect,1.);
        vec2 q=(p-moon)/.205;
        float d=length(q);
        vec3 edge=mix(vec3(.712,.332,.739),vec3(.96,.25,.29),harvest);
        vec3 sky=mix(edge,vec3(.174,.154,.478),smoothstep(.031,.433,p.y));
        sky=mix(sky,vec3(.034,.046,.217),smoothstep(.247,.52,p.y));
        vec2 field=p+vec2(pan*.00054,0.);
        vec2 cell=field*20.;
        float seed=fract(sin(dot(floor(cell),vec2(27.57,63.52)))*1032.3);
        vec2 v=abs(fract(cell)-vec2(.13+.74*seed,.5+.37*sin(47.*seed)));
        float flicker=.58+.42*sin(seed*71.+clock*2.3);
        float star=1.-smoothstep(.61,1.,min(6.*v.x+33.*v.y,6.*v.y+37.*v.x));
        sky+=step(.64,seed)*(.63*flicker*star+.85*(1.-smoothstep(.013,.047,length(v))));
        sky+=mix(vec3(.63,.36,.224),vec3(.84,.19,.018),harvest)*
          (.88*exp(-d*d*.73)+.3*exp(-abs(d-1.)*5.9)+.087*exp(-abs(d-1.27)*91.));
        if(d<1.01){
          vec3 disk=mix(vec3(1.,.986,.721),vec3(1.,.565,.203),.48-.37*q.y+.39*harvest);
          float rock=crater(q+vec2(.44,-.4),.14)+crater(q+vec2(.16,-.55),.061)
            +crater(q+vec2(.61,-.16),.078)+crater(q-vec2(.56,-.126),.216)
            +crater(q-vec2(.39,-.39),.066)+crater(q+vec2(.38,.56),.114);
          disk-=rock*vec3(.75,1.,.91);
          disk+=smoothstep(.918,.993,d)*vec3(0.,.156,.438);
          sky=mix(disk,sky,smoothstep(.993,1.004,d));
        }
        for(int i=0;i<3;i++){
          float f=float(i),u=p.x+pan*.0014+.6*f+clock*(.013+.005*f);
          float y=p.y-.072-.091*f-.014*sin(7.*u);
          float w=.017+.014*cos(21.*u)+.011*sin(37.*u);
          float line=1.-smoothstep(0.,.012,max(-y,y-w));
          vec3 cloud=mix(vec3(.31,.182,.51),vec3(.99,.615,.58),1.-smoothstep(.87,1.6,d));
          sky=mix(sky,cloud,.73*line*smoothstep(-.32,.36,sin(8.*u)));
        }
        gl_FragColor=vec4(sky,1.);
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=80;
  scene.add(sky);
  const mist=new T.Mesh(new T.PlaneGeometry(length+270,142),new T.ShaderMaterial({
    uniforms,vertexShader:`
      varying vec2 p;
      void main(){
        vec4 pos=modelMatrix*vec4(position,1.);
        p=pos.xz;
        gl_Position=projectionMatrix*viewMatrix*pos;
      }`,
    fragmentShader:`
      uniform float clock,harvest;
      varying vec2 p;
      void main(){
        float t=.49*clock;
        vec2 q=p*.46;
        q.y+=.61*sin(q.x+t)+.38*sin(2.56*q.x-.5*t);
        q.x+=.47*cos(q.y*.842+.66*t);
        float v=.47+.18*sin(1.31*q.y+t)+.21*cos(.69*q.x-.331*t+q.y)+.14*sin(q.x*.64-2.*q.y);
        float edge=smoothstep(.65,.97,v)*.25;
        float deep=smoothstep(4.,23.,-p.y);
        vec3 c=mix(vec3(.176,.135,.397),vec3(.57,.34,.91),.36+.34*v+edge);
        c=mix(c,vec3(.573,.421,.831),deep*.77);
        c+=harvest*vec3(.141,-.058,-.066);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  mist.rotation.x=-PI/2;
  mist.position.set(length/2,abyss,-48);
  scene.add(mist);
}

// Keep the flock in the middle distance, silhouetted against the moon.
function bats(scene){
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  const wing=new Batch();
  for(const side of [-1,1]){
    const p=(x,y)=>[x*side,y,0];
    const tip=p(.89,.21),wrist=p(.46,.38),body=p(0,.09);
    wing.tri(body,wrist,p(.46,-.064),ink);
    wing.tri(body,p(.46,-.064),p(.24,.003),ink);
    wing.tri(p(.46,-.064),wrist,p(.69,.152),ink);
    wing.tri(wrist,tip,p(.69,.152),ink);
    wing.tri(body,p(.24,.003),p(0,-.28),ink);
    wing.tri(body,p(.112,.297),p(.14,-.04),ink);
  }
  const flock=new T.Group();
  const bat=wing.mesh(flock,mat);
  for(let i=1;i<7;i++)flock.add(bat.clone());
  const pos=bat.geometry.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  scene.add(flock);
  return (t,camera,moon)=>{
    const scale=2*Math.tan(camera.fov*PI/360)*83;
    camera.updateMatrixWorld();
    flock.position.set(moon.x*scale,moon.y*scale,-83).applyMatrix4(camera.matrixWorld);
    for(let j=0;j<pos.count;j++){
      const x=Math.abs(pos.getX(j));
      pos.setY(j,wing.points[j*3+1]+x*.58*sin(12*t));
    }
    pos.needsUpdate=true;
    for(const [i,obj] of flock.children.entries()){
      const f=i*1.47+.68*t;
      obj.position.set(scale*(.192*sin(.42*t)+.049*(i-3)),scale*(.067*cos(f)+.046+.011*sin(i)),i);
      obj.rotation.z=.18*cos(f);
      obj.scale.setScalar((.97+.41*cos(i*2.61))*scale/56);
    }
  };
}

// Fade the lower branches into drifting veils of fog. This uses the same
// colours as the valley floor and leaves every playable ledge untouched.
function mistLight(uniforms) {
  return new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms,
    vertexShader:`
      #include <colorspace_pars_fragment>
      varying vec3 p;
      varying vec3 pigment;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        pigment=sRGBTransferOETF(vec4(color,1.)).rgb;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p;
      varying vec3 pigment;
      uniform float harvest,clock;
      void main(){
        float depth=smoothstep(16.,144.,-p.z);
        vec3 air=mix(vec3(.531,.369,.789),vec3(.818,.241,.477),harvest);
        float light=smoothstep(.65,.93,pigment.r);
        vec3 c=mix(pigment,air,depth*(1.-.72*light));
        float t=clock*.56;
        float swirl=.74*sin(p.x*.31+t)+.41*cos(p.x*.51-p.z*.12-t);
        float h=p.y+.38*sin(p.x*.85)+swirl;
        float fog=1.-smoothstep(-3.52,2.66,h);
        vec3 haze=mix(vec3(.533,.372,.812),vec3(.687,.331,.762),harvest);
        float wisp=1.-smoothstep(.24,1.08,abs(h-1.57+.66*sin(p.x*.18+.4*t)));
        gl_FragColor=vec4(mix(c,haze,.95*fog+.19*wisp),1.);
      }`
  });
}

function tree(b,x,y,z,s,lean,autumn) {
  // Draw the branches as folded, tapering strips. The outside edge
  // catches violet moonlight while the inside stays almost black.
  let depth=z;
  const point=(u,h,r)=>[x+s*(lean*u+r),y+s*h,depth];
  function branch(...nodes){
    depth-=.027;
    const section=([u,h,r],i)=>{
      const a=nodes[Math.max(0,i-1)],c=nodes[Math.min(nodes.length-1,i+1)];
      const tilt=Math.atan2((c[0]-a[0])*lean,c[1]-a[1]);
      return [-r,.43*r,r].map(d=>point(u,h-d*sin(tilt),d*cos(tilt)));
    };
    let prev=section(nodes[0],0);
    for(let i=1;i<nodes.length;i++){
      const next=section(nodes[i],i);
      b.quad(prev[0],prev[1],next[1],next[0],0x221535);
      b.quad(prev[1],prev[2],next[2],next[1],0x54316c);
      prev=next;
    }
  }
  branch([0,0,1.4],[-.49,2,.86],[.21,4,.54],[-.47,5.96,.37],
    [.54,7.76,.29],[.36,9.16,.17],[1.55,10.13,0]);
  branch([.19,3.8,.59],[-2.44,5.14,.39],[-3.48,7.72,.26],[-5.43,8.08,0]);
  branch([-2.9,6.53,.23],[-2.46,8.52,.16],[-3.34,9.53,0]);
  branch([-.39,5.78,.37],[2.6,6.62,.34],[3.16,8.47,.2],[4.69,9.6,0]);
  branch([2.61,6.49,.24],[4.75,6.79,.11],[5.46,7.66,0]);
  branch([.42,7.67,.24],[-.96,8.95,.15],[-1.04,10.16,.09],[-2.72,10.67,0]);
  if(autumn) {
    for(let j=-2;j<=2;j++){
      const r=s*(1.99+.43*sin(j*7.13+x));
      const [u,v]=point(j*1.98,8.37-.68*Math.abs(j),0);
      b.lathe(u,v,z,7,[[0,.65*r,0x8b2552],[.66*r,r,j%2?0xb82f49:0xeb4c38],
        [1.24*r,.88*r,0xff8129],[1.48*r,.31*r,0xffb546]],{phase:j});
    }
  }else{
    for(const side of [-1,1]){
      const a=.18*side;
      b.tri([x+(a-.115)*s,y+(2.78+.11*side)*s,z+.022],
        [x+(a+.115)*s,y+(2.78-.11*side)*s,z+.022],[x+a*s,y+2.61*s,z+.022],0xff8235);
    }
  }
}

function knoll(b,x,z,h,w,c){
  b.lathe(x,-20,z,11,[[0,w*1.26,ink],[10,w*1.13,c],[17+h,w*.86,c],
    [20+h,w*.55,c]],{stretch:.58,phase:x});
}

function tombstones(b,x,y,z){
  for(let i=-3;i<=3;i++){
    const u=x+2.91*i,h=1.72+.68*sin(i*3.57+x),w=h*.43;
    const p=(a,v,d=0)=>[u+a*w+.23*v*sin(u),y+v*h,z+d];
    b.quad(p(-1,0),p(1,0),p(1,.89),p(-1,.89),0x3b395e);
    b.quad(p(-1,.89),p(1,.89),p(.57,1.16),p(-.57,1.16),0x514672);
    b.quad(p(-.13,.14,.02),p(.13,.14,.02),p(.13,.91,.02),p(-.13,.91,.02),ink);
    b.quad(p(-.61,.56,.02),p(.61,.56,.02),p(.61,.69,.02),p(-.61,.69,.02),ink);
  }
}

function gatehouse(b,x,z,h){
  // The pointed arch frames the graveyard beyond the old drawbridge.
  for(const s of [-1,1]){
    const u=x+s*9.7,y=abyss+h;
    b.lathe(u,abyss,z,8,[[0,3.74,ink],[.75*h,3.14,stone],[h,3.52,ink],[h+.26,4.31,silver],
      [h+.49,4.37,0x49306f],[h+2.45,2.13,0x412965,.74*s],[h+5.96,.01,amber,1.44*s]],{phase:PI/8});
    for(let v=y-3.48;v>abyss;v-=3.46)windowpane(b,u,v,z+3.31,1.01,2,0xff7d18);
    const p=(d,v)=>[x+s*d,y+v,z+1.12];
    b.quad(p(0,0),p(4.2,-3.17),p(4.2,1.41),p(0,1.41),0x3d326c);
    b.quad(p(4.2,-3.17),p(7.12,-8.91),p(7.12,1.41),p(4.2,1.41),0x382b56);
    b.quad(p(0,1.41),p(7.16,1.41),p(7.16,1.97),p(0,1.97),0x8b6caa);
    for(let i=0;i<3;i++){
      const a=i*2.72;
      b.quad(p(a,1.97),p(a+1.3,1.97),p(a+1.3,3.11),p(a,3.11),0x494076);
      b.lathe(x+s*(a+.65),y+3.09,z+.97,5,[[0,.11,ink],[1.76,.061,ink]]);
      b.tri(p(a+.65,4.81),p(a+.65,3.96),p(a+2.37,4.31),0xdf3456);
    }
  }
}

function valley(scene,material,stage){
  const hills=new T.Group();
  scene.add(hills);
  // Group distant trees and turrets into short, independently culled
  // stretches. The old gatehouses run behind the closer haunted wood.
  for(let j=-2;j<=Math.ceil(stage.finish/94)+1;j++){
    const b=new Batch(),x=j*94+14;
    const z=-53-6.3*sin(j*4),h=1.97*sin(4*j),s=2.62+.53*Math.abs(sin(6.87*j));
    for(let i=0;i<4;i++){
      const u=x+23.5*i;
      knoll(b,u,-104,-.52+2.63*sin(u*.091),28,0x311759);
      for(let k=0;k<6;k++){
        const v=u+3.92*k,w=2.53+.81*sin(v);
        b.lathe(v,-3.8+2.84*sin(v*.094),-105,5,[[-8,w,ink],[2,w,0x27234e],
          [6+2.46*sin(v),.023,0x38215e,.64*cos(v)]]);
      }
    }
    knoll(b,x,z,h,27,0x31225d);
    manor(b,x,h,z,s);
    // A twisting orange footpath leads up to the entrance.
    const road=(u,d)=>[x+(1+1.3*u)*d+1.87*sin(6.23*u),h+.08-6.25*Math.max(0,u-.52),z+1.16*s+u*11.3];
    for(let i=0;i<12;i++){
      const u=i/12,v=(i+1)/12;
      b.quad(road(u,-1),road(u,1),road(v,1),road(v,-1),0xae5482);
    }
    for(const side of [-1,1]){
      tree(b,x+side*10.3,h-.22,z+3,.86,side,false);
      tree(b,x+side*12.8,h-.22,z,1.34,-side,j%3===1);
    }
    const mid=x+48,peak=.9+1.93*cos(4.93*j);
    knoll(b,mid,-44,peak,31,0x3f2358);
    tombstones(b,mid,peak,-41);
    for(let k=-1;k<=1;k++)tree(b,mid+k*10,peak,-49,1.4+.16*k,k===1?-1:1,j%2===0);
    b.mesh(hills,material);
  }

  for(let i=-1;i<stage.finish/47+1;i++){
    const b=new Batch(),x=47*i+28+4*sin(7.2*i);
    if(i%4===3)gatehouse(b,x-11,-28,10.7+1.4*cos(i));
    const autumn=i%3!==1;
    knoll(b,x,-22,-1.86,18,0x301b4b);
    tree(b,x,-1.95,-18,1.24+.19*cos(i),i%2?-1:1,autumn);
    tree(b,x+6,-2.01,-22,.94,-1,!autumn);
    tombstones(b,x,-2.13,-17.4);
    if(i%4===2){
      knoll(b,x-14,-26,-2.96,12,0x3c2d59);
      for(let j=0;j<8;j++){
        const r=1.18+.56*cos(j);
        b.lathe(x-19.3+j*1.7,-3.2,-22,6,[[0,r,0x813251],[r*.8,r,r>1?0xe06534:0xb83949],[1.23*r,.54*r,0xff9241]]);
      }
    }
    b.mesh(scene,material);
  }
  return camera=>{hills.position.y=.46*(camera.position.y-4.6);};
}

function lantern(b,lights,x,y,h) {
  const z=-1.51;
  b.lathe(x,y,z,6,[[0,.24,ink],[.2,.206,stone],[.31,.107,ink],[h-.92,.064,amber],
    [h-.83,.21,ink],[h-.68,.32,0xff9827],[h-.29,.41,0xffed74],[h-.19,.44,ink],
    [h+.12,.086,amber],[h+.27,0]]);
  for(let j=0;j<6;j++){
    const a=j*tau/6;
    b.lathe(x+.31*cos(a),y+h-.67,z+.31*sin(a),4,[[0,.038,ink],[.49,.037,ink,.1*cos(a),.1*sin(a)]]);
  }
  lights.push([x,y+h-.46,z+.45,1.67]);
}

function pumpkin(b,lights,x,y,r) {
  const z=-1.25;
  const shape=Array.from({length:16},(_,i)=>i%2?.826:1);
  b.lathe(x,y,z,16,[[0,.52*r,0xb23115],[.28*r,.86*r,0xef580a],[.83*r,r,0xff7823],
    [1.31*r,.79*r,0xff9721],[1.43*r,.3*r,0x6d7932]],{shape});
  b.lathe(x,y+1.38*r,z,5,[[0,.15*r,0x654827],[.36*r,.109*r,0x838634,.17*r]]);
  const p=(u,v)=>[x+u*r,y+v*r,z+r*(1.02-.36*Math.abs(u))];
  for(const side of [-1,1]){
    b.tri(p(.15*side,.85),p(.52*side,.84),p(.28*side,1.16),0xfffa93);
    b.quad(p(0,.34),p(side*.342,.43),p(side*.342,.58),p(0,.53),0xffea46);
    b.tri(p(.342*side,.43),p(.342*side,.58),p(.62*side,.68),0xffff75);
  }
  lights.push([x,y+r*.76,z+r*1.06,r*1.34]);
}

function fence(b,l,r,y){
  const z=-1.8,count=Math.ceil((r-l)/.53);
  for(let j=0;j<count;j++){
    const u=l+(j+.5)*(r-l)/count,h=j%4?.96:1.27,w=j%4?.047:.085;
    b.quad([u-w,y,z],[u+w,y,z],[u+w,y+h,z],[u-w,y+h,z],ink);
    b.quad([u,y+h+.21,z],[u+.11,y+h,z],[u,y+h-.16,z],[u-.11,y+h,z],ink);
  }
  for(const v of [.29,.74]){
    b.quad([l,y+v,z],[r,y+v,z],[r,y+v+.073,z],[l,y+v+.073,z],ink);
  }
}

const box=new T.BoxGeometry();
function bridge(deck,b,l,r,y) {
  const w=r-l,n=Math.ceil(w/.69);
  for(let i=0;i<n;i++){
    const u=l+(i+.5)*w/n;
    deck.add(box,[0xcb763f,0xe89957,0xcd6939,0xe18340][i%4],u,y-.136,0,w/n-.018,.272,3.52+.167*cos(u*7));
    for(const side of [-1,1]){
      deck.add(box,ink,u,y+.009,side*1.43,.072,.021,.072);
    }
  }
  for(const side of [-1,1]){
    deck.add(box,0x53223b,(l+r)/2,y-.42,side*1.19,w,.31,.37);
    for(const u of [l+.48,r-.48]){
      b.lathe(u,abyss,side*1.46,7,[[0,.238,0x592942],[y-abyss-.71,.19,amber],
        [y-abyss-.53,.22,ink],[y-abyss-.29,.189,0x7c433e],[y-abyss+(side<0?.78:.017),.179,0xc88352]]);
    }
    deck.add(box,0x834343,l+1.27,y-1.36,side*1.12,.24,2.31,.27,0,0,-.82);
    deck.add(box,0x834343,r-1.27,y-1.36,side*1.12,.24,2.31,.27,0,0,.82);
  }
  // A sagging line along the rear posts leaves the running lane open.
  const point=u=>[l+.48+u*(w-.96),y+.63-1.37*u*(1-u),-1.46];
  for(let j=0;j<10;j++){
    const a=point(j/10),c=point((j+1)/10);
    b.quad(a,c,[c[0],c[1]+.072,c[2]],[a[0],a[1]+.072,a[2]],0xf1b26c);
  }
}

function rooftop(deck,b,lights,l,r,y) {
  const w=r-l,x=(l+r)/2;
  deck.add(box,0x393456,x,(y+abyss)/2-.21,0,w-.19,y-abyss,3.29);
  deck.add(box,0x665990,x,y-.375,0,w,.31,3.78);
  const n=Math.ceil(w/1.67);
  for(let i=0;i<n;i++){
    const u=l+w*(i+.5)/n;
    deck.add(box,i%3?0x8497bf:0x9aa9cd,u,y-.114,0,w/n-.012,.228,3.84);
    deck.add(box,0xb5ceef,u,y-.036,1.92,w/n-.03,.072,.052);
  }
  // Diamond shingles clipped to the gable, with Gothic windows below.
  for(let row=0;row<3;row++){
    const count=Math.ceil(w/1.02),a=y-.486-.39*row,z=1.69+.11*row;
    for(let i=0;i<count;i++){
      const u=l+i*w/count,v=u+w/count;
      const c=[0x6359ad,0x494381,0x56519a,0x766ac4][(i+row*3)%4];
      b.quad([u,a,z],[v,a,z],[v,a-.39,z+.11],[u,a-.39,z+.11],c);
      b.tri([u,a-.39,z+.116],[v,a-.39,z+.116],[(u+v)/2,a-.514,z+.19],c);
    }
  }
  const spans=Math.ceil(w/3.22);
  for(let j=0;j<spans;j++){
    const u=l+w*(j+.5)/spans;
    windowpane(b,u,y-3.69,1.69,.85,1.43,j%2?0xff8838:0xffbd34);
    lights.push([u,y-2.9,1.82,1.57]);
    if(j)deck.add(box,0x564875,u-w/(2*spans),(y+abyss-1.7)/2,1.69,.43,y-abyss-1.69,.24);
  }
}

function platform(scene,material,lights,stage,{left:l,right:r,top:y,mat},index) {
  const deck=new Terrain(),b=new Batch();
  if(mat==='timber'){
    bridge(deck,b,l,r,y);
  }else{
    rooftop(deck,b,lights,l,r,y);
    const flag=stage.flags.find(x=>x>l && x<r);
    const gate=flag??(r>stage.finish?stage.finish:null);
    if(gate!==null || !index){
      fence(b,l+.53,r-.53,y);
      const offset=flag?3.48:4.52;
      for(const s of !index?[-1]:[-1,1]){
        const u=(gate??0)+s*offset;
        lantern(b,lights,u,y,gate===stage.finish?4.21:3.26);
        pumpkin(b,lights,u-s*.56,y,.506);
        pumpkin(b,lights,u-s*1.26,y,.33);
      }
    }else if(index%3===1){
      pumpkin(b,lights,l+1.03,y,.36);
      pumpkin(b,lights,l+1.49,y,.22);
    }
  }
  for(let i=0;i<r-l;i++){
    const u=l+.23+(i+.18*sin(i))*(r-l-.46)/(r-l),z=i%2?1.35:-1.04;
    const c=[0xe85416,0xc82552,0xfe9717][i%3];
    const leaf=(x,d)=>[u+x,y+.018,z+d];
    b.quad(leaf(-.207,-.031),leaf(.042,-.162),leaf(.174,.079),leaf(-.059,.157),c);
    b.tri(leaf(-.031,-.11),leaf(-.16,-.225),leaf(-.117,.143),c);
    b.tri(leaf(.04,-.139),leaf(.25,-.067),leaf(.1,.099),c);
  }
  b.mesh(scene,material);
  deck.build(scene);
}

// All the small pools of candlelight share one batched draw, including
// those from the upstairs windows, tucked just under the eaves.
function candlelight(scene,uniforms,lights){
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
  geo.setAttribute('light',new T.InstancedBufferAttribute(new Float32Array(lights.flat()),4));
  geo.instanceCount=lights.length;
  const obj=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 light;
      varying vec2 d;
      uniform float clock;
      void main(){
        float pulse=.88+.08*sin(clock*5.3+light.x)+.053*cos(clock*9.9+light.y);
        d=position.xy;
        vec3 p=light.xyz+vec3(d*pulse*light.w,0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 d;
      void main(){
        float amount=1.-min(length(d),1.);
        gl_FragColor=vec4(1.,.427,.081,.72*amount*amount);
      }`
  }));
  obj.frustumCulled=false;
  scene.add(obj);
}

export function createHaunt(scene,stage){
  const moon=new T.Vector2();
  const uniforms={clock:{value:0},pan:{value:0},aspect:{value:1},harvest:{value:0},moon:{value:moon}};
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const lights=[];
  night(scene,uniforms,stage.finish);
  const land=valley(scene,mistLight(uniforms),stage);
  const fly=bats(scene);
  for(const [i,span] of stage.spans.entries())platform(scene,material,lights,stage,span,i);
  candlelight(scene,uniforms,lights);
  const dusk=new T.Color(0x955ab9),harvest=new T.Color(0xd44977);
  scene.fog=new T.Fog(0x955ab9,28,158);
  return (time,camera,reduced)=>{
    const x=camera.position.x,t=reduced?0:time;
    // One moonrise over both crossings. Act 2 starts high above the roofs.
    const progress=stage.act ? (stage.act-1+x/stage.finish)/2 : x/stage.finish;
    const red=T.MathUtils.smoothstep(progress,.31,.63);
    scene.fog.color.lerpColors(dusk,harvest,red);
    uniforms.aspect.value=camera.aspect;
    uniforms.pan.value=(stage.start??0)+x;
    uniforms.clock.value=t;
    uniforms.harvest.value=red;
    moon.set(Math.min(.384,camera.aspect*.2)*(2*progress-1),.226+.043*sin(PI*progress));
    land(camera);
    fly(t,camera,moon);
  };
}
