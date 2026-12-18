import * as T from 'three';
import {Batch} from './scenery.js';
import {Batch as Terrain} from './islands.js';

const {sin,cos,PI}=Math;
const tau=2*PI,milk=-3.4;
const sprinkles=[0xff265b,0x16cbd5,0xffc318,0x8b48ec,0x77d32b,0xff7248];
const vanilla=[0xffc05c,0xffffdb,0xed355f,0xff7ba9];
const cocoa=[0x923d36,0xffc999,0x54233f,0x632a3b];
const mint=[0xe59045,0xffecb9,0x9d4b30,0x29dabe];

// A star nozzle draws a narrowing spiral, folding six ridges into the cream.
function rosette(b,x,y,z,s){
  const row=(h,r,twist)=>Array.from({length:12},(_,i)=>{
    const a=i*tau/12+twist,arm=s*r*(i%2?.7:1);
    return [x+arm*cos(a)+h*h*.16*s,y+h*s,z+arm*sin(a)];
  });
  let prev=row(0,.84,0);
  for(const [h,r,turn] of [[.36,1,.35],[.87,.72,.73],[1.21,.33,1.1],[1.57,0,1.38]]){
    const next=row(h,r,turn);
    for(let i=0;i<12;i++){
      const j=(i+1)%12;
      b.quad(prev[i],prev[j],next[j],next[i],i%2?0xffeddb:0xfffdee,.86+.21*h-.14*cos(i*PI/6));
    }
    prev=next;
  }
}

function cherry(b,x,y,z,s){
  b.lathe(x,y,z,8,[[0,s*.46,0xb91739],[s*.56,s*.91,0xea0837],[s*1.22,s,0xff2842],
    [s*1.65,s*.69,0xff3f50],[s*1.61,s*.15,0xce153a]]);
  b.lathe(x,y+1.58*s,z,5,[[0,.091*s,0x583431],[.86*s,.087*s,0x6d3d32,.29*s],
    [1.19*s,.061*s,0x7c4937,.61*s]]);
  b.lathe(x-.4*s,y+1.16*s,z+.85*s,5,[[0,.125*s,0xffd2c2],[.236*s,.24*s,0xffffee],
    [.39*s,.12*s,0xffe7de]],{stretch:.47});
  b.tri([x+.21*s,y+2.26*s,z],[x-.68*s,y+2.72*s,z],[x-.29*s,y+2.25*s,z+.14*s],0x61bb33);
}

function candle(b,x,y,z,s,color,lights){
  const r=.159*s;
  b.lathe(x,y,z,10,[[0,r,0xfffcec],[1.18*s,r,0xffd7ab]]);
  // Wrap the coloured wax in a continuous corkscrew.
  const point=(u,h)=>[x+1.05*r*cos(u),y+s*(.022+.058*u+h),z+1.05*r*sin(u)];
  for(let i=0;i<26;i++){
    const a=i*tau/10,d=(i+1)*tau/10;
    b.quad(point(a,0),point(d,0),point(d,.187),point(a,.187),color,.91-.24*cos(a));
  }
  b.lathe(x,y+1.18*s,z,5,[[0,.026*s,0x5b2031],[.17*s,.021*s]]);
  b.lathe(x,y+1.25*s,z,8,[[0,.074*s,0xff5215],[.164*s,.203*s,0xff9520],
    [.31*s,.173*s,0xffdd35],[.61*s,.001,0xfff383,.054*s]]);
  b.lathe(x,y+1.31*s,z+.15*s,5,[[0,.037*s,0xffef3a],[.121*s,.109*s,0xffffbb],
    [.36*s,0]],{stretch:.73});
  lights?.push([x,y+1.51*s,z+.26*s,s]);
}

// Layered cross sections stay visible below a scalloped coat of icing.
function tier(b,x,y,z,s,r,[crumb,cream,filling,frost]){
  const n=96,R=r*s;
  b.lathe(x,y,z,48,[[0,R,crumb],[.39*s,R,filling],[.47*s,R+.012*s,cream],
    [.66*s,R+.012*s,filling],[.71*s,R,crumb],[1.25*s,R,cream]]);
  const rim=(i,d,h)=>[x+(R+d*s)*sin(tau*i/n),y+h*s,z+(R+d*s)*cos(tau*i/n)];
  const hem=i=>1.141-(.235+.129*sin(Math.floor(i/8)*2.31))*Math.sqrt(sin(i%8*PI/8));
  for(let i=0;i<n;i++){
    const j=i+1,light=.87-.27*sin(tau*i/n)+.17*cos(tau*i/n);
    b.quad(rim(i,0,hem(i)-.043),rim(j,0,hem(j)-.043),rim(j,.077,hem(j)),rim(i,.077,hem(i)),frost,.64*light);
    b.quad(rim(i,.077,hem(i)),rim(j,.077,hem(j)),rim(j,.077,1.28),rim(i,.077,1.28),frost,light);
    b.quad(rim(i,.077,1.28),rim(j,.077,1.28),rim(j,-.06,1.4),rim(i,-.06,1.4),frost,1.27*light);
    b.tri(rim(i,-.06,1.4),rim(j,-.06,1.4),[x,y+1.4*s,z],frost,1.33);
    if(i%2)continue;
    const v=1.13+.021*cos(i*2.41),u=1.12+.66*sin(i*1.29);
    b.quad(rim(i+.73,.091,v),rim(i+u,.091,v+.127),rim(i+u+.33,.091,v+.112),rim(i+1.06,.091,v-.015),
      sprinkles[i/2%6],light);
  }
}

// Also used by the map. At unit scale the cake fits a 6.66 diameter plate.
export function birthdayCake(b,x,y,z,s,palette=vanilla,lights){
  b.lathe(x,y,z,24,[[0,s*3.19,0x842e7d],[.09*s,s*3.33,0xffbd29],[.19*s,s*3.33,0xfff9d7]]);
  tier(b,x,y+.18*s,z,s,2.97,palette);
  tier(b,x,y+1.58*s,z,s,2.03,palette);
  for(const [height,count,r] of [[1.56,20,2.55],[2.96,14,1.62]]){
    for(let i=0;i<count;i++){
      const a=tau*i/count;
      const decorate=i%2?cherry:rosette;
      decorate(b,x+s*r*sin(a),y+s*height,z+s*r*cos(a),s*(i%2?.249:.359));
    }
  }
  for(let i=-1;i<=1;i++){
    candle(b,x+i*.84*s,y+2.98*s,z+(i?.08:-.36)*s,s*(i?.84:1.03),sprinkles[1+i],lights);
  }
}

const box=new T.BoxGeometry(),chip=new T.OctahedronGeometry();

function ganache(b,left,w,y,icing,chocolate){
  // Model the rolled front edge of each drip. Keep the top face exactly
  // level with the collision surface, including the last sliver at a gap.
  const count=Math.ceil(w*1.56);
  for(let j=0;j<count;j++){
    const x=left+w*j/count,depth=.17+.093*sin(x*13)+.38*(j%4===1);
    const point=(i,v,d)=>[x+w*(i/7)/count,y-.317-depth*sin(i*PI/7)**.53+v,d];
    for(let i=0;i<7;i++){
      const a=point(i,0,1.83),c=point(i+1,0,1.83);
      const l=point(i,.068,1.946),r=point(i+1,.068,1.946);
      b.tri(chocolate?0x361532:0xdd2851,a,c,l);
      b.tri(chocolate?0x361532:0xdd2851,c,r,l);
      const u=[l[0],y-.18,1.957],v=[r[0],y-.18,1.957];
      b.tri(icing,l,r,u);
      b.tri(icing,u,r,v);
    }
    b.add(chip,chocolate?0xbd845c:0xffc0d8,x+.24,y-.273,1.963,.126,.029,.008);
  }
}

function slice(scene,material,lights,stage,{left,right,top,mat},index) {
  const chocolate=mat==='chocolate',w=right-left,x=(left+right)/2;
  const [crumb,cream,filling,icing]=chocolate?cocoa:vanilla;
  const b=new Terrain();
  for(let y=top-.21;y>milk;y-=1.32){
    b.add(box,crumb,x,y-.477,0,w,.958,3.69);
    b.add(box,filling,x,y-1.012,0,w,.117,3.71);
    b.add(box,cream,x,y-1.19,0,w,.26,3.745);
    for(let j=0;j<w*2;j++){
      const u=left+.13+(j+.36*sin(j*31+y))*(w-.26)/Math.ceil(2*w);
      const size=.052+.027*sin(15*u);
      b.add(chip,j%3?(chocolate?0x6b2c33:0xe9953f):(chocolate?0xc56140:0xffdd84),
        u,y-.52+.27*cos(j*8+y),1.85,size*1.18,size,.023);
    }
  }
  b.add(box,icing,x,top-.18,0,w,.24,3.9);
  b.add(box,chocolate?0x94463b:0xffacc7,x,top-.038,0,w,.076,3.923);
  ganache(b,left,w,top,icing,chocolate);

  const flag=stage.flags.find(u=>u>left && u<right),end=right>stage.finish;
  const clear=u=>stage.boosts.every(a=>u<a-2.51 || u>a+1.19) &&
    stage.springs.every(a=>Math.abs(a-u)>1.16) && Math.abs(u-(flag??stage.finish))>(end?3.22:.9);
  // Candles and piped cream line the back edge. Keep the center of the
  // cake and the full width of each rainbow lane clear for the player.
  const trim=new Batch(),z=-1.42;
  for(let j=0;j<w*3.7;j++){
    const u=left+.23+j*(w-.46)/Math.ceil(w*3.7);
    if(!clear(u))continue;
    const d=(j%2?1:-1)*(1.17+.51*sin(j*7+index));
    b.add(box,sprinkles[(index+5*j)%6],u,top+.029,d,.187,.056,.069,0,2.31*j,0);
  }
  const centerpiece=flag||(end?stage.finish:0);
  for(let j=0;j<w*.66;j++){
    const u=left+(j+.5)*w/Math.ceil(w*.66);
    if(!clear(u)) continue;
    if((!index||flag||end) && Math.abs(Math.abs(u-centerpiece)-(end?4.62:3.55))<1.1)continue;
    const size=.41+.075*cos(4*u);
    rosette(trim,u,top,z,size);
    if(j%3===1)cherry(trim,u,top+size*.69,z+.18,size*.69);
  }
  if(!index || flag || end){
    for(const side of end||flag?[-1,1]:[-1]){
      const u=centerpiece+side*(end?4.62:3.55),size=end?2.75:!index?2.42:1.46;
      candle(trim,u,top,z,size,sprinkles[(index+side+1)%6],lights);
      for(const a of [-.53,.53])rosette(trim,u+a,top,z+.09,.425);
    }
  }
  trim.mesh(scene,material);
  b.build(scene);
}

function present(b,x,y,z,s,color,ribbon) {
  b.lathe(x,y,z,4,[[0,s*1.31,color],[1.41*s,s*1.31,0x98395a],[1.45*s,s*1.41,color],
    [1.82*s,s*1.41,color]],{phase:PI/4});
  b.lathe(x,y,z,4,[[0,s*1.428,ribbon],[1.834*s,s*1.428,ribbon]],{phase:PI/4,stretch:.157});
  b.lathe(x,y,z,4,[[0,s*.223,ribbon],[1.838*s,s*.223,ribbon]],{phase:PI/4,stretch:6.43});
  for(const side of [-1,1]){
    const point=(u,d)=>[x+side*s*(.81+d*.45)*sin(u*PI),y+s*(1.87+.25*sin(u*tau)+.27*sin(u*PI)-d*.38),z+d*s];
    for(let j=0;j<12;j++){
      const u=j/12,v=(j+1)/12;
      b.quad(point(u,-.16),point(u,.16),point(v,.16),point(v,-.16),ribbon,.85+.32*cos(u*tau));
    }
  }
  b.lathe(x,y+s*1.8,z,7,[[0,.21*s,ribbon],[s*.27,.19*s,ribbon]]);
}

function lolly(b,x,z,r,h,color) {
  b.lathe(x,milk,z,7,[[0,r*.073,0xfff5e0],[h-milk,.082*r,0xfff5e0]]);
  const point=(a,d)=>[x+r*cos(a),h+r*sin(a),z+r*d];
  for(let j=0;j<36;j++){
    const u=tau*j/36,v=tau*(j+1)/36;
    b.quad(point(u,-.13),point(u,0),point(v,0),point(v,-.13),color,1+.44*sin(u));
    const p=(a,t)=>[x+r*t*cos(a+t*4),h+r*t*sin(a+t*4),z+.16*r*(1-t*t)];
    for(let i=0;i<8;i++){
      const s=i/8,t=(i+1)/8;
      b.quad(p(u,s),p(v,s),p(v,t),p(u,t),j%6<3?color:0xfff5eb,.92-.21*t*cos(u+t*4));
    }
  }
}

function macarons(b,x,z,count) {
  for(let i=0;i<count;i++){
    const color=[0x84d638,0xee5494,0x9b59df,0x16d7cf,0xff8d35][i%5];
    b.lathe(x+1.26*sin(i*4.91),milk+3.23*i,z,16,[
      [0,3.95,color],[.48,4.86,color],[.94,5.08,color],[1.24,5.08,0xffecd1],
      [2,5.05,color],[2.51,5.05,color],[3.08,4.43,color],[3.23,3.65,color]
    ]);
    for(let j=0;j<28;j++){
      const a=PI*j/28,u=x+1.26*sin(i*4.91)+5*cos(a),v=z+5*sin(a);
      b.lathe(u,milk+3.23*i+1.02,v,5,[[0,.24,color],[.33,.28,color]]);
    }
  }
  rosette(b,x, milk+3.23*count,z,2.4);
  cherry(b,x,milk+3.23*count+1.31,z+.78,1.86);
}

function bunting(b,x,y,z,w) {
  const p=u=>[x+w*u,y-15.3*u*(1-u),z+2*sin(PI*u)];
  for(let j=0;j<17;j++) {
    const a=p(j/17),c=p((j+1)/17),k=p((j+.5)/17);
    b.quad(a,c,[c[0],c[1]+.21,c[2]],[a[0],a[1]+.21,a[2]],0xfff9ea);
    b.tri(p((j+.09)/17),p((j+.91)/17),[k[0]+.2,k[1]-3.14,k[2]+.71],sprinkles[j%6]);
  }
}

function banquet(scene,material,lights,length) {
  // Reuse the complete centerpiece across the long course. Only the
  // positions of the candle glows need to be transformed separately.
  const templates=new T.Group();
  const cakes=[vanilla,cocoa,mint].map(palette=>{
    const b=new Batch(),wicks=[];
    birthdayCake(b,0,0,0,1,palette,wicks);
    return {model:b.mesh(templates,material),wicks};
  });
  function place(x,z,s,k){
    const {model,wicks}=cakes[k],cake=model.clone();
    cake.position.set(x,milk,z);
    cake.scale.setScalar(s);
    scene.add(cake);
    for(const [u,v,d,r] of wicks)lights.push([x+u*s,milk+v*s,z+d*s,r*s]);
  }
  for(let j=-1;j<=Math.ceil(length/94);j++){
    const x=j*94,b=new Batch();
    const flavor=(j+3)%3;
    place(x+7,-36,3.14+.81*Math.abs(sin(j*2.36)),flavor);
    if(j%3===2){
      macarons(b,x+50,-27,4);
      macarons(b,x+62,-33,2);
    }else place(x+54,-43,3.87+.57*cos(2.17*j),(flavor+1)%3);
    if(j%3===1)place(x+37,-28,1.81,0);
    bunting(b,x-16,16.1,-51,47);
    bunting(b,x+31,16.1,-51,47);
    for(const u of [x-16,x+31])b.lathe(u,milk,-51,8,[[0,.36,0xedbe66],[20.76,.34,0xffebaa]]);
    for(const k of [0,1]){
      const u=x+47*k+26.9;
      if((j*2+k)%5===2){
        macarons(b,u,-23,3);
        lolly(b,u-5,-31,4.02,10.3,0xec568f);
        continue;
      }
      const colors=[0x1fcbc9,0xff4571,0xffc447,0x8c5ded];
      const color=colors[(j+k+4)%4],ribbon=colors[(j+k+6)%4];
      const size=4.46+1.45*sin(23*u);
      present(b,u,milk,-23,size,color,ribbon);
      present(b,u-5.8,milk,-17.63,2.74,ribbon,color);
      present(b,u+4.8,milk,-18,2.43,0xff85c6,0xffe83d);
      lolly(b,u+4.7,-31,4.32,9.5+2*cos(u),k?0xf85480:0xffb726);
      lolly(b,u-3.8,-36,3.62,7.7+3*sin(u),k?0x35bfc6:0xa969e9);
    }
    for(let i=0;i<19;i++){
      const u=x+i*5,d=-12+4*sin(i*4.36),s=.52+.23*sin(3*u);
      b.lathe(u,milk,d,8,[[0,s,0xffefec],[s*1.1,s,0xfff4ef],[s*1.26,.82*s,0xfffef3]]);
    }
    b.mesh(scene,material);
  }
}

function skyAndMilk(scene,uniforms,length) {
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=position.xy*.5;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      uniform float clock,aspect,night,pan;
      varying vec2 st;
      void main(){
        vec2 p=st*vec2(aspect,1.);
        float h=smoothstep(.04,.48,p.y);
        vec3 day=mix(vec3(1.,.93,.79),vec3(.31,.82,1.),h);
        vec3 dark=mix(vec3(1.,.57,.69),vec3(.247,.115,.54),h);
        vec3 c=mix(day,dark,night);
        float x=p.x+pan*.0027;
        vec2 cell=vec2(x,p.y)*18.;
        float seed=fract(sin(dot(floor(cell),vec2(48.61,29.73)))*457.49);
        vec2 d=abs(fract(cell)-.5);
        float star=1.-smoothstep(.81,1.,min(6.*d.x+37.*d.y,6.*d.y+37.*d.x));
        c+=star*step(.78,seed)*(.37+.63*night)*(.72+.28*sin(clock*3.1+seed*124.));
        for(int i=0;i<3;i++){
          float u=x+float(i)*.62+.012*clock;
          float y=p.y-.074*float(i);
          float arc=fract(u*5.)-.5;
          float billow=.075*sqrt(max(0.,1.-4.*arc*arc))+.049*sin(7.*u)+.036*cos(11.4*u);
          vec3 bank=mix(vec3(1.,.84,.785),vec3(1.,1.,.927),smoothstep(-.08,.04,y));
          bank=mix(bank,vec3(.51,.24,.75)+.38*y,night);
          c=mix(bank,c,smoothstep(billow-.001,billow+.002,y));
        }
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=80;
  scene.add(sky);
  const river=new T.Mesh(new T.PlaneGeometry(length+300,165),new T.ShaderMaterial({
    uniforms,vertexShader:`
      varying vec2 p;
      void main(){
        vec4 pos=modelMatrix*vec4(position,1.);
        p=pos.xz;
        gl_Position=projectionMatrix*viewMatrix*pos;
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float clock,night;
      void main(){
        vec2 q=p*.49+vec2(-.41*clock,0.);
        q.x+=.54*sin(q.y+.57*clock)+.18*cos(q.x*3.);
        q.y+=.71*cos(q.x)+.38*sin(.8*clock+1.72*q.x+q.y);
        float foam=smoothstep(.36,1.12,sin(q.y)+.22*sin(q.x*3.));
        vec3 c=mix(vec3(.89,.36,.555),vec3(1.,.72,.811),.31+.31*cos(q.x+.87*q.y));
        c=mix(c,vec3(1.,.843,.84),.62*foam);
        vec2 d=abs(fract(p*vec2(.34,.86)+vec2(sin(floor(p.y*.86)),0.))-.5);
        float glint=(1.-smoothstep(.56,.83,2.2*d.x+6.4*d.y))*pow(.5+.5*sin(q.x+q.y+clock),3.);
        c=mix(c,vec3(1.,1.,.94),glint);
        c=mix(c,vec3(1.,.81,.806),smoothstep(18.,79.,-p.y));
        gl_FragColor=vec4(c*vec3(1.-.35*night,1.-.49*night,1.),1.);
      }`
  }));
  river.rotation.x=-PI/2;
  river.position.set(length/2,milk,-51);
  scene.add(river);
}

// One pass for every candle, including the small ones above checkpoints.
function candlelight(scene,uniforms,lights) {
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
  geo.setAttribute('wick',new T.InstancedBufferAttribute(new Float32Array(lights.flat()),4));
  geo.instanceCount=lights.length;
  const glow=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 wick;
      uniform float clock;
      varying vec2 radius;
      void main(){
        radius=position.xy;
        float pulse=.94+.12*sin(9.*clock+wick.x)+.052*sin(21.*clock+wick.z);
        vec3 p=wick.xyz+vec3(radius*vec2(.94,1.14)*wick.w*pulse,0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 radius;
      void main(){
        float d=max(0.,1.-length(radius));
        gl_FragColor=vec4(1.,.52,.087,.73*d*d);
      }`
  }));
  glow.frustumCulled=false;
  scene.add(glow);
}

function confetti(scene,uniforms) {
  // Wrap the shower beyond the camera's edges. Let it fall all the way
  // to the milk, independent of the camera bobbing with each jump.
  const pieces=new T.InstancedMesh(new T.PlaneGeometry(.153,.302),
    new T.MeshBasicMaterial({side:T.DoubleSide}),370);
  const single=new T.Object3D(),tint=new T.Color();
  pieces.frustumCulled=false;
  pieces.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<pieces.count;i++)pieces.setColorAt(i,tint.setHex(sprinkles[i%6]));
  scene.add(pieces);
  return (camera,finale,reduced)=>{
    pieces.visible=!reduced;
    if(reduced)return;
    const t=uniforms.clock.value;
    pieces.count=154+Math.floor(216*finale);
    for(let i=0;i<pieces.count;i++){
      const p=i*32.49,u=t*(1.8+sin(p))+p;
      const x=(i*35.35-camera.position.x+2040)%80-40+camera.position.x;
      single.position.set(x+sin(u),milk+29-(i*17.65+t*(2.91+sin(i)))%29,-5-6*(1+cos(p)));
      single.rotation.set(u*.57,u*1.13,sin(u*.49)*1.87);
      single.scale.setScalar(.85+.31*cos(i*28)+.49*finale);
      single.updateMatrix();
      pieces.setMatrixAt(i,single.matrix);
    }
    pieces.instanceMatrix.needsUpdate=true;
  };
}

export function createCake(scene,stage){
  const uniforms={clock:{value:0},pan:{value:0},aspect:{value:1},night:{value:0}};
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const lights=[];
  const morning=new T.Color(0xffdfdf),evening=new T.Color(0x6c3da6);
  scene.fog=new T.Fog(0xffdfdf,27,103);
  skyAndMilk(scene,uniforms,stage.finish);
  banquet(scene,material,lights,stage.finish);
  for(const [index,span] of stage.spans.entries())slice(scene,material,lights,stage,span,index);
  candlelight(scene,uniforms,lights);
  const shower=confetti(scene,uniforms);
  return (time,camera,reduced)=>{
    const x=camera.position.x;
    const night=T.MathUtils.smoothstep(x,stage.finish*.53,stage.finish*.88);
    uniforms.clock.value=reduced?0:time;
    uniforms.pan.value=x;
    uniforms.aspect.value=camera.aspect;
    uniforms.night.value=night;
    scene.fog.color.lerpColors(morning,evening,night);
    shower(camera,T.MathUtils.smoothstep(x,stage.finish-44,stage.finish),reduced);
  };
}
