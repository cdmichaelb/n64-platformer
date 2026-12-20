import * as T from 'three';
import {Batch} from './scenery.js';
import {Batch as Model} from './islands.js';
import {voyage,waterline} from './voyage.js';

const {sin,cos,PI}=Math, tau=PI*2;
const mint=0x66c543,green=0x188845,ink=0x32213d,cream=0xfff4cf,white=0xfffef2;
const red=0xf82a43,honey=0xffbc23;
const pebble=new T.IcosahedronGeometry(1,0),round=new T.IcosahedronGeometry(1,1);
const cap=new T.CylinderGeometry(1,1,1,32);
const sky=`
  void main(){
    vec2 p=screen*vec2(aspect,1.);
    float h=smoothstep(-.14,.52,p.y);
    #ifdef SECOND_ACT
    float eve=smoothstep(.04,.82,progress);
    vec3 sky=mix(vec3(1.,.52,.39),vec3(.22,.13,.49),h);
    sky=mix(sky,mix(vec3(.66,.38,.68),vec3(.027,.056,.25),h),eve);
    sky+=vec3(.88,.87,1.)*starlight(p)*(.46+.54*eve);
    vec2 moon=p-vec2((.39*progress-.26)*min(1.,aspect),.306+.037*eve);
    float d=length(moon);
    sky+=vec3(.49,.36,.42)*exp(-7.*d);
    sky=mix(sky,vec3(1.,.96,.81),1.-smoothstep(.076,.079,d));
    vec3 cloudColor=mix(vec3(.92,.52,.57),vec3(.39,.36,.63),eve);
    #else
    float eve=smoothstep(.55,1.,progress);
    vec3 sky=mix(vec3(.99,.97,.73),vec3(.18,.72,.98),h);
    sky=mix(sky,mix(vec3(1.,.82,.54),vec3(.98,.47,.49),h),eve);
    float d=length(p-vec2(.35-.54*progress,.29-.12*eve));
    sky+=vec3(.38,.26,.08)*exp(-5.*d);
    sky=mix(sky,vec3(1.,1.,.87),1.-smoothstep(.082,.085,d));
    vec3 cloudColor=mix(vec3(1.,1.,.95),vec3(1.,.89,.78),eve);
    #endif
    // Two banks of scalloped fair-weather clouds.
    for(int i=0;i<2;i++){
      float j=float(i);
      float x=p.x+pan*.0015+.37*j+clock*.005;
      float q=fract(x*2.)-.5;
      float cloud=p.y+.04-.07*j+.05*sin(x*9.)+.09*sin(x*5.)
        -.12*sqrt(max(0.,1.-4.*q*q))-.02*cos(x*32.);
      sky=mix(sky,cloudColor,.76*(1.-smoothstep(0.,.008,cloud)));
    }
    gl_FragColor=vec4(sky,1.);
  }`;

// The checks are fixed to the table. Thin threads fade as they recede.
const blanket=`
  void main(){
    vec2 p=uvFloor*.235;
    vec2 f=fract(p*.5);
    vec2 edge=abs(f-.5);
    vec2 checks=1.-smoothstep(vec2(.244),vec2(.256),edge);
    vec3 c=mix(vec3(1.,.91,.75),vec3(.96,.49,.47),max(checks.x,checks.y));
    c=mix(c,vec3(.78,.19,.28),checks.x*checks.y);
    vec2 weave=sin(p*115.)*(1.-smoothstep(vec2(.04),vec2(.105),fwidth(p)));
    c+=.022*(weave.x+weave.y);
    c*=.81+.086*cos(1.5*p.x+sin(1.71*p.y))+.061*cos(p.x*3.+p.y);
    c=mix(c,vec3(.65,.78,.36),smoothstep(25.,33.,-uvFloor.y));
    #ifdef SECOND_ACT
    c=c*vec3(.57,.46,.69)+vec3(.065,.04,.14);
    #endif
    gl_FragColor=vec4(c,1.);
  }`;

// Transparent contact shadows let the weave show through under the food.
const shade=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
    varying vec2 p;
    void main(){
      p=uv*2.-1.;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 p;
    void main(){
      float fade=1.-smoothstep(.36,1.,dot(p,p));
      gl_FragColor=vec4(.24,.08,.19,.46*fade);
    }`,
});
const sheet=new T.PlaneGeometry(2,2).rotateX(-PI/2);
function shadows(parent,objects){
  const pool=new T.InstancedMesh(sheet,shade,objects.length);
  const matrix=new T.Matrix4();
  objects.forEach(([x,z,w,d],i)=>{
    pool.setMatrixAt(i,matrix.makeScale(w,1,d).setPosition(x+.5,waterline+.02,z));
  });
  parent.add(pool);
}

// Build the running surfaces separately from the painted sides. Every top
// reaches the collision edges, even on the round lids and half-moons.
function sandwich(b,deck,x,y,w,index){
  const n=Math.ceil(w/3.1);
  function toast(top){
    // Rounded crust with a lighter cut face inside the edge.
    const loop=(v,inset)=>Array.from({length:20},(_,i)=>{
      const q=Math.floor(i/5),a=(q+(i%5)/4)*PI/2;
      return [x+(q===1||q===2?-1:1)*(w/2-.54)+(.54-inset)*cos(a),
        top+v,(q>1?-1:1)*1.81+(.54-inset)*sin(a)];
    });
    let prev=loop(-.81,.14);
    for(const [v,inset,c] of [[-.7,0,0x9d401b],[-.15,0,0xd57430],[0,.035,0xffae42],[0,.225,0xf6a344]]){
      const next=loop(v,inset);
      for(let i=0;i<20;i++){
        const j=(i+1)%20;
        deck.tri(c,prev[i],next[i],prev[j]);
        deck.tri(c,next[i],next[j],prev[j]);
      }
      prev=next;
    }
    for(let i=0;i<20;i++)deck.tri(0xffdf98,prev[(i+1)%20],prev[i],[x,top,0]);
    for(let i=0;i<n*5;i++){
      const u=x+w*((i+.5)/(5*n)-.5),v=top-.43+.19*sin(53*i);
      deck.add(pebble,i%3?0xf5a44a:0xb05521,u,v,2.34,.056+.047*cos(i*2),.049,.036);
    }
  }
  toast(y);
  toast(y-2.44);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5),r=w/n;
    deck.rod(0xf34c36,[u,y-1.28,0],[u,y-.8,0],r*.54,1,14);
    deck.add(round,0xff8690,u,y-2.12,0,r*.74,.49,2.38);
    for(let j=0;j<5;j++){
      const v=u+r*(j-2)*.18;
      deck.add(pebble,j%2?mint:0x96de2a,v,y-1.76+.07*sin(j*7+i),1.65,.6,.29,1.13,.06,0,.33*sin(4*j+i));
    }
    // A cheese corner folds down over the lettuce.
    if(i%2===0)b.tri([u-r*.48,y-1.37,2.58],[u+r*.48,y-1.37,2.58],[u+r*.11,y-2.15,2.88],0xffb712);
    for(let k=0;k<4;k++){
      const z=1.64*sin(7.5*k+10*i);
      deck.add(pebble,0xfff4c0,u+.16*r*(k-1.5),y+.024,z,.18,.043,.077,0,k*2.7+i);
    }
  }
  for(const [v,h,d,c] of [[-.94,.38,4.31,0xc71e2f],[-1.35,.22,5.13,0xffd52a],
    [-1.66,.39,4.5,green],[-2.13,.62,4.3,0xe77177]]){
    deck.add(box,c,x,y+v,0,w-.23,h,d);
  }
  // An enormous olive and pick at the back of a few toast stacks.
  if(index%5===2){
    const u=x-w*.27;
    const p=h=>[u-h*.16,y+h,-1.78];
    deck.rod(0xf8c380,p(-.14),p(5.6),.099,.77);
    deck.rod(cream,p(5.59),p(6.3),.078,.01);
    deck.add(round,0x699516,...p(3.36),1.17,1.47,1.16,.18,0,-.62);
    deck.add(round,0x416718,u-.02,y+3.91,-.87,.55,.5,.3,-.49);
    deck.add(round,0xff4822,u-.02,y+3.91,-.79,.45,.426,.344,-.49);
  }
}
const box=new T.BoxGeometry();

function melon(b,deck,x,y,w){
  const r=w/2,h=Math.min(5.3,r*.87),d=1.89;
  const pt=(i,s,z)=>[x+r*cos(PI*i/24)*s,y-h*sin(PI*i/24)*s,z];
  const top=(k,z)=>[x+k*r,y,z];
  deck.tri(0xff5252,top(-.72,-d),top(-.72,d),top(.72,d));
  deck.tri(0xff5252,top(-.72,-d),top(.72,d),top(.72,-d));
  for(let i=0;i<24;i++){
    for(const [s,t,c] of [[1,.88,0x08794a],[.88,.795,0x9fe341],[.795,.72,cream],[.72,.645,0xff8171],[.645,0,0xfb3044]]){
      b.quad(pt(i,s,d),pt(i+1,s,d),pt(i+1,t,d),pt(i,t,d),c,1-.008*i);
    }
    b.quad(pt(i,1,d),pt(i+1,1,d),pt(i+1,1,-d),pt(i,1,-d),i%3?0x1d974b:0x77bb31);
  }
  for(const side of [1,-1]){
    for(const [s,t,c] of [[1,.88,0x128848],[.88,.79,0xc1eb55],[.79,.72,cream]]){
      b.quad(top(side*s,d),top(side*s,-d),top(side*t,-d),top(side*t,d),c);
    }
  }
  for(const [s,n] of [[.51,Math.ceil(w*.76)],[.25,Math.ceil(w*.3)]]){
    for(let k=0;k<n;k++){
      const a=PI*(k+.5)/n;
      deck.add(pebble,ink,x+r*s*cos(a),y-h*s*sin(a),d+.035,.092,.186,.072,0,0,PI/2-a);
    }
  }
}

function preserve(b,deck,x,y,w,i){
  const r=w/2,h=y-waterline;
  const berry=i%2,fruit=berry?0x72277e:0xbc183b;
  const lid=berry?0x1db8bd:0xee364f;
  const rows=[[-h,.9,0x7bbdc5],[-h+.22,1,fruit],[-h*.8,1,cream],[-h*.33,1,fruit],
    [-1.1,1,0x9ceef1],[-.84,.91,0xc5feff],[-.57,.92,0x164468],[-.47,1,lid],[-.08,1,white]];
  const d=Math.min(2.48,r);
  b.lathe(x,y,0,32,rows.map(([v,k,c])=>[v,k*r,c]),{stretch:d/r});
  deck.add(cap,lid,x,y-.063,0,r,.126,d);
  for(let j=0;j<24;j++){
    const at=(u,v)=>[x+r*1.012*sin((j+u)*PI/12),y+v,d*1.012*cos((j+u)*PI/12)];
    b.quad(at(0,-.27),at(.48,-.27),at(.48,-.06),at(0,-.06),cream);
    b.quad(at(.48,-.46),at(1,-.46),at(1,-.27),at(.48,-.27),cream);
  }
  const Y=y-h*.557;
  for(const s of [-1,1]){
    deck.add(round,fruit,x+s*.31,Y-.13,d+.03,.54,.556,.12);
    deck.add(pebble,0x63ac28,x+s*.35,Y+.47,d+.09,.47,.17,.09,0,0,s*.53);
    deck.add(pebble,white,x+s*.31-.15,Y+.05,d+.14,.102,.15,.041,0,0,-.36);
  }
}

function landing(b,deck,{left,right,top,mat},i){
  const x=(left+right)/2,w=right-left;
  const draw={sandwich,melon,lid:preserve}[mat];
  draw(b,deck,x,top,w,i);
}

// Put the seeds directly on the sloping berry, between successive rings.
// The same fruit is used for the little diorama on the world map.
function strawberry(b,x,y,z,r,tilt){
  const at=(a,h,w)=>{
    const u=w*sin(a);
    return [x+r*(u*cos(tilt)-h*sin(tilt)),y+r*(h*cos(tilt)+u*sin(tilt)),z+r*w*cos(a)];
  };
  const rows=[[-1.28,.047,0xbd142a],[-1.04,.4,0xea1129],[-.61,.723,0xf71932],
    [-.19,.924,0xff2639],[.24,1,0xff3142],[.63,.92,0xff484f],[.89,.69,0xfb3941],[1,.06]];
  for(let i=0;i<rows.length-1;i++){
    const [h,w,c]=rows[i],[v,d]=rows[i+1];
    for(let j=0;j<24;j++){
      const a=j*PI/12,t=a+PI/12;
      b.quad(at(a,h,w),at(a,v,d),at(t,v,d),at(t,h,w),c,.7+.39*cos(a+.83));
      if(!i || i===6 || (i+j)%2)continue;
      const seed=(u,k)=>at(a+.13+u,h+(v-h)*k,w+(d-w)*k+.021);
      b.tri(seed(0,.19),seed(-.078,.58),seed(0,.77),honey);
      b.tri(seed(0,.19),seed(.078,.58),seed(0,.77),cream);
    }
  }
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    for(const s of [-1,1]){
      const mid=at(a,1.14,.597),side=at(a+s*.399,.98,.574);
      b.tri(at(0,1.07,0),mid,side,s>0?mint:green);
      b.tri(mid,side,at(a,i%2?.54:.76,1.14),s>0?0x3aa935:0x97d636);
    }
  }
  for(let i=0;i<7;i++){
    const stem=(j,h)=>at(j*tau/7,h,.095);
    b.quad(stem(i,1),stem(i+1,1),stem(i+1,1.57),stem(i,1.57),green);
  }
}

function daisy(b,x,y,z,r,color=white){
  const at=(u,v,d)=>[x+r*u,y+r*v,z+r*d];
  b.lathe(x,waterline,z,7,[[0,r*.068,0x338437,r*.44],[(y-waterline)*.69,r*.057,green,-.18*r],
    [y-waterline,.056*r,mint]]);
  for(const s of [-1,1]){
    const start=at(-.08,-1.68+.24*s,0),tip=at(s*1.28,-1.19+.22*s,.31);
    const vein=at(s*.66,-1.19+.24*s,.16);
    for(const k of [-1,1]){
      const side=at(s*.61,-1.26+.24*s+k*.27,.42);
      b.tri(start,side,vein,k===1?mint:green);
      b.tri(tip,side,vein,k===1?0xaad835:0x55b543);
    }
  }
  for(let j=0;j<11;j++){
    const a=j*tau/11;
    const point=(u,v,w)=>at(u*sin(a)+v*cos(a),u*cos(a)-v*sin(a),w-.27*u*cos(a));
    const center=point(.72,0,.114);
    for(const s of [-1,1]){
      const m=point(.65,s*.177,.025),n=point(.94,s*.141,.043);
      b.tri(point(.13,0,.025),center,m,color,s>0?.87:.72);
      b.quad(m,n,point(1.02,0,.071),center,color,s>0?.96:1.11);
    }
    const spot=(k,s,h)=>at(s*sin(k),s*cos(k),h-.27*s*cos(k));
    const a2=a+tau/11;
    b.quad(spot(a,.32,.122),spot(a2,.32,.122),spot(a2,.263,.245),spot(a,.263,.245),0xf28b18);
    b.tri(spot(a,.263,.245),spot(a2,.263,.245),at(0,0,.32),honey,1+.21*sin(a));
  }
}

function lemonade(b,x,y,z,s){
  const at=(u,v,d)=>[x+s*u,y+s*v,z+s*d];
  const rows=[[0,3.21,0x86bfce],[.43,3.48,0xa9eeea],[.82,3.5,0xff982d],
    [3.99,3.74,0xffbb34],[8.67,4.01,0xffd643],[11.21,4.18,0xfff3a0],
    [11.46,4.2,0xacede9],[12.14,4.26,0xe2ffff],[12.42,4.31,0x87cbcb],[12.46,4.02,0xffeb72]];
  b.lathe(x,y,z,24,rows.map(([v,r,c])=>[s*v,s*r,c]));
  // Sunlight on the tumbler and a striped straw.
  for(const [u,d,w,h] of [[-2.32,2.79,.45,7.14],[-1.71,3.31,.12,4.11],[2.86,2.2,.25,8.21]]){
    b.quad(at(u,2,d),at(u+w,2,d),at(u*1.12+w,h+2,d*1.18),at(u*1.12,h+2,d*1.18),0xfff5b3);
  }
  for(let i=0;i<13;i++){
    const h=12.43+.47*i;
    b.lathe(...at(.23+i*.146,h,0),10,[[0,.34*s,i%2?red:white],[.47*s,.34*s,ink,.146*s]]);
  }
  // A cut lemon wheel straddles the lip.
  for(let i=0;i<32;i++){
    const p=(k,r,d)=>at(-3.5+r*cos(k*PI/16),12.13+r*sin(k*PI/16),2.8+d);
    b.quad(p(i,2.57,0),p(i+1,2.57,0),p(i+1,2.57,.55),p(i,2.57,.55),0xff9511);
    b.tri(p(i,2.57,.55),p(i+1,2.57,.55),p(i,0,.55),cream);
    const a=i%4===0?.16:0,d=i%4===3?.16:0;
    b.tri(p(i+a,2.19,.58),p(i+1-d,2.19,.58),p(i,0,.58),i%4?0xffcd2f:0xffe271);
  }
}

function basket(b,x,z){
  const y=waterline;
  for(let i=0;i<10;i++){
    for(let j=0;j<36;j++){
      const pt=(u,v)=>{
        const a=(j+u)*PI/18,r=9.34+(i+v)*.24;
        return [x+r*cos(a),y+(i+v)*1.015,z+.69*r*sin(a)];
      };
      const color=(j+i)%2?0xb96331:0xe59746;
      b.quad(pt(0,0),pt(1,0),pt(1,1),pt(0,1),0x954623);
      b.quad(pt(.02,.12),pt(.98,.12),pt(.98,.98),pt(.02,.98),color,1-.2*cos(j*PI/18));
    }
  }
  b.lathe(x,y,z,36,[[9.72,11.71,0x7c3832],[10,12.15,0xffbf71],[10.83,12.26,0xb6602c],[11,12,0xa44634]],{stretch:.69});
  for(let i=0;i<26;i++){
    const p=(k,u,d)=>[x+(10+u)*cos(PI*k/26),y+10.81+(12+u)*sin(PI*k/26),z+d];
    b.quad(p(i,0,0),p(i+1,0,0),p(i+1,1.09,0),p(i,1.09,0),0xb36434);
    b.quad(p(i,0,0),p(i+1,0,0),p(i+1,0,-1.5),p(i,0,-1.5),0x713332);
  }
  strawberry(b,x-4,y+12,z,4,.56);
  strawberry(b,x+3,y+13,z+1,4.8,-.48);
}

function cookies(b,x,z,n){
  for(let i=0;i<n;i++){
    const u=x+.58*sin(4*i),y=waterline+1.66*i;
    b.lathe(u,y,z,18,[[0,4.67,0xae5326],[.24,4.93,0xd07f38],[1.17,4.94,0xffb857],
      [1.62,4.6,0xffcf79]],{shape:Array.from({length:18},(_,j)=>1+.035*cos(13*i+5*j))});
    for(let j=0;j<9;j++){
      const a=(j+.5*i)*tau/9;
      b.lathe(u+4.66*cos(a),y+.65,z+4.66*sin(a),7,[[-.43,.31,0x502335],
        [.12,.56,0x6c3431],[.42,.19,0x753937]]);
    }
  }
}

function blueberries(b,x,z,r,base=waterline){
  for(const [u,v,d] of [[-1.53,1,-.44],[1.28,1,-.46],[0,1,.86],[-.11,2.5,-.19]]){
    const h=base+r*v;
    const rows=[[-1,.02,0x433e84],[-.73,.74,0x484595],[-.15,1,0x5756b9],[.39,.94,0x6179db],
      [.81,.66,0x7f90e4],[.93,.26,0x3a337d],[.81,.04,0x272761]];
    b.lathe(x+r*u,h,z+r*d,12,rows.map(([v,w,c])=>[v*r,w*r,c,0,v*.23*r]));
  }
}

function teacup(b,x,z){
  const y=waterline;
  b.lathe(x,y,z,28,[[0,4.1,0x207989],[.6,8.48,cream],[.89,8.77,0x46c7c4],
    [1.19,8.79,0xfffbdf],[1.19,3.3,0x13598c],[1.9,3.33,0x1682aa],
    [2.6,4.8,0x13aaa8],[5.8,6.41,0x2bb9b8],[9.36,6.94,cream],[9.77,7,0xffdd9e],
    [10.12,7,white],[10.12,6.38,0xafd4df],[9.3,6.36,0xb36032]]);
  const handle=(j,r,d)=>[x+5.71+r*sin(j*PI/18),y+6.18+r*cos(j*PI/18),z+d];
  for(let j=0;j<18;j++){
    b.quad(handle(j,2.23,.61),handle(j,3.53,.61),handle(j+1,3.53,.61),handle(j+1,2.23,.61),cream);
    for(const r of [2.23,3.53])
      b.quad(handle(j,r,-.61),handle(j,r,.61),handle(j+1,r,.61),handle(j+1,r,-.61),0x7ad0d0);
  }
  for(let i=-6;i<7;i++){
    const p=(u,v)=>[x+(6.72+.15*v)*sin((i+.5)*.421+u),y+7.42+v,z+(6.72+.15*v)*cos((i+.5)*.421+u)];
    for(let j=0;j<12;j++){
      const spot=k=>p(.098*cos(PI*k/6),.66*sin(PI*k/6));
      b.tri(p(0,0),spot(j),spot(j+1),white);
    }
  }
  // A teaspoon rests against the back rim.
  b.lathe(x-4.5,y+9.29,z-1,10,[[0,.39,0xc4e7ed],[6,.5,0x85adcd,-3.4],
    [8,.83,0xcee8f5,-4.5],[8.72,.79,0xeaffff,-4.91],[9.22,.15,white,-5.18]],{stretch:.48});
}

function apple(b,x,z){
  const y=waterline;
  b.lathe(x,y,z,22,[[0,2.8,0xb42632],[1.06,4.55,0xcf1731],[4.4,6.18,0xe41823],
    [7.52,6.86,0xf32927],[10.26,6.31,0xff4720],[12.1,4.74,0xf95d1f],[12.53,3.12,0xcb2224],
    [11.31,.03,0xa52523]],{shape:Array.from({length:22},(_,i)=>1+.042*cos(1.43*i))});
  b.lathe(x,y+11.16,z,9,[[0,.6,0x713127],[4.78,.41,0xb88b4d,1.6]]);
  const a=[x+1,y+14.1,z],d=[x+8.22,y+15.77,z],m=[x+5,y+15.44,z+.91];
  for(const s of [-1,1]){
    const p=[x+4.36,y+15.31+s*1.86,z];
    b.tri(a,p,m,s<0?green:mint);
    b.tri(m,d,p,s<0?0x299c36:0xa1db37);
  }
}

// Each wire runs from one edge of the 47-unit garden section to the next.
// The bulbs hang behind the picnic food and above the ants' path.
function stringLights(b,i){
  const z=-18;
  const height=t=>12.8-(3.4+.72*cos(i))*4*t*(1-t);
  b.lathe(-23.5,waterline,z,8,[[0,.25,0x76435a],[16,.19,0xffc46a],[16.6,.29,0xffdb83]]);
  const point=(t,h)=>[47*(t-.5),height(t)+h,z];
  for(let j=0;j<20;j++){
    const t=j/20,u=(j+1)/20;
    b.quad(point(t,0),point(u,0),point(u,.102),point(t,.102),ink);
    if(j%2===0)continue;
    const [x,y]=point(t,0);
    const color=[0xff945d,0xffe68d,0x7ffffa,0xff81a9][(i+(j-1)/2)%4];
    b.lathe(x,y,z,7,[[-.54,.16,ink],[-.24,.15,0x93505c],[.06,.08,ink]]);
    const at=(u,v)=>[x+u,y+v,z+.04];
    for(let k=0;k<10;k++){
      const rim=a=>at(.38*cos(a*tau/10),-.89+.46*sin(a*tau/10));
      b.tri(at(0,-.89),rim(k),rim(k+1),color,4);
    }
    b.tri(at(-.22,-.86),at(-.1,-.57),at(-.08,-.78),cream,6);
  }
}

function garden(b,group,paint,i,stage){
  if(stage.act===2)stringLights(b,i);
  // Clumps of tall, folded grass along the far edge of the blanket.
  for(let j=0;j<35;j++){
    const q=j+i*35,x=(j/35-.5)*47,z=-41-14*cos(q*5);
    const h=6+5*sin(q*.28)**2+4*cos(q*7),bend=9*sin(q*3.7);
    const pt=(v,w)=>[x+v*v*bend+w*(1-v)*3,waterline+v*h,z+Math.abs(w)*2];
    for(const k of [-1,1]){
      const c=k>0?0x9ace39:0x429d41;
      b.quad(pt(0,0),pt(0,k),pt(.58,k),pt(.58,0),c);
      b.tri(pt(.58,k),pt(.58,0),pt(1,0),c,1.2);
    }
  }
  for(let j=0;j<4;j++){
    const x=10*j-16+4*cos(i+j),z=-62+6*sin(i+j);
    b.lathe(x,waterline,z,9,[[0,14,0x4c9a62],[7,11,0x68bd51],[11+4*sin(3*i+j),4,0xadde49]]);
  }
  daisy(b,i%2?10:2,7.9+3*sin(2*i),-25,4.9+i%3);
  daisy(b,i%2?-8:-19,11+5*sin(i),-38,7.9,i%3?white:0xff9aba);
  const y=waterline;
  // Leave open stretches between tall objects to see the garden beyond.
  switch(i){
    case 0:
      strawberry(b,-8,2.72,-10,5.34,.49);
      lemonade(b,16,y,-15,.95);
      shadows(group,[[-8,-10,5.4,4.63],[16,-15,5,4]]);
      break;
    case 1:
      blueberries(b,-13,-12,2.29);
      basket(b,9,-21);
      shadows(group,[[-13,-12,6.5,4.8],[9,-21,11,8]]);
      break;
    case 2:
    case 10:
      cookies(b,-14,-14,6);
      strawberry(b,9,1.7,-12,4.36,-.8);
      shadows(group,[[-14,-14,6.4,6.1],[9,-12,5.6,4.62]]);
      break;
    case 3:
    case 8:
      lemonade(b,-12,y,-16,1.34);
      blueberries(b,14,-9,2.48);
      shadows(group,[[-12,-16,6.55,6.18],[14,-9,7.3,5.1]]);
      break;
    case 4:
      basket(b,-8,-22);
      cookies(b,12,-13,4);
      shadows(group,[[-8,-22,11,8],[12,-13,6.4,6.1]]);
      break;
    case 5:
    case 11:
      strawberry(b,-16,2.06,-11,4.61,.59);
      blueberries(b,-6,-13,1.67);
      daisy(b,11,7.8,-12,6.54);
      shadows(group,[[-16,-11,5.4,4.63],[-6,-13,5.2,3.6]]);
      break;
    case 6:
    case 9:
      teacup(b,-11,-15);
      cookies(b,12,-11,i-2);
      shadows(group,[[-11,-15,8.85,8],[12,-11,6.4,6.1]]);
      break;
    case 7:
      apple(b,-11,-15);
      blueberries(b,6,-10,2.64);
      shadows(group,[[-11,-15,7.4,5.6],[6,-10,7.5,5.8]]);
      break;
  }
}

// A butterfly glides between the flowers. Four separate lobes hinge
// along its body, with the lower wings trailing each stroke.
function butterfly(scene,night){
  const root=new T.Group(),body=new Model(),wings=[];
  scene.add(root);
  body.add(round,ink,0,0,0,.17,.91,.171);
  body.add(round,ink,0,.78,0,.246,.237,.242);
  for(const s of [-1,1]){
    body.rod(ink,[0,.87,0],[s*.42,1.46,0],.047,.55);
    body.add(round,ink,s*.42,1.46,0,.084,.085,.081);
    for(const upper of [false,true]){
      const wing=new Model();
      const edge=upper?[[0,.22],[.91,1.27],[1.93,1.75],[2.42,1.7],[2.31,.86],[1.91,.22],[1.33,-.03],[0,-.27]]:
        [[0,-.02],[1.5,.13],[1.86,-.48],[1.56,-1.19],[1.03,-1.56],[.54,-1.39],[0,-.34]];
      const u=upper?1.06:.87,v=upper?.55:-.64;
      for(let i=0;i<edge.length-1;i++){
        const pt=(j,r)=>[s*(u+(edge[j][0]-u)*r),v+(edge[j][1]-v)*r,0];
        wing.tri(0x282550,pt(i,0),pt(i,1),pt(i+1,1));
        const a=pt(i,.8),d=pt(i+1,.8);
        a[2]=d[2]=.022;
        const color=night?(i%2?0xffeaa2:0xc591ff):(i%2?0x27ecf8:0x0aaae3);
        wing.tri(color,a,d,[s*u,v,.09]);
        if(i>0 && i<5)wing.add(pebble,white,...pt(i,.901),.086,.089,.045);
      }
      const mesh=wing.build(root);
      mesh.position.z=upper?.05:0;
      wings.push({mesh,s,upper});
    }
  }
  body.build(root);
  root.traverse(m=>{m.castShadow=m.receiveShadow=false;});
  return (x,y,t)=>{
    root.position.set(x+17*sin(.38*t)+5,6.1+y*.28+1.2*sin(1.72*t),-6+1.1*cos(.92*t));
    root.rotation.set(-.23,-.36*cos(.48*t),-.33-.37*cos(.48*t));
    for(const {mesh,s,upper} of wings)mesh.rotation.y=-s*(.55+.63*sin(8.2*t-(upper?0:.5)));
  };
}

export function littleBigPicnic(b){
  b.lathe(0,0,0,24,[[0,4.78,0x9a4428],[.32,4.91,0xe2843c],[.65,4.79,green],
    [.88,4.61,0x94d230]],{stretch:.74});
  for(let i=-4;i<4;i++)for(let j=-3;j<3;j++){
    if((i+.5)**2+(j+.5)**2>17)continue;
    const p=(u,v)=>[u,.91,v*.72];
    b.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),i%2&&j%2?red:i%2||j%2?0xff9c94:cream);
  }
  strawberry(b,-1.55,2.34,.04,1.51,.49);
  lemonade(b,1.35,.92,-.45,.33);
  blueberries(b,-2.25,1.73,.413,.92);
}

// The ants stay down on the cloth behind the jumping lane. Opposite sets
// of three feet take turns bearing weight as the crumbs bob along.
function procession(scene){
  const body=new Model(),legs=[new Model(),new Model()];
  const shell=0x403453;
  body.add(round,shell,1,.13,0,.82,.64,.63);
  body.add(round,ink,0,0,0,.52,.47,.45);
  body.add(round,shell,-.86,.24,0,.63,.64,.64);
  for(const s of [-1,1]){
    body.add(round,cream,-1.16,.4,.43*s,.216,.266,.142);
    body.add(round,ink,-1.24,.42,.51*s,.129,.175,.091);
    body.add(pebble,white,-1.29,.49,.59*s,.054,.065,.033);
    body.rod(ink,[-1.01,.64,.28*s],[-1.34,1.14,.62*s],.055);
    body.add(round,ink,-1.34,1.14,.62*s,.108,.104,.111);
    for(let j=-1;j<=1;j++){
      const leg=legs[j===0 ? Number(s>0) : Number(s<0)];
      const knee=[j*.85,.14,s*.78];
      leg.rod(shell,[j*.26,0,0],knee,.09);
      leg.rod(ink,knee,[j*1.19,-.89,s*.94],.086,.64);
    }
  }
  body.add(pebble,0xf8ab49,.15,1.18,0,.86,.65,.85,0,0,.53);
  body.add(pebble,cream,.24,1.44,0,.66,.42,.71,0,0,.53);
  const ant=new T.Group();
  for(const part of [body,...legs]){
    const mesh=part.build(ant);
    mesh.castShadow=mesh.receiveShadow=false;
  }
  const line=[ant,ant.clone(),ant.clone()];
  scene.add(...line);
  return (x,t)=>{
    const lead=29-t*2.28;
    for(const [i,m] of line.entries()){
      const step=7.5*t+i*3;
      const u=lead+4.6*i;
      m.position.set(u+94*Math.round((x-u)/94),waterline+.89,-4.25);
      m.children[0].position.y=.093*cos(step*2);
      for(const k of [-1,1]){
        const leg=m.children[k<0?1:2];
        leg.position.set(.31*k*sin(step),.22*Math.max(0,-k*cos(step)),0);
      }
    }
  };
}

// Small asynchronous pools of light stay behind the platforms. Wrap the
// swarm outside the camera and draw the entire field in one pass.
function fireflies(scene){
  const time={value:0},pan={value:0};
  const glow=new T.ShaderMaterial({
    uniforms:{time,pan},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time,pan;
      varying vec2 p;
      varying float pulse;
      void main(){
        float i=float(gl_InstanceID);
        float t=time*(.56+.17*sin(12.*i))+11.3*i;
        float x=2.1*i+1.32*cos(t);
        float y=6.+7.5*sin(i*39.24)+.83*sin(1.67*t);
        float z=-7.+3.2*cos(i*64.21);
        pulse=.5+.5*cos(t*3.23);
        x+=168.*floor((pan-x)/168.+.5);
        p=position.xy;
        vec3 world=vec3(x,y,z)+position*(.62+.23*pulse);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float pulse;
      void main(){
        float r=length(p);
        float bulb=1.-smoothstep(.045,.16,r);
        float halo=.46*pow(max(0.,1.-r),3.);
        gl_FragColor=vec4(1.,.98,.41,(bulb+halo)*pulse);
      }`,
  });
  const dots=new T.InstancedMesh(new T.PlaneGeometry(2,2),glow,80);
  dots.frustumCulled=false;
  scene.add(dots);
  return (x,t)=>{pan.value=x;time.value=t;};
}

export function createPicnic(scene,stage){
  const night=stage.act===2;
  const draw=voyage(scene,stage,{sky,water:blanket,section:garden,landing,
    tint:night?0xab94cf:null,fog:night?[0x57437e,15,77]:[0xfff3dc,17,89]});
  shadows(scene,stage.spans.map(s=>[(s.left+s.right)/2,0,.66*(s.right-s.left),3.42]));
  const fly=butterfly(scene,night),march=procession(scene),glimmer=night?fireflies(scene):null;
  return (time,camera,reduced)=>{
    draw(time,camera,reduced);
    fly(camera.position.x,camera.position.y,reduced?0:time);
    march(camera.position.x,reduced?0:time);
    glimmer?.(camera.position.x,reduced?0:time);
  };
}
