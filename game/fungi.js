import * as T from 'three';
import {plantBed,grass} from './foliage.js';

const {PI, sin, cos, min, max, abs, sqrt} = Math;
const TAU = PI*2;
const light = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const enamel = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});

// Root ribbons and the soft caps of the small mushrooms share one additive
// pass per island. The fourth component tracks distance down a branching vein.
function radiance() {
  return new T.ShaderMaterial({
    uniforms:{hero:{value:0}, time:{value:0}, still:{value:false}},
    vertexColors:true, side:T.DoubleSide, transparent:true, depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 aura;
      varying vec4 pulse;
      varying vec3 tint;
      varying float level;
      void main(){
        pulse = aura;
        tint = color;
        level = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float hero, time;
      uniform bool still;
      varying vec4 pulse;
      varying vec3 tint;
      varying float level;
      void main(){
        float d = length(pulse.xy);
        float proximity = 1.-smoothstep(1.,6.,abs(hero-pulse.z));
        float wave = still ? .35 : pow(max(0.,cos(time*5.6-pulse.w*2.8+pulse.z)),6.);
        float intensity = proximity * (.24+.76*wave);
        float halo = pow(max(0.,1.-d),2.);
        if (pulse.w < 0.) {
          gl_FragColor = vec4(tint,halo*(.44+.29*intensity));
        } else {
          float feather = min(.34,.5*fwidth(d));
          float root = 1.-smoothstep(.089-feather,.173+feather,d);
          vec3 c = mix(tint,vec3(1.,.97,.65),root*(.1+.67*intensity));
          gl_FragColor = vec4(c, (.169*halo+.33*root)*(.69+intensity*1.49));
        }
        gl_FragColor.a *= smoothstep(-3.37,-3.06,level);
        #include <colorspace_fragment>
      }`
  });
}

class Batch {
  pos=[]; rgb=[]; aura=[];
  tint = new T.Color();
  vertex(p,c) {
    this.pos.push(p[0],p[1],p[2]);
    this.tint.setHex(c).toArray(this.rgb,this.rgb.length);
    if(p.length>3) this.aura.push(p[3],p[4],p[5],p[6]);
  }
  tri(c,a,b,d) {
    this.vertex(a,c);this.vertex(b,c);this.vertex(d,c);
  }
  quad(c,a,b,d,e) {
    this.tri(c,a,b,d);this.tri(c,a,d,e);
  }
  // Closed contour at a constant height, or warped by a custom profile.
  band(n,c,lower,upper) {
    let a=lower(0), b=upper(0);
    for(let i=1;i<=n;i++) {
      const u=i*TAU/n,p=lower(u),q=upper(u);
      this.quad(typeof c==='function'?c(i):c,a,p,q,b);
      a=p; b=q;
    }
  }
  disk(c,x,y,z,rx,rz,n=8) {
    const pt = i=>[x+rx*sin(i*TAU/n),y,z+rz*cos(i*TAU/n)];
    for(let i=1;i<n-1;i++) this.tri(c,pt(0),pt(i),pt(i+1));
  }
  halo(c,x,y,z,r) {
    const pt=(a,b)=>[x+a*r,y+b*r,z,a,b,x,-1];
    this.quad(c,pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1));
  }
  build(group,material=light) {
    if(!this.pos.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    if(this.aura.length) g.setAttribute('aura',new T.Float32BufferAttribute(this.aura,4));
    if(material===light) g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);
    mesh.castShadow=mesh.receiveShadow=material===light;
    group.add(mesh);
    return mesh;
  }
}

const ring=(x,y,z,r,depth=r)=>(a)=>[x+sin(a)*r,y,z+cos(a)*depth];
const edge=(x,y,z,dx,dy)=>[[x-dx,y-dy,z],[x+dx,y+dy,z]];
function ribbon(b,c,start,end) {
  b.quad(c,start[0],start[1],end[1],end[0]);
}

// Small mushrooms grow in families, with colour concentrated at the gills.
function tuft({body,glow,shine,rand},x,y,z,h) {
  const [shade,bright,flame]=[
    [0x237bba,0x49e7ed,0x94fff2],[0xb42368,0xff6392,0xffb27b],
    [0x5330ab,0xc384fb,0xffc7ff],[0xc94d27,0xff9d25,0xffec77]
  ][Math.floor(rand()*4)];
  for(const i of [0,-1,1]) {
    const height=h*(i ? .43+rand()*.36 : 1);
    const r=height*(.396+.132*rand());
    const ox=x+h*i*.46, oz=z+i*r*.45, px=ox+i*.53*r;
    const root=ring(ox,y,oz,r*.26);
    const neck=ring(px,y+.73*height,oz,r*.137);
    const rim=ring(px,y+.59*height,oz,r);
    const brim=ring(px,y+.682*height,oz,r*.989);
    const crown=ring(px,y+height,oz,r*.35);
    body.band(6,0xffdaa1,root,neck);
    shine.band(7,flame,neck,rim);
    shine.band(7,bright,rim,brim);
    body.band(7,shade,brim,crown);
    shine.disk(bright,px,y+height,oz,r*.35,r*.35,7);
    glow.halo(bright,px,y+.71*height,oz+r*1.04,r*2);
  }
}

function fern({body,shine,glow,rand},x,y,z,h) {
  for (const side of [-1,1]) {
    const f=h*(.74+.29*rand());
    const stem=t=>[x+side*f*(.28*t+.66*t*t),y+f*(1.81*t-1.12*t*t),z+f*t*.19];
    for(let j=0;j<7;j++) {
      const a=stem(j/7), b=stem((j+1)/7);
      ribbon(body,0x1c9655,edge(...a,.023*f,0),edge(...b,.017*f,0));
      if(j===0) continue;
      const size=f*(.373-.032*j);
      for(const s of [-1,1]) {
        const tip=[a[0]+side*size*(1-s*.242),a[1]+size*(s+.57),a[2]+size*.2];
        const vein=[a[0]+side*size*.56,a[1]+size*(s*.69+.146),a[2]+.073*f];
        body.tri(s===1?0xa2ff37:0x44eb97,a,tip,vein);
        body.tri(s===1?0x48d95c:0x149b84,vein,tip,b);
      }
    }
  }
  // A tapered unfurling frond.
  const dir=rand()>.5 ? 1 : -1;
  const curl=t=>{
    const a=t*TAU*1.37, r=h*(.254-.211*t);
    const px=x+dir*(h*.254-r*cos(a)), py=y+h*(.92+.133*t)+r*sin(a);
    return edge(px,py,z+.077,-dir*cos(a)*h*.029,sin(a)*h*.029);
  };
  let prev=curl(0);
  ribbon(body,0x50b943,edge(x,y,z,-dir*h*.05,0),prev);
  for(let i=1;i<=18;i++) {
    const next=curl(i/18);
    ribbon(body,i<7 ? 0x7bd834 : 0xbfe848,prev,next);
    prev=next;
  }
  const [px,py,pz]=prev[0];
  glow.halo(0xffe651,px,py,pz+.02,h*.265);
  shine.tri(0xffef6c,[px-.067*h,py,pz],[px,py+.123*h,pz],[px+.057*h,py-.013*h,pz]);
}

function garden(b,span,stage) {
  const {left:l,right:r,top:y,mat}=span;
  const {rand,body}=b;
  const clear=x=>abs(x-(stage.finish??Infinity))>3.03 && (stage.flags??[]).every(k=>abs(k-x)>1.12)
    && stage.springs.every(k=>abs(k-x)>1.18);
  for(let x=l+.98;x<r-.73;x+=1.33+rand()*1.32) {
    if(!clear(x)) continue;
    const pickup=stage.rings?.some(p=>abs(p.x-x)<.95 && abs(p.y-y)<1.85);
    const h=(pickup || abs(x)<1.36 ? .388 : mat==='wood' ? .62 : .838)*(.756+.535*rand());
    if(rand()>.48) {
      fern(b,x,y,-1.377,h);
      tuft(b,x+.4,y,-1.277,h*.52);
    } else tuft(b,x,y,-1.419,h);
  }
  for(let x=l+.62;x<r-.39;x+=2.42+rand()*1.27) {
    if(clear(x)) tuft(b,x,y,1.49,.198+.174*rand());
  }
  if(mat!=='moss') return;
  grass(b.bed,span,body.tri.bind(body));
  for(let x=l+.06;x<r-.06;x+=.12+rand()*.205) {
    const z=(rand()<.52 ? -1 : 1)*(.58+rand()*1.21);
    const shade=rand()>.6?0xb7df43:0x489d42;
    body.disk(shade,x,y+.011,z,.082+rand()*.173,.042+rand()*.136,6);
    if(rand()<.53) {
      b.bed.grow(x,()=>{
        for(const s of [-1,0,1]) {
          const k=x+s*.047;
          body.tri(s===0?0xd4fc53:0x75c43a,[k-.043,y,z],[k+.043,y,z],[k+s*.062,y+.058+rand()*.126,z-.052]);
        }
      },1.25);
    }
  }
}

// A vein shares distance with its daughters at each branch point, so the
// travelling light splits continuously when it enters a fork.
function mycelium({glow,rand},l,r,y) {
  const n=Math.ceil((r-l)/3.35), spacing=(r-l)/n;
  const clamp=x=>max(l+.041,min(r-.041,x));
  for(let i=0;i<n;i++) {
    const anchor=l+spacing*(i+.36+.29*rand());
    function grow(x,py,heading,len,delay,depth) {
      const count=[3,5,9][depth];
      let distance=delay,prev,dir=rand()<.5 ? 1 : -1;
      for(let j=0;j<=count;j++) {
        const t=j/count;
        if(j) {
          const next=clamp(x+len/count*sin(heading));
          const dy=len/count*cos(heading);
          distance+=Math.hypot(x-next,dy);
          x=next;py-=dy;
        }
        const w=[.063,.114,.172][depth]*(1-t*.58);
        const point=s=>[clamp(x+s*w*cos(heading)),py+s*w*sin(heading),2.035,s,0,anchor,distance];
        const next=[point(-1),point(1)];
        if(prev) ribbon(glow,0x39fae0,prev,next);
        prev=next;
        if(depth && j>0 && j<count && j%(depth===2 ? 2 : 3)===0) {
          grow(x,py,dir*(.77+.666*rand()),len*(.225+.232*rand()),distance,depth-1);
          dir=-dir;
        }
        heading=heading*.67+(rand()-.5)*1.323;
      }
      if(depth) glow.halo(0x29fac4,x,py,2.039,.109+.08*rand());
    }
    grow(anchor,y-.286,(rand()-.5)*1.391,3.41+rand()*2.16,0,2);
  }
}

function moss(b,span,stage) {
  const {left:l,right:r,top:y}=span;
  const {body,rand}=b;
  // Close the ends and the shaded back of the bank.
  const depth=-3.71, z=1.968;
  for(const x of [l,r]) {
    body.quad(0x583855,[x,depth,-z],[x,depth,z],[x,y-.42,z],[x,y-.42,-z]);
    body.quad(0x499346,[x,y-.42,-z],[x,y-.42,z],[x,y,z],[x,y,-z]);
  }
  body.quad(0x412b4b,[l,depth,-z],[r,depth,-z],[r,y,-z],[l,y,-z]);
  const cols=Math.ceil((r-l)/1.23), rows=Math.ceil((y-depth)/.91);
  let previous;
  const tones=[0x483150,0x573a5b,0x654059,0x513455,0x4f3151,0x623956];
  for(let j=0;j<=rows;j++) {
    const row=[];
    for(let i=0;i<=cols;i++) {
      const x=l+(r-l)*(i+(i===0||i===cols ? 0 : (rand()-.5)*.65))/cols;
      const h=j===0 ? y-.182 : y+(depth-y)*(j+(j===rows ? 0 : (rand()-.5)*.605))/rows;
      const d=(i===0||i===cols ? z : z-rand()*.24);
      row.push([x,h,d]);
      if(i&&j) {
        body.tri(tones[Math.floor(6*rand())],row[i-1],row[i],previous[i]);
        body.tri(tones[Math.floor(6*rand())],row[i-1],previous[i],previous[i-1]);
      }
    }
    previous=row;
  }
  const n=Math.ceil((r-l)/.482);
  let old;
  for(let i=0;i<=n;i++) {
    const x=l+(r-l)*i/n;
    const seam=.32+rand()*.27;
    const rim=[[x,y,-2.023],[x,y,1.917],[x,y-.087,2.043],
      [x,y-seam*.522,2.081],[x,y-seam,2.066],[x,y-seam-.081,2.048]];
    if(old) {
      const colors=[0x81c938,0xc2ed43,0x77bc27,0x349041,0x165852];
      for(let k=0;k<5;k++) body.quad(colors[k],old[k],old[k+1],rim[k+1],rim[k]);
      const m=(old[0][0]+x)*.5;
      body.tri(0x5fa52b,old[3],rim[3],[m,y-.216-.31*rand(),2.105]);
      if(rand()<.46) {
        let start=edge(m,y-.293,2.114,.017,0);
        const count=2+Math.floor(rand()*5);
        for(let j=0;j<count;j++) {
          const h=y-.446-.115*j, u=m+sin(x+j*.75)*.063;
          const end=edge(u,h,2.126,.012,0);
          ribbon(body,0x24775a,start,end);start=end;
          const s=j%2 ? 1 : -1, p=[u,h+.033,2.149], q=[u+s*.094,h-.036,2.214];
          const tip=[u+s*.147,h-.119,2.143];
          body.tri(0x38a256,p,q,tip);
          body.tri(0x157855,p,[u+s*.018,h-.076,2.188],tip);
        }
      }
    }
    old=rim;
  }
  mycelium(b,l,r,y);
  garden(b,span,stage);
}

// The solid top spans the full collision interval. The curved red rim and
// pleated underside sit below it, so a jump at the last pixel still reads.
function cap({body,shine,glow,rand},{left,right,top:y}) {
  const x=(left+right)*.5, w=(right-left)*.5, n=32;
  const offset=rand()*TAU;
  const ripple=a=>sin(5*a+offset)*.086+sin(3*a)*.068;
  const edge=(a,t,extra=0)=>{
    const s=sin(a),c=cos(a);
    return [x+(w+t*.116+extra)*s*(1+.13*c*c),
      y+t*(-.785+ripple(a)),(1.281+.866*t+extra)*c*(1+.178*s*s)];
  };
  const top=a=>edge(a,0), outer=a=>edge(a,1);
  const rim=a=>[x+w*sin(a)*(1+.128*cos(a)**2),y-.904+ripple(a),2.147*cos(a)*(1+.172*sin(a)**2)];
  const coral=rand()>.5;
  body.band(n,coral?0xf03b43:0xe32357,outer,top);
  body.band(n,0xb61e44,rim,outer);
  shine.band(n,0xffba64,a=>edge(a,.996,.015),a=>edge(a,.95,.015));
  for(let i=0;i<n;i++) {
    const a=i*TAU/n,k=(i+1)*TAU/n;
    body.tri(coral?0xff6244:0xff4757,[x,y,0],top(a),top(k));
    // Cream spots sit flush against each sector of the flared rim.
    const r=.104+rand()*.198, middle=r+.073+rand()*(.81-2*r);
    const spot=(u,v)=>{
      const q=i+.5+u*r*1.346,t=middle+v*r;
      const p=edge(a,t,.037), next=edge(k,t,.037);
      return p.map((v,j)=>v+(next[j]-v)*(q-i));
    };
    if(rand()>.24) for(let j=0;j<8;j++) {
      const at=m=>spot(cos(m*PI/4),sin(m*PI/4));
      shine.tri(0xffe0ad,spot(0,0),at(j),at(j+1));
    }
  }
  for(let i=0;i<19;i++) {
    const a=i*2.399+offset, radius=.863*sqrt((i+.5)/19);
    const r=.081+rand()*.199;
    body.disk(0xffe7b9,x+w*.967*radius*cos(a),y+.01,1.254*radius*sin(a),r*1.12,r*.822);
  }
  const stalk=.214*w, bend=(rand()-.5)*1.638;
  const collar=ring(x,y-1.942,0,stalk*1.16,stalk);
  // Folded gills alternate warm lit faces and recessed peach shadows.
  for(let i=0;i<n;i++) {
    const a=i*TAU/n,k=(i+1)*TAU/n, m=.5*(a+k);
    const rib=u=>[x+sin(u)*(w+stalk)*.512,y-1.565+cos(u*n)*.092,cos(u)*1.536];
    const peak=rim(a).map((v,j)=>(v+rim(k)[j])*.5);
    shine.quad(0xffbc73,rim(a),peak,rib(m),rib(a));
    shine.quad(0xffefa1,peak,rim(k),rib(k),rib(m));
    shine.quad(0xe27d68,rib(a),rib(m),collar(m),collar(a));
    shine.quad(0xffab66,rib(m),rib(k),collar(k),collar(m));
    if(i%2===0 && cos(a)>0) {
      const [px,py,pz]=rib(a);
      glow.halo(0xffc467,px,py+.104,pz+.27,.74);
    }
  }
  const foot=ring(x+bend,-3.612,0,stalk*1.32,stalk*1.16);
  const waist=ring(x+bend*.783,(y-5.78)*.5,0,stalk*.779);
  const neck=ring(x,y-2.41,0,stalk*.86);
  const stripe=i=>i%3===1 ? 0xf7b28c : 0xffda9d;
  body.band(12,stripe,foot,waist);
  body.band(12,stripe,waist,neck);
  body.band(12,0xf5b18a,neck,collar);
  const skirt=a=>[x+1.27*stalk*sin(a),y-2.295+.121*sin(a*6),1.22*stalk*cos(a)];
  body.band(24,0xffd99d,skirt,collar);
}

function shelf({body,glow,shine,rand},x,y,z,r) {
  const row=(w,h)=>ring(x,y+r*h,z,r*w,r*w*.74);
  const base=row(.41,-.36),lip=row(1,-.091);
  body.band(10,0xc57751,base,lip);
  shine.band(10,0xffc768,lip,row(.99,0));
  body.band(10,0xfb6734,row(.99,0),row(.756,.108));
  body.disk(rand()>.5?0xcd414a:0xe34828,x,y+.108*r,z,.756*r,.56*r,10);
  glow.halo(0xff9331,x,y,z+r*.86,r*1.27);
}

// The logs rest on forked snags. Keep the upright limbs behind the player
// so only the top of the fallen trunk reads as solid ground.
function snag(b,x,y,s) {
  const stripe=i=>[0x47233a,0x613042,0x853c38,0x713236][i%4];
  const low=ring(x-s*.28,-3.672,-.706,.758);
  const elbow=ring(x+s*.296,y-2.643,-.88,.461);
  const fork=ring(x-s*.017,y-1.964,-.697,.49);
  b.body.band(9,stripe,low,elbow);
  b.body.band(9,stripe,elbow,fork);
  b.body.band(9,stripe,fork,ring(x+s*.395,y-1.066,-.591,.555));
  b.body.band(8,stripe,ring(x+s*.286,y-2.79,-.869,.324),ring(x-s*.997,y-1.22,-.31,.348));
  shelf(b,x+s*.473,y-2.421,-.594,.391);
  shelf(b,x+s*.56,y-2.621,-.524,.254);
}

function log(b,span,stage) {
  const {body,rand}=b,{left,right,top}=span;
  const contour=[[-1.55,0],[1.55,0],[1.915,-.186],[2.008,-.53],[2.035,-.823],
    [1.908,-1.205],[1.529,-1.496],[.89,-1.762],[-.63,-1.756],
    [-1.652,-1.424],[-1.926,-1.08],[-2.053,-.593],[-1.88,-.236]];
  const point=(x,i,k=1)=>{
    const [z,y]=contour[i%contour.length];
    const bulge=(i>1 && i<8 && x>left && x<right) ? sin(x*3.11+i)*.104 : 0;
    return [x,top-.863+(y+.863)*k+bulge,(z+bulge*.62)*k];
  };
  const bark=[0xffb756,0xbb6434,0x723449,0x914037,0x633146,0x502744,0x432345,0x301d42];
  const count=Math.ceil((right-left)/1.057);
  for(let i=0;i<contour.length;i++) {
    for(let j=0;j<count;j++) {
      const a=left+(right-left)*j/count,d=left+(right-left)*(j+1)/count;
      body.quad(bark[i]??0x673142,point(a,i),point(a,i+1),point(d,i+1),point(d,i));
    }
    for(const side of [-1,1]) {
      const x=side===1?right:left;
      const end=[0xf79538,0xb6462e,0xffaf4a,0xc15431,0xffbd5b,0xda6c3b,0x71353a];
      for(let j=0;j<end.length;j++) {
        const a=1-j/end.length,d=a-1/end.length;
        body.quad(end[j],point(x,i,a),point(x,i+1,a),point(x,i+1,d),point(x,i,d));
      }
    }
  }
  for(const side of [-1,1]) {
    const x=(left+right)*.5+side*(right-left)*.302;
    snag(b,x,top,side);
    for(let i=0;i<4;i++) {
      body.disk(i%2 ? 0xffba60 : 0xbb5b32,x,top+.011+i*.003,side*.823,.64-i*.173,.25-i*.061,10);
    }
  }
  for(let x=left+.162;x<right-.18;x+=.33+rand()*.183) {
    const z=rand()*2.84-1.42;
    body.disk(0xe58b3f,x,top+.009,z,min(right-x,x-left,.265+rand()*.85),.032+rand()*.026,6);
    const h=top-.249-.941*rand();
    const d=h<top-.96?2:2.062;
    body.tri(rand()>.45?0xb35536:0x472346,[x-.143,h,d],[min(right,x+.826),h-.062,d],
      [x,h-.113,d]);
  }
  for(let x=left+.719;x<right-.589;x+=1.632+rand()*1.73) {
    const h=top-.355-rand()*.448;
    shelf(b,x,h,1.924,.383+rand()*.213);
    shelf(b,x+.346,h-.223,1.918,.235+rand()*.14);
    if(rand()<.57) shelf(b,x-.148,h-.432,1.879,.262);
  }
  garden(b,span,stage);
}

function spring(scene,stage,x) {
  const y=stage.floorAt(x).top;
  const group=new T.Group();
  group.position.set(x,y,0);
  scene.add(group);
  const leg=new Batch(),hat=new Batch(),marker=new Batch();
  const row=(h,r)=>ring(0,h,0,r,r*.95);
  leg.band(12,0xffcf66,row(0,.43),row(.231,.268));
  leg.band(12,0xfc7f21,row(.052,.402),row(.129,.386));
  const stem=leg.build(group);
  hat.band(16,0xffac24,row(.065,.316),row(.128,.694));
  hat.band(16,0xffdf57,row(.128,.694),row(.178,.716));
  hat.band(16,0xff3025,row(.178,.716),row(.298,.569));
  hat.band(16,0xff5821,row(.298,.569),row(.355,.384));
  hat.disk(0xffef68,0,.355,0,.384,.3648,16);
  for(let i=0;i<8;i++) {
    const a=i*TAU/8,t=sin(a),s=cos(a);
    const pt=(u,v)=>[t*(.656-.076*v)+s*.092*u,.235+.059*v,s*(.634-.076*v)-t*.091*u];
    hat.quad(0xfff5c8,pt(-1,0),pt(0,-1),pt(1,0),pt(0,1));
  }
  const top=hat.build(group);
  for(const h of [0,.264]) {
    for(const [r,z,c] of [[.108,0,0x652034],[.065,.02,0xffc820],[.027,.03,0xfffda5]]) {
      for(const s of [-1,1]) {
        marker.quad(c,[0,h+r,z],[s*(.275+r),h-.172+r,z],
          [s*(.275+r),h-.172-r,z],[0,h-r,z]);
      }
    }
  }
  const arrows=marker.build(group,enamel);
  let last=-Infinity,armed=true;
  return (t,player,reduced)=>{
    const launching=player.vy>15 && abs(player.x-x)<1.92 && abs(player.y-y)<2.58;
    if(t<last) last=-Infinity;
    if(launching && armed) last=t;
    armed=!launching;
    const age=t-last;
    const bounce=age<.74 ? max(-.054,.723*Math.exp(-6.3*age)*sin(age*25)) : 0;
    top.position.y=bounce*(reduced?.32:1);
    stem.scale.y=1+top.position.y/.202;
    arrows.position.y=.786+(reduced?0:sin(t*6+x)*.052);
    arrows.visible=age>.42;
  };
}

export function createFungi(scene,stage) {
  let seed=7089;
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const aura=radiance();
  const chunks=stage.spans.map(span=>{
    const group=new T.Group();
    const b={body:new Batch(),glow:new Batch(),shine:new Batch(),rand};
    b.bed=plantBed(b.body.pos,span);
    const build=span.mat==='moss'?moss:span.mat==='cap'?cap:log;
    build(b,span,stage);
    const sway=b.bed.bind(b.body.build(group));
    b.shine.build(group,enamel);
    b.glow.build(group,aura);
    scene.add(group);
    return {group,span,sway};
  });
  const jumps=stage.springs.map(x=>spring(scene,stage,x));
  return (time,run,reduced=false)=>{
    const {player}=run;
    aura.uniforms.time.value=time;
    aura.uniforms.hero.value=player.x;
    aura.uniforms.still.value=reduced;
    for(const {group,span,sway} of chunks) {
      group.visible=player.x>span.left-32 && player.x<span.right+32;
      sway?.(time,run,reduced);
    }
    for(const jump of jumps) jump(time,player,reduced);
  };
}
