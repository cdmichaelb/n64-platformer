import * as T from 'three';
import {neon} from './neon-stage.js';

// The sky sits at infinity. Keep the sun round on portrait displays and leave
// enough space for the stage select panel at the left edge of the skyline.
function sunset(scene, uniforms) {
  const material=new T.ShaderMaterial({
    uniforms, depthWrite:false,
    vertexShader:`
      varying vec2 screen;
      void main(){
        screen=position.xy;
        gl_Position=vec4(screen,1.,1.);
      }
    `,
    fragmentShader:`
      varying vec2 screen;
      uniform float aspect,pan,clock;
      uniform vec3 district;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.131,.157,.167));
        q+=dot(q,q.yzx+19.91);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        vec2 p=vec2(screen.x*aspect,screen.y)*.5;
        float h=p.y+.5;
        vec3 high=mix(vec3(.045,.055,.255),vec3(.02,.14,.355),district.x);
        vec3 mid=mix(vec3(.415,.172,.824),vec3(.08,.53,.814),district.x);
        mid=mix(mid,vec3(.31,.155,.76),district.y);
        mid=mix(mid,vec3(.628,.168,.706),district.z);
        vec3 low=mix(vec3(1.,.306,.634),vec3(.67,.45,.98),district.x);
        low=mix(low,vec3(.92,.284,.85),district.y);
        low=mix(low,vec3(1.,.54,.341),district.z);
        vec3 color=mix(low,mid,smoothstep(.54,.83,h));
        color=mix(color,high,smoothstep(.73,1.04,h));

        vec2 stars=(p+vec2(pan,0.))*33.;
        float j=hash(floor(stars));
        vec2 d=abs(fract(stars)-.18-.64*vec2(fract(j*731.),fract(j*481.3)));
        float star=1.-smoothstep(.005,.058,length(d));
        star+=step(.986,j)*max(0.,1.-length(d)*5.3)*max(0.,1.-min(d.x,d.y)*35.);
        color+=star*step(.808,j)*(.52+.27*sin(j*281.+clock*1.85))*smoothstep(.62,.94,h);

        vec2 s=p-vec2(min(aspect*.268,.52)-pan*.32,.235);
        float r=min(.185,aspect*.205);
        float l=length(s)/r;
        vec3 corona=mix(vec3(1.,.235,.096),vec3(.20,.58,.92),district.x);
        color+=corona*(.50*exp(-l*l*.52)+.22*exp(-abs(l-1.)*9.));
        // Two very fine arcs of the planet's orbit, far behind the skyline.
        float arc=length((s+vec2(.12,.86))*vec2(.69,1.));
        color+=.20*vec3(1.,.72,.78)*(1.-smoothstep(.00025,.0018,abs(arc-1.014)));
        color+=.14*vec3(.45,.82,1.)*(1.-smoothstep(.0004,.0016,abs(arc-1.027)));

        float v=s.y/r;
        float a=fwidth(v);
        float seam=abs(fract((v+.025)*4.8)-.5)/4.8;
        float stripes=smoothstep(-a,a,seam-clamp(.032-.072*v,-.06,.10));
        vec3 disc=mix(vec3(1.,.355,.424),vec3(1.,.965,.664),smoothstep(-.89,.69,v));
        disc=mix(disc,mix(vec3(.283,.83,1.),vec3(.898,1.,.99),smoothstep(-.98,.7,v)),district.x);
        color=mix(color,disc,(1.-smoothstep(1.-a,1.+a,l))*stripes);

        // Ragged, sunlit high-altitude vapour trails.
        float line=floor(h*87.);
        float u=p.x+pan*1.8+clock*.002+hash(vec2(line,48.));
        float cloud=smoothstep(.01,.055,fract(u))*(1.-smoothstep(.074,.264,fract(u)));
        color+=cloud*step(.71,hash(vec2(line,38.)))*(.085+.11*step(.86,fract(h*87.)))
             *vec3(1.,.555,.83)*smoothstep(.43,.72,h);
        gl_FragColor=vec4(mix(vec3(.082,.047,.275),color,smoothstep(.28,.53,h)),1.);
      }
    `
  });
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),material);
  sky.frustumCulled=false;
  // Draw at the far plane after the opaque meshes. Early depth testing skips
  // the sky shader beneath buildings, decks and enclosed tunnel sections.
  sky.renderOrder=100;
  scene.add(sky);
}

// Flat-shaded architecture. The CPU builds only the silhouettes and trim.
// Facade coordinates in local metres keep window sizes consistent on setbacks.
function cityMaterial(uniforms) {
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 tint,detail;
      uniform float clock;
      varying vec3 base,surface;
      varying vec2 loc;
      void main(){
        base=tint;
        surface=detail;
        vec4 p=modelMatrix*vec4(position,1.);
        // Spin the five turbine rotors in the same draw as their housings.
        if(detail.z==-2.){
          float angle=clock*.63;
          mat2 rotation=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
          p.xy=detail.xy+rotation*(p.xy-detail.xy);
          surface.z=0.;
        }
        loc=p.yz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:`
      varying vec3 base,surface;
      varying vec2 loc;
      uniform vec3 district;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.145,.153,.177));
        q+=dot(q,q.yzx+7.23);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        vec3 c=base;
        float depth=max(0.,-loc.y);
        float id=surface.z;
        vec2 uv=surface.xy;
        if(id<0.){
          c*=.43+.57*pow(abs(uv.x*2.-1.),3.);
          c+=vec3(.041,.022,.06)*step(.94,fract(uv.y*8.));
        }else if(id>0.){
          // Randomly lit office bays grouped by floor. Suppress the small
          // patterns in the distance instead of sampling sub-pixel slits.
          vec2 q=uv*vec2(.83+1.07*fract(id*.772),1.19+fract(id*.41));
          vec2 tile=floor(q)+id;
          vec2 edge=abs(fract(q)-.5);
          vec2 aa=fwidth(q);
          vec2 size=vec2(.26+.17*step(.56,fract(id*.9)),.205);
          vec2 win=1.-smoothstep(size-aa*.55,size+aa*.55,edge);
          float lit=hash(tile)*.55+hash(vec2(tile.y,id))*.45;
          float mask=win.x*win.y*smoothstep(.51,.83,lit);
          vec3 neon=mix(vec3(.075,.82,1.),vec3(.96,.229,.685),step(.6,fract(id*.631)));
          neon=mix(neon,vec3(.527,.401,1.),step(.845,fract(id*.538)));
          mask*=1.-smoothstep(.29,.88,max(aa.x,aa.y));
          c+=neon*(mask*.56+.016*(win.y+win.x));
          c+=vec3(.109,.027,.152)*exp(-uv.y*.18);
        }
        // Aerial perspective, with a blue falloff down into the streets.
        vec3 haze=mix(vec3(.985,.251,.717),vec3(.415,.646,1.),district.x);
        haze=mix(haze,vec3(.838,.298,.984),district.y);
        haze=mix(haze,vec3(1.,.374,.492),district.z);
        float farMix=smoothstep(17.,129.,depth);
        c=mix(c,haze,farMix*.72);
        c=mix(c,vec3(.082,.047,.275),.86*(1.-smoothstep(-17.,6.,loc.x)));
        gl_FragColor=vec4(c,1.);
      }
    `
  });
}

// Batch by district so off-screen streets can be culled in a single test.
function block(scene, material) {
  const positions=[],tints=[],details=[],indices=[];
  function face(a,b,c,d,color,id=0,w=0,h=0,light=1) {
    const i=positions.length/3;
    positions.push(...a,...b,...c,...d);
    for(let k=0;k<4;k++)tints.push(Math.min(255,(color>>16)*light),Math.min(255,((color>>8)&255)*light),Math.min(255,(color&255)*light));
    if(id===-2){
      for(let k=0;k<4;k++)details.push(w,h,id);
    }else{
      if(id===-1)w=h=1;
      details.push(0,0,id,w,0,id,w,h,id,0,h,id);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function panel(x,y,z,w,h,c,id=0) {
    const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2;
    face([l,t,z],[r,t,z],[r,b,z],[l,b,z],c,id,w,h);
  }
  // z is the camera-facing wall. The rear and underside are usually hidden.
  function box(x,y,z,w,h,depth,color,id=0,closed=false) {
    const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z-depth;
    panel(x,y,z,w,h,color,id);
    face([r,t,z],[r,t,f],[r,b,f],[r,b,z],color,id,depth,h,.68);
    face([l,t,z],[l,t,f],[l,b,f],[l,b,z],color,id,depth,h,.83);
    face([l,t,z],[r,t,z],[r,t,f],[l,t,f],color,0,0,0,1.23);
    if(closed)face([l,b,z],[r,b,z],[r,b,f],[l,b,f],color,0,0,0,.48);
  }
  function line(a,b,w,c) {
    const dx=b[0]-a[0],dy=b[1]-a[1],k=w*.5/Math.hypot(dx,dy);
    const edge=([x,y,z],s)=>[x+dy*k*s,y-dx*k*s,z];
    face(edge(a,1),edge(b,1),edge(b,-1),edge(a,-1),c);
  }
  function build() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('tint',new T.Uint8BufferAttribute(tints,3,true));
    g.setAttribute('detail',new T.Float32BufferAttribute(details,3));
    g.setIndex(indices);
    const mesh=new T.Mesh(g,material);
    scene.add(mesh);
    return mesh;
  }
  return {face,panel,box,line,build};
}

// Compact light spill quads instead of a screen-size bloom pass.
function lightSpill(scene) {
  const b=block(scene,new T.ShaderMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec3 tint,detail;
      varying vec3 color;
      varying vec2 radius;
      void main(){
        radius=detail.xy*2.-1.;
        color=tint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 color;
      varying vec2 radius;
      void main(){
        float falloff=max(0.,1.-length(radius));
        gl_FragColor=vec4(color,.44*falloff*falloff);
      }
    `
  }));
  return {
    glow:(x,y,z,w,h,c)=>b.panel(x,y,z,w,h,c,-1),
    build:b.build
  };
}

const cyan=0x48daf8, pink=0xff58b8, violet=0x9875ff, gold=0xff9e6a;
const indigo=0x26215a, ink=0x151541, steel=0x353881;

function skyline(scene,material) {
  let seed=923;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  // Depth, width and roof-line bounds. The two nearest tiers continue well
  // below the play field, so gaps between decks always look down into town.
  for(const [depth,size,min,max] of [
    [119,5,-2,12], [87,6.2,-3,8], [53,5.6,-6,7], [29,4.8,-7,3], [12,4,-11,-4]
  ]){
    let x=-160;
    while(x<625){
      const street=block(scene,material),end=x+Math.max(45,depth*.74);
      while(x<end){
        const w=size*(.6+.72*rand()),z=-depth-rand()*size;
        const h=min+(max-min)*rand();
        const light=pick([cyan,pink,violet,violet,x>393?gold:cyan]);
        const color=pick([ink,indigo,0x20205a,0x272066,0x171948]);
        const id=1+Math.floor(rand()*153);
        const startGap=Math.abs(x-3-.30*(18-z))<.19*(18-z);
        const orbitGap=Math.abs(x-309)<41;
        const roof=h-(startGap?size*1.38:0)-(orbitGap?size*.75:0);
        const d=.86*w;
        street.box(x,roof/2-22,z,w,roof+44,d,color,id);
        const style=rand();
        if(style<.54) {
          const levels=style<.16?3:1;
          for(let i=0;i<levels;i++){
            const width=w*(.77-.18*i);
            street.box(x,roof+w*.13*(1+i*2),z-d*(.1+i*.066),width,w*.26,d*.71,color,id);
            street.panel(x,roof+w*.26*(1+i)-.1,z-d*(.1+i*.066)+.03,width,.14,light);
          }
          const y=roof+levels*w*.26;
          if(rand()<.6) {
            const antenna=w*(.32+rand()*.64);
            const dx=x+w*.08;
            street.panel(dx,y+antenna*.5,z-d*.5,.105,antenna,color);
            street.panel(dx,y+antenna,z-d*.5,.23,.24,0xff7d90);
          }
        } else if(style<.74){
          for(const s of [-1,1]){
            street.box(x+s*w*.47,roof-5,z+.15,w*.11,11,d,color);
            street.panel(x+s*w*.47,roof-4,z+.17,w*.04,8.9,light);
          }
        } else {
          const count=style<.89?1:3;
          for(let i=0;i<count;i++) street.panel(x,roof-.14-.55*i,z+.029,w,.18,light);
        }
        x+=w*(.97+rand()*.45);
      }
      street.build();
    }
  }
}

// Stacked galleries with illuminated rails and cut glass spires.
function observatory(b,glow,x,top,z,r,light) {
  const deck=[ink,0x26245e,steel,0x302975,indigo,ink];
  function drum(y,h,wide,narrow,color) {
    for(let i=0;i<6;i++){
      const pt=(a,u,v)=>[x+u*Math.cos(a*Math.PI/6),v,z+u*.72*Math.sin(a*Math.PI/6)];
      b.face(pt(i,wide,y),pt(i+1,wide,y),pt(i+1,narrow,y+h),pt(i,narrow,y+h),color||deck[i]);
    }
  }
  drum(-30,top+30-r*1.1,r*.56,r*.31);
  for(let i=0;i<2;i++){
    const y=top-r*(1.38+i*1.8);
    drum(y,r*.28,r*.32,r*(.97-i*.24));
    drum(y+r*.28,r*.37,r*(.97-i*.24),r*(.97-i*.24),ink);
    drum(y+r*.39,r*.07,r*(.99-i*.24),r*(.99-i*.24),light);
    drum(y+r*.65,r*.18,r*(.97-i*.24),r*.28);
    glow(x,y+r*.42,z+r*.73,3.4*r,.76*r,light);
  }
  drum(top-.56*r,.56*r,.27*r,.12*r);
  drum(top,r*.92,.12*r,.01*r);
  b.panel(x,top+r*.45,z+.10*r,.092,.95*r,light);
  b.panel(x,top+r*.95,z,.26,.27,0xffb6a7);
  glow(x,top+r*.95,z+.03,2.8,2.8,0xff5aa8);
  for(const s of [-1,1]) b.panel(x+s*r*.243,top-12,z+.30*r,.127,24-r*3,light);
}

function monuments(scene,material,glow) {
  for(const [x,y,z,r,light] of [
    [-13,9,-44,4.9,pink],[42,10,-58,5.8,cyan],[73,13,-69,3.4,violet],
    [126,13,-58,4.6,cyan],[176,10,-46,4.9,pink],[182,7,-41,3.5,cyan],
    [244,14,-52,6.1,cyan],[370,13,-49,4.5,pink],[432,13,-64,5.4,gold],[467,10,-52,6,pink]
  ]){
    const b=block(scene,material);
    observatory(b,glow,x,y,z,r,light);
    b.build();
  }
}

// A floating orbital interchange seen from below. Its outer lights move as a
// single dial, independently of the beacon and suspension pylons.
function orbital(scene,material,glow) {
  const b=block(scene,material),dial=block(scene,material);
  const x=309,y=8,z=-70,r=22;
  function arc(mesh,outer,inner,a0,a1,height,color) {
    const pt=(a,r)=>[r*Math.cos(a),height,r*Math.sin(a)];
    mesh.face(pt(a0,outer),pt(a1,outer),pt(a1,inner),pt(a0,inner),color);
  }
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48,c=(i+1)*Math.PI/48;
    arc(b,r,r-2.6,a,c,0,i%4?ink:indigo);
    arc(b,r+.3,r-.15,a,c,0,cyan);
    arc(b,r-2.3,r-2.8,a,c,0,pink);
    arc(b,r+2.8,r+2.55,a,c,0,violet);
    arc(b,r-5.4,r-5.55,a,c,0,cyan);
    if(i%12===0)arc(b,r+3.3,r-5.9,a,c,0,indigo);
    if(i%3)arc(dial,r-.61,r-1.57,a,c+.002,-.15,i%12<3?gold:violet);
    if(i%12===0){
      const arm=a+.034;
      arc(b,r-4,r-17,a,a+.052,0,indigo);
      arc(b,r-4,r-17,arm,arm+.012,-.1,pink);
    }
  }
  const frame=new T.Group(),moving=dial.build();
  frame.position.set(x,y,z);
  frame.rotation.set(.427,0,.248,'ZXY');
  frame.add(b.build(),moving);
  scene.add(frame);
  const hull=block(scene,material);
  observatory(hull,glow,309,15,z,6,0xff93e9);
  hull.build();
  return t=>{moving.rotation.y=t*.11;};
}

// Service tunnels run along the side of the express line. Openings taper into
// the roof at both ends, so there is no camera-triggered scenery swap.
function tunnels(scene,material,glow) {
  neon.tunnels.forEach(([left,right],number)=>{
    const b=block(scene,material);
    const light=[0xcd6dff,0x38e2ff,0xff705e][number];
    const trim=[0x442668,0x173976,0x59224f][number];
    const cells=number===2?4:5;
    const w=(right-left)/cells;
    b.box((left+right)/2,17.9,-3.5,right-left,15,11,ink);
    b.box((left+right)/2,-10,-4.2,right-left,15,10,ink);

    for(let i=0;i<cells;i++){
      const x=left+w*(i+.5);
      const l=x-w*.5,r=x+w*.5;
      const z=-9;
      // Sloped upper jambs and indented lightboxes, alternating with tall
      // portholes along the first and last sections.
      const window=number!==1 && (i+number)%2===1;
      if(!window){
        b.panel(x,5,z-1,w+.004,22,0x101236);
        b.panel(x,4,z-.7,w*.92,14,trim,-1);
        for(const s of [-1,1]){
          b.panel(x+s*w*.38,4,z-.55,.09,13,trim);
          for(let j=0;j<5;j++)b.panel(x+s*w*.35,8.3-j*.18,z-.55,.36,.066,light);
        }
        if(number===1){
          // Coolant turbines in the relay hall.
          const pt=(t,r)=>[x+r*Math.cos(t),6.2+r*Math.sin(t),z-.28];
          for(let j=0;j<36;j++){
            const a=j*Math.PI/18,c=(j+1)*Math.PI/18;
            b.face(pt(a,3.34),pt(c,3.34),pt(c,2.73),pt(a,2.73),j%3?ink:steel);
            b.face(pt(a,2.65),pt(c,2.65),pt(c,2.56),pt(a,2.56),j%6?light:indigo);
            b.face(pt(a,2.54),pt(c,2.54),pt(c+.46,.87),pt(a+.46,.87),j%3?ink:trim,-2,x,6.2);
            b.face(pt(a,.83),pt(c,.83),pt(c,.72),pt(a,.72),light);
          }
          glow(x,6.2,z,4.8,4.8,light);
        }else{
          for(let j=-1;j<=1;j++){
            b.line([x+j*1.2-.61,6.6,z],[x+j*1.2+.6,8.8,z],.56,light);
          }
          glow(x,7.67,z+.02,8,5,light);
        }
      }else{
        b.panel(x,1.8,z-.5,w,5,0x11153d);
        b.panel(x,3.77,z-.25,w,.18,light);
        b.panel(x,4.06,z-.25,w,.07,light);
        for(let j=1;j<=6;j++)b.panel(l+w*j/7,7,z-.25,.095,6,ink);
      }
      for(const [edge,side] of [[l,1],[r,-1]]){
        const upper=[edge+side*w*.35,10.9,z+.2];
        const lower=[edge,7.94,z+.2];
        b.line(lower,upper,.93,steel);
        b.line(lower,upper,.20,light);
      }
      b.box(x,10.42,z+1,w,.87,3.2,trim);
      b.box(x,10.28,z+1.1,w*.67,.13,3.2,light);
      b.box(x,-1.3,z+2,w,3.92,4,indigo);
      b.panel(x,-.17,z+2.12,w,.12,light);
      b.panel(x,.38,z+2.12,w,.20,trim);
      // Ribbed service chases above and below the windows stay in the frame
      // on high jumps and when the player falls between two decks.
      for(const side of [-1,1]){
        const y=side>0?11.93:-4.24;
        b.box(x,y,-3.41,w-.21,2.7,1,indigo);
        b.panel(x,y,-3.37,w-.75,1.83,ink);
        b.panel(x,y-.92*side,-3.32,w-.74,.086,light);
        glow(x,y-.92*side,-3.29,w*1.5,1.72,light);
        for(let j=-6;j<=6;j++){
          const a=x+j*w*.058;
          b.line([a-.18,y-.66,-3.33],[a+.18,y+.66,-3.33],.22,trim);
        }
        b.box(x,y+1.48*side,-3.22,w,.17,1.5,steel);
        b.box(x,y+2.23*side,-3.4,w,.89,1,trim);
        b.panel(x,y+4.7*side,-3.42,w-.24,3.6,indigo,-1);
        for(let j=0;j<3;j++){
          b.panel(x,y+(3.6+j*.29)*side,-3.38,w*(.48-j*.07),.11,trim);
        }
      }
    }
    for(let i=0;i<=cells;i++){
      const x=left+w*i;
      const width=i===0||i===cells?2.35:1.21;
      b.box(x,5,-5,width,19,5,ink);
      b.box(x,5,-4.73,width*.69,15,2,trim);
      b.panel(x,4,-4.70,width*.58,10.85,indigo,-1);
      b.panel(x,8.7,-4.65,width*.21,1.3,light);
      glow(x,8.7,-4.62,1.8,3.6,light);
      b.panel(x,1,-4.65,width*.21,.94,light);
      for(const y of [1.9,7.88])b.box(x,y,-4.49,width,.29,1,steel);
    }
    b.build();
  });
}

function transit(scene,material) {
  // Skyway spans the whole open section, with both ends hidden in tunnels.
  const express=block(scene,material);
  for(let i=0;i<3;i++){
    const x=i*5;
    express.box(x,0,0,4.8,1.56,2.26,indigo,0,true);
    express.box(x,.42,.11,4.46,.61,2.22,steel);
    express.panel(x,-.34,.12,4.78,.18,cyan);
    for(let w=-2;w<=2;w++)express.panel(x+w*.81,.29,.17,.59,.37,0x72d9ff);
  }
  express.face([12.4,.73,0],[14.83,-.46,0],[14.73,-.74,0],[12.4,-.74,0],indigo);
  express.panel(14.42,-.47,.08,.54,.22,gold);
  const train=express.build();
  for(let i=0;i<10;i++){
    const elevated=i>1&&i<5;
    const b=block(scene,material),x=i*54-2;
    const h=elevated?6.92:-4.27;
    for(const y of [h,h-.73]){
      b.box(x,y,-17,54,.42,4,indigo,0,true);
      b.panel(x,y,-16.96,54,.082,elevated?cyan:violet);
    }
    for(let j=-1;j<=1;j++){
      const dx=x+j*18;
      b.box(dx,h-10.8,-18,1.63,20,2,ink);
      for(const s of [-1,1])b.line([dx,h-4.3,-17.92],[dx+s*4.35,h-.76,-17.92],.52,indigo);
    }
    b.build();
  }
  // Conceal the train's loop inside a depot at either end of the line.
  for(const x of [89,231]){
    const b=block(scene,material);
    b.box(x,-4,-16,20,28,8,ink,47);
    b.box(x,8,-15.8,20.4,3.3,8.5,indigo);
    b.panel(x,9,-15.75,20.4,.16,cyan);
    b.build();
  }
  // Tiny aerial taxis travel in opposite directions on three levels. Their
  // tails are small enough to read as traffic rather than collectible items.
  const lanes=[];
  for(let i=0;i<3;i++){
    const b=block(scene,material);
    // Repeat the same pair every 45 metres. Resetting a whole period with
    // the camera preserves the positions of all vehicles still in view.
    for(let j=-7;j<=7;j++){
      const paired=j%2!==0;
      const x=j*22.5+(paired?3*i:0);
      const y=paired?1.17:-.95,light=i===1?cyan:pink;
      b.box(x,y,0,1.36,.38,1,ink,0,true);
      b.panel(x+.09,y+.26,0,.81,.19,indigo);
      b.panel(x+.38,y+.23,.03,.37,.13,0xffb764);
      b.panel(x-.5,y,.04,.5,.15,light);
      b.panel(x-1.31,y,-.08,1.42,.059,light);
    }
    const fleet=b.build();
    fleet.scale.x=i===1?-1:1;
    lanes.push(fleet);
  }
  return (t,x)=>{
    train.position.set(82+(t*18+51)%142,8.07,-18);
    lanes.forEach((fleet,i)=>{
      const dir=fleet.scale.x;
      const offset=(t*(4+i)-x*dir+8*i)%45;
      fleet.position.set(x+dir*offset,[8.2,12.4,-1.8][i],[-39,-55,-24][i]);
    });
  };
}

export function createNeon(scene) {
  const district=new T.Vector3();
  const uniforms={aspect:{value:1},pan:{value:0},clock:{value:0},district:{value:district}};
  const material=cityMaterial(uniforms);
  const spill=lightSpill(scene);
  sunset(scene,uniforms);
  skyline(scene,material);
  monuments(scene,material,spill.glow);
  const orbit=orbital(scene,material,spill.glow);
  const move=transit(scene,material);
  tunnels(scene,material,spill.glow);
  spill.build();
  return (time,camera,reduced)=>{
    const x=camera.position.x;
    const t=reduced?0:time;
    const shift=(a,b)=>T.MathUtils.smoothstep(x,a,b);
    district.set(shift(78,113)-shift(221,249),shift(219,259)-shift(355,388),shift(356,392));
    uniforms.clock.value=t;
    uniforms.aspect.value=camera.aspect;
    uniforms.pan.value=x*.00047;
    orbit(t);
    move(t,x);
  };
}
