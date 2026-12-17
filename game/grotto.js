import * as THREE from 'three';

const { sin, cos, PI } = Math;
const sea = -3.4;
const tint = (hex, brightness = 1) => new THREE.Color(hex).multiplyScalar(brightness);

// The rock, crystal and water colors include their own indirect light. The
// palette gets darker towards the camera to suggest depth behind the path.
export function createGrotto(scene) {
  const grotto = new THREE.Group();
  scene.add(grotto);
  let seed = 6841;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const points = [], colors = [], glows = [];
  function face(a,b,c,ca,cb=ca,cc=ca) {
    points.push(...a,...b,...c);
    for (const ink of [ca,cb,cc]) colors.push(ink.r,ink.g,ink.b);
  }
  function quad(a,b,c,d,low,high=low) {
    face(a,b,c,low,low,high);
    face(a,c,d,low,high,high);
  }

  // Wrap the ends of the recessed wall forward so the portals have thickness
  // and the sea gradually disappears around the corner as the camera moves.
  const wall = [[82,-5],[84,-12],[88,-17],[112,-17],[116,-12],[118,-5]];
  const bands = [[sea,0x42caea],[1,0x318ec1],[5,0x394089],[11,0x302766],[22,0x191b4a]];
  for (let i=1; i<wall.length; i++) {
    const [x,z]=wall[i-1], [u,v]=wall[i];
    for (let j=1; j<bands.length; j++) {
      const [lo,base]=bands[j-1], [hi,top]=bands[j];
      quad([x,lo,z],[u,lo,v],[u,hi,v],[x,hi,z],tint(base),tint(top));
    }
  }

  function spire(x,y,z,h,r,ink,tip,lean=0,cap=.06) {
    const n=7, phase=random(), shape=Array.from({length:n},()=>.79+random()*.38);
    const at = (i,t,radius) => {
      const a=i*2*PI/n+phase;
      return [x+lean*t+r*radius*cos(a)*shape[i], y+h*t, z+.68*r*radius*sin(a)*shape[i]];
    };
    const breakAt=.4+random()*.29;
    const stages=[[0,1],[breakAt,.7+.43*cap],[.92,.18+.86*cap],[1,cap]];
    for (let i=0; i<n; i++) {
      const next=(i+1)%n, lit=.63+random()*.68;
      const column = stages.map(([t,width]) => ({
        a:at(i,t,width), b:at(next,t,width), color:tint(ink).lerp(tint(tip),t*t).multiplyScalar(lit),
      }));
      for (let k=1; k<column.length; k++) {
        const a=column[k-1],b=column[k];
        quad(a.a,a.b,b.b,b.a,a.color,b.color);
      }
      face(column[3].a,column[3].b,[x+lean,y+h,z],tint(tip,1.24));
    }
  }

  for (let i=0; i<27; i++) {
    const x=84+i*1.2, z=-15+random()*2;
    spire(x,sea,z,5+random()*8,1.6+random(),0x2082a9,0x333a79,random()*2-1,.18);
    spire(x+.7,18,z,-7-random()*7,1.6+random(),0x252562,0x364485,random()-.5);
  }
  for (let x=84; x<117; x+=1.5+random()) {
    spire(x,sea,-10+random()*2,3.6+random()*3.45,2.2,0x17316b,0x5358a4,random()-.5,.25);
    spire(x,17,-10+random()*2,-6.4-random()*4.75,2.7,0x17113f,0x362e74,random()-.5,.19);
  }
  for (let x=84; x<118; x+=1.25+random()) {
    const y=10.5+random()*1.75;
    spire(x,20,-6.3,y-20,2.37,0x141034,0x271c57,random()-.5,.54);
    spire(x,y+2.6,-5.7,-3-random()*2.6,.51+random()*.89,0x241c52,0x443078,.21);
    spire(x,sea-.5,-5.8,2.3+random()*2.35,1.7,0x16235e,0x342b6c,random()-.5,.5);
  }
  for (const side of [-1,1]) {
    const x=100+side*16.6;
    spire(x,sea,-5.3,22,2.44,0x181739,0x3f3171,0,.9);
    spire(x+side*1.5,sea,-5.45,14,2.04,0x342756,0x6d669a,side*.23,.79);
    spire(x+side*2.7,sea,-5.1,10.2,1.8,0x664979,0xc8857a,side*.32,.65);
    spire(x+side*3.82,sea,-5.2,6.88,1.4,0x805478,0xffbf79,side*.19,.7);
    spire(x-side*1.36,sea,-4.42,13,1.17,0x151a4d,0x463882,-side*.78,.29);
  }

  const azure=[0x133769,0x3074bf,0x13c4fb,0x85fbff,0xecffff];
  const violet=[0x351a70,0x692aae,0xb754ff,0xfa99ff,0xffdfeb];
  function crystal(x,y,z,h,tilt,palette) {
    const width=Math.abs(h)*.148, phase=random();
    const p=(f,i,s=1) => [x+tilt*f+width*s*cos(i*PI/3+phase),y+h*f,z+width*s*sin(i*PI/3+phase)];
    const tip=p(1,0,0);
    for (let i=0; i<6; i++) {
      const faceIndex=(i+1)%3;
      const a=p(0,i,.75),b=p(0,i+1,.75),c=p(.784,i+1),d=p(.784,i);
      face(a,b,d,tint(palette[0]),tint(palette[1]),tint(palette[faceIndex+1]));
      face(b,c,d,tint(palette[0]),tint(palette[faceIndex+1],.75),tint(palette[faceIndex+1]));
      face(d,c,tip,tint(palette[4-faceIndex]),tint(palette[4-faceIndex]),tint(palette[4]));
    }
    if (Math.abs(h)>1.8) {
      glows.push([x+tilt*.78,y+h*.78,z+width+.06,Math.abs(h)*1.23,palette[2],.17]);
      glows.push([...tip,.35,palette[4],.56]);
    }
  }
  function cluster(x,y,z,h,palette) {
    for (const tilt of [-.62,.55,-.29,.12]) {
      const s=tilt===.12 ? 1 : .43+random()*.36;
      crystal(x+tilt*.77,y,z+random()*.3,h*s,Math.abs(h)*tilt*.63,palette);
    }
  }
  for (const [x,y,h,p] of [
    [82,1.2,3.51,azure],[86,1.48,1.7,violet],[91,1.55,3.63,azure],
    [96,-.91,3.45,violet],[99,.43,1.62,azure],[105,-.38,2.37,azure],
    [109,.49,3.14,violet],[114,.94,2.22,azure],[118,1.37,3.48,azure],
  ]) {
    spire(x,sea,-4.86,y-sea,2.24,0x20205a,p[1],0,.69);
    cluster(x,y-.11,-4.13,h,p);
  }
  for (const [x,p] of [[86,violet],[93,azure],[102,violet],[111,azure],[116,violet]]) {
    cluster(x,11.82,-5.14,-3.48-random(),p);
    spire(x,18,-5.3,-6.43,2.06,0x141233,0x36246d,0,.53);
  }

  // A little growth around the sunlit ends connects the cliff to the bay.
  for (const side of [-1,1]) {
    for (const [offset,y,w] of [[19.3,6.79,1.3],[18.1,10.6,1.79]]) {
      const x=100+side*offset;
      spire(x,y-.21,-5.08,.43,w,0x237b64,0x91d64a,0,.93);
      for (let j=0; j<7; j++) {
        const px=x+w*(j-3)*.24;
        const d=-3.45-.14*sin(j);
        spire(px,y,-4.16,.33+random()*.39,.5,0x247e5a,0xa1dc3e,0,.46);
        quad([px-.126,y+.14,-4.22],[px+.126,y+.14,-4.22],
             [px+.09,y,d],[px-.09,y,d],tint(0x38955b));
        const steps=3+Math.floor(random()*8);
        for (let k=0; k<steps; k++) {
          const a=px+.05*sin(j+k), b=y-k*.19, next=px+.05*sin(j+k+1);
          const sign=k%2?1:-1;
          const mid=[a+sign*.106,b-.15,d+.038], tip=[a+sign*.15,b-.34,d];
          quad([a-.028,b,d],[a+.028,b,d],[next+.028,b-.19,d],[next-.028,b-.19,d],tint(0x317143));
          face([a,b,d],mid,tip,tint(0x479f54));
          face([a,b,d],[a+sign*.23,b-.1,d],mid,tint(0x86be35));
          face(mid,[a+sign*.23,b-.1,d],tip,tint(0x62ac40));
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  grotto.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    vertexColors:true,side:THREE.DoubleSide,fog:false,
  })));

  // Billboards for crystal halos, bioluminescent flecks and accelerating drops.
  // Keep the drops near the two positional sound emitters in this chamber.
  const motes=[], shades=[];
  function sprite(x,y,z,size,ink,alpha,type) {
    const color=tint(ink);
    motes.push(x,y,z,size);
    shades.push(color.r*alpha,color.g*alpha,color.b*alpha,type);
  }
  for (const glow of glows) sprite(...glow,0);
  for (let i=0; i<92; i++) {
    sprite(83+random()*34,random()*11,-3-random()*6,.034+random()*.126,0x91e9ff,.79,1);
  }
  for (const x of [91,109]) {
    for (let i=0; i<3; i++) sprite(x+random()*.85-.42,9+i*.6,-3.36,.096,0x8de8ff,.87,2);
  }
  const time={value:0};
  const particles = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  particles.instanceCount=motes.length/4;
  particles.setAttribute('origin',new THREE.InstancedBufferAttribute(new Float32Array(motes),4));
  particles.setAttribute('shade',new THREE.InstancedBufferAttribute(new Float32Array(shades),4));
  const lights = new THREE.Mesh(particles,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time},
    vertexShader:`
      attribute vec4 origin, shade;
      uniform float time;
      varying vec2 radial;
      varying vec3 tint;
      void main(){
        vec3 pos = origin.xyz;
        vec2 size = vec2(origin.w);
        float seed = pos.x*7.9+pos.y*3.7;
        float pulse = sin(time*1.83+seed);
        float amount = .84 + .16*pulse;
        if(shade.w > 1.5){
          float t = fract(time*.59+seed);
          pos.y -= t*t*11.;
          size.y *= 1.+t*5.;
          amount *= smoothstep(.04,.23,t)*(1.-smoothstep(.88,1.,t));
        } else if(shade.w > .5){
          pos.xy += vec2(sin(time*.62+seed),sin(time*.94+seed))*.47;
          amount *= .5+.5*pulse;
        }
        tint = amount*shade.rgb;
        radial = position.xy*2.;
        vec4 eye = modelViewMatrix * vec4(pos,1.);
        eye.xy += position.xy*size;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader:`
      varying vec2 radial;
      varying vec3 tint;
      void main(){
        float a=max(0.,1.-length(radial));
        gl_FragColor=vec4(tint,a*a);
        #include <colorspace_fragment>
      }`,
  }));
  lights.frustumCulled=false;
  grotto.add(lights);
  return (t,camera) => {
    grotto.visible=Math.abs(camera.position.x-100)<48;
    time.value=t;
  };
}
