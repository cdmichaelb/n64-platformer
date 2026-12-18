import * as THREE from 'three';

const SEA = -3.4;
const TAU = Math.PI * 2;
const { cos, sin } = Math;

// Static, flat-lit scenery is baked straight into triangle batches. This keeps
// the hundreds of small props out of both the draw list and the shadow map.
export class Batch {
  points = [];
  colors = [];
  ink = new THREE.Color();

  tri(a, b, c, color, light = 1) {
    this.points.push(...a, ...b, ...c);
    const {r, g, b: blue} = this.ink.setHex(color).multiplyScalar(light);
    this.colors.push(r, g, blue, r, g, blue, r, g, blue);
  }

  quad(a, b, c, d, color, light) {
    this.tri(a, b, c, color, light);
    this.tri(a, c, d, color, light);
  }

  // Each row gives height, radius and the color up to the next row. The
  // last color closes the top. Optional offsets make curved or leaning forms.
  lathe(x, y, z, sides, rows, {stretch = 1, phase = 0, shape} = {}) {
    const ring = ([h, radius, , dx = 0, dz = 0]) => Array.from({length: sides}, (_, i) => {
      const a = phase + i * TAU / sides, r = radius * (shape?.[i] ?? 1);
      return [x + dx + cos(a) * r, y + h, z + dz + sin(a) * r * stretch];
    });
    let base = ring(rows[0]);
    for (let j = 1; j < rows.length; j++) {
      const top = ring(rows[j]);
      for (let i = 0; i < sides; i++) {
        const n = (i + 1) % sides, a = phase + (i + 0.5) * TAU / sides;
        const light = 0.64 + Math.max(0, 0.45 * sin(a) - 0.73 * cos(a)) * 0.58;
        this.quad(base[i], base[n], top[n], top[i], rows[j - 1][2], light);
      }
      base = top;
    }
    const color = rows.at(-1)[2];
    if (color) for (let i = 1; i < sides - 1; i++) this.tri(base[0], base[i], base[i + 1], color, 1.1);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.points, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    return g;
  }

  mesh(scene, material) {
    const mesh = new THREE.Mesh(this.geometry(), material);
    scene.add(mesh);
    return mesh;
  }
}

function horizon(scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(235, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      void main() {
        vec3 d = normalize(ray);
        vec3 c = mix(vec3(.998,.966,.818), vec3(.36,.868,.971), smoothstep(-.105,.035,d.y));
        c = mix(c, vec3(.084,.495,.94), smoothstep(-.003,.189,d.y));
        float sun = max(dot(d, normalize(vec3(-.41,.18,-1.))), 0.);
        c = mix(c, vec3(1.,.985,.759), .68 * pow(sun, 60.));
        gl_FragColor = sRGBTransferEOTF(vec4(c, 1.));
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  scene.add(sky);

  // Two staggered bands of animated, broken reflections and isolated bright
  // glints. Coordinates stay anchored in the world while the camera scrolls.
  const tide = {value: 0};
  const water = new THREE.Mesh(new THREE.PlaneGeometry(440, 111), new THREE.ShaderMaterial({
    uniforms: {time: tide},
    vertexShader: `
      varying vec3 p;
      void main() {
        p = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      varying vec3 p;
      uniform float time;
      float hash(vec2 p) {
        vec3 t = fract(p.xyx * vec3(.1031,.103,.0973));
        t += dot(t, t.yzx+33.33);
        return fract((t.x + t.y) * t.z);
      }
      float ripples(vec2 uv, float t) {
        uv.x += sin(floor(uv.y)*17.91)*.37;
        float r = hash(floor(uv));
        vec2 f = abs(fract(uv) - vec2(.5+.09*sin(r*51.+t), .5));
        float extent = .55 + .31*sin(t + r*45.);
        return smoothstep(.45, .85, r) * (1.-smoothstep(extent-.1, extent+.1, f.x*2.3 + f.y*4.8));
      }
      void main() {
        float d = cameraPosition.z - p.z;
        vec2 uv = p.xz;
        vec3 c = mix(vec3(.065,.916,.826), vec3(.045,.64,.908), smoothstep(12.,37.,d));
        c = mix(c, vec3(.29,.77,.946), smoothstep(30.,63.,d));
        float a = ripples(uv * vec2(.17,.36) + vec2(time*.028, .2), time*1.1);
        float b = ripples(uv * vec2(.3,.92) - vec2(time*.041, 0.), time*1.95);
        c += vec3(.32,.13,.08)*a;
        c = mix(c, vec3(.91,1.,.965), b*.82);
        vec2 cell = uv * vec2(.39,.28);
        float sparkle = max(0., sin(hash(floor(cell)) * 79. + time * 2.1));
        vec2 star = abs(fract(cell) - .5);
        float crossDist = min(star.x*12.+star.y*80., star.y*6.+star.x*78.);
        c = mix(c, vec3(1.), (1.-smoothstep(.69,1.,crossDist)) * pow(sparkle, 14.));
        c = mix(c, vec3(.949,.964,.849), smoothstep(42.,102.,d));
        gl_FragColor = sRGBTransferEOTF(vec4(c, 1.));
        #include <colorspace_fragment>
      }`,
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(92, SEA, -28);
  scene.add(water);
  return (time, camera) => {
    sky.position.copy(camera.position);
    tide.value = time;
  };
}

// Sunlit scallops and a single, cool shadow running along the cloud base.
export function cloud(batch, x, y, z, scale, random) {
  const puff = (dx, dy, dz, w, height) => {
    const layers = [[-.21,.58], [0,1], [.34,.94], [.78,.68], [1,0]];
    const point = ([h,r], angle) => [
      x + scale * (dx + w * r * cos(angle)),
      y + scale * (dy + Math.max(-.34,height * h) + r * w * cos(angle) * .021),
      z + scale * (dz + w * r * sin(angle)),
    ];
    for (let j = 1; j < layers.length; j++) {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6;
        const top = layers[j], base = layers[j-1];
        const color = j === 1 ? 0xbde9f5 : j === 2 ? 0xe6f5f4 : 0xfffef2;
        batch.quad(point(base, a), point(base, b), point(top, b), point(top, a), color);
      }
    }
  };
  puff(0, -.09, 0, 10.8, .66);
  puff(-4, .3, 1, 4.6, 2.9 + random() * 3.1);
  puff((random() - .5) * 3, .45, 0, 5.3, 4.3 + random() * 4);
  puff(3.4, .15, 2, 3.85, 2.1 + random() * 3);
  puff(8, 0, .5, 3.9, 1.35);
  puff(-12, -.3, 0, 3, .4);
  puff(14, .5, 0, 1.2, .58);
}

function mountain(batch, x, z, w, height, random) {
  const sides = 8;
  const shift = (random() - .5) * w * .81;
  const top = w * (.09 + random() * .34);
  batch.lathe(x, SEA, z, sides, [
    [0, w, 0x6daedf], [height * .22, w * .73, 0x5489bf, shift * .4],
    [height * .71, top*1.21, 0x699acc, shift], [height * .89, top, 0x70bdd1, shift],
    [height, top*.91, 0x93d9dc, shift * 1.01],
  ], {stretch: .59, shape: Array.from({length: sides}, () => .81 + random() * .38)});
}

function island(batch, x, z, w, h, random) {
  const sides = 11, stretch = .73;
  const shape = Array.from({length: sides}, () => .9 + random() * .21);
  batch.lathe(x, SEA, z, sides, [
    [-.03,w,0x674378], [h*.19,w*.945,0xbb7066], [h*.28,w*.96,0xef9a6e],
    [h*.39,w*.94,0xffba6c], [h*.72,w*.89,0xfaca83], [h*.83,w*.84,0x598947], [h*.9,w*.9,0x90c735],
    [h,w*.82,0xaedd44],
  ], {stretch, shape});
  const edge = (a, radius, y) => [x + radius * cos(a), SEA + y, z + stretch * radius * sin(a)];
  for (let i = 0; i < sides; i++) {
    const a = i * TAU / sides, b = (i+1) * TAU / sides;
    const r0 = shape[i] * w, r1 = shape[(i + 1) % sides] * w;
    batch.quad(edge(a,r0*.98,.025), edge(b,r1*.98,.025), edge(b,r1+.35,.025), edge(a,r0+.35,.025), 0xd2fff8);
    batch.quad(edge(a,r0,.01), edge(b,r1,.01), edge(b,r1+.99,.01), edge(a,r0+.99,.01), 0x40d7c7);
    if (random() < .63) {
      const r = (r0 + r1) * .5 + 1.1;
      batch.quad(edge(a,r,.03), edge(b-.18,r,.03), edge(b-.18,r+.11,.03), edge(a,r+.11,.03), 0xbbfff4);
    }
    if (i < 5 && w > 3 && i !== 2) {
      // Scrub along the rim, breaking the cliff silhouette.
      for (let j = 1; j < 4; j++) {
        const [px,,pz] = edge(a+j*(b-a)*.26,.66*w,0);
        const r = .28 + random() * .43;
        batch.lathe(px, SEA+h, pz, 6, [[0,r,0x408934],[r*.48,r*.92,0x79bd29],[r*.86,r*.55,0xadce38]]);
      }
    }
  }
}

function shadow(batch, x, y, z, size) {
  batch.lathe(x+size*.35, y+.019, z, 8, [[0,size,0x549e34],[.006,size,0x549e34]],{stretch:.58});
}

export function palm(batch, x, y, z, s, lean) {
  shadow(batch,x,y,z,.62*s);
  batch.lathe(x, y, z, 6, [
    [0,.23*s,0xb36d49], [s,.17*s,0xce8c56,lean*.22], [2*s,.14*s,0xe5a976,lean*.82],
    [2.9*s,.11*s,0x7f7953,lean],
  ]);
  const point = (a, r, h) => [x + lean + s*r*cos(a), y + (2.9+h)*s, z + s*r*sin(a)];
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9, rise = i % 2 ? .63 : 0;
    const base = point(a, 0, 0), spine = point(a,.84,.49+rise*.5);
    const tip = point(a,1.74-rise*.65,-.42+rise*2);
    for (const side of [-1,1]) {
      const edge = point(a+side*.48,.9,.29+rise*.48);
      const color = rise ? 0x94cf2d : 0x48aa52;
      batch.tri(base, spine, edge, color, side > 0 ? .92 : .69);
      batch.tri(edge, spine, tip, color, side > 0 ? 1.18 : .91);
    }
  }
}

function flag(batch, x, y, z, size) {
  batch.lathe(x, y, z, 5, [[0,.036*size,0x475979],[1.5*size,.026*size]]);
  batch.tri([x,y+1.5*size,z],[x+size*1.18,y+1.28*size,z],[x,y+.94*size,z],0xff5b31);
}

export function lighthouse(batch, x, y, z) {
  const red = 0xf44837, white = 0xfffae1, iron = 0x29416a;
  shadow(batch,x,y,z,2.05);
  batch.lathe(x,y,z,14,[
    [0,1.53,iron],[.36,1.53,red],[.38,1.36,red],[1.58,1.25,white],[2.84,1.13,red],
    [4.08,1.01,white],[5.29,.89,iron],[5.55,1.29,iron],[5.81,1.28,0xffb144],
    [5.81,.74,0xffdf61],[6.95,.74,iron],[6.98,1.04,red],[7.15,1.04,red],[7.95,.073,red],
  ]);
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    batch.lathe(x+1.19*cos(a),y+5.78,z+1.19*sin(a),4,[[0,.034,iron],[.51,.034]]);
    if (i % 2 === 0) batch.lathe(x+.74*cos(a),y+5.8,z+.74*sin(a),4,[[0,.058,iron],[1.19,.058]]);
    const at = (theta, h) => [x+1.19*cos(theta),y+h,z+1.19*sin(theta)];
    const b = a + TAU / 10;
    batch.quad(at(a,6.24),at(b,6.24),at(b,6.31),at(a,6.31),iron);
  }
  for (let i = 0; i < 2; i++) {
    const h = y + 2 + i * 2.42, d = z + 1.23 - i*.22;
    batch.quad([x-.14,h,d],[x+.14,h,d],[x+.14,h+.47,d],[x-.14,h+.47,d],iron);
  }
  flag(batch,x,y+7.92,z,.77);
}

export function cottage(batch, x, y, z, s) {
  shadow(batch,x,y,z,1.35*s);
  const p = (a,b,c) => [x+a*s,y+b*s,z+c*s];
  batch.quad(p(-1,0,1), p(1,0,1), p(1,1.45,1), p(-1,1.45,1), 0xffebbe);
  batch.tri(p(-1,1.45,1),p(1,1.45,1),p(0,2.26,1),0xffdd99);
  for (const dir of [-1, 1]) {
    batch.quad(p(dir,0,1),p(dir,0,-1),p(dir,1.45,-1),p(dir,1.45,1),0xe49968);
    batch.quad(p(dir*1.25,1.3,1.19),p(dir*1.25,1.3,-1.19),p(0,2.37,-1.19),p(0,2.37,1.19),dir > 0 ? 0xcb4738 : 0xff7141);
    batch.quad(p(dir*.54-.19,.57,1.01),p(dir*.54+.19,.57,1.01),p(dir*.54+.19,1.1,1.01),p(dir*.54-.19,1.1,1.01),0x385881);
  }
  batch.quad(p(-.19,0,1.01),p(.19,0,1.01),p(.19,.83,1.01),p(-.19,.83,1.01),0xa1503b);
}

function windmill(batch, x, y, z, scene, material) {
  const wood = 0xad5443;
  shadow(batch,x,y,z,2.1);
  batch.lathe(x,y,z,12,[
    [0,1.77,0x996563],[.66,1.62,0xffefc8],[4.14,1.36,wood],
    [4.26,1.73,0xef5436],[4.56,1.73,0xf65c35],[5.97,.12,0xf65c35],
  ]);
  const blades = new Batch();
  for (let i = 0; i < 4; i++) {
    const a = i * TAU / 4;
    const p = (h,w,d=0) => [cos(a)*h-sin(a)*w,sin(a)*h+cos(a)*w,d];
    blades.quad(p(0,-.08),p(0,.08),p(3.66,.08),p(3.66,-.08),wood);
    blades.quad(p(.86,-.07),p(.86,-.41),p(3.43,-.85),p(3.43,-.07),0xfff9e6);
    blades.quad(p(3.06,-.07,.01),p(3.06,-.8,.01),p(3.22,-.82,.01),p(3.22,-.07,.01),0xf39929);
  }
  blades.lathe(0,-.24,.09,8,[[0,.25,0x9b3f3b],[.4,.25,wood],[.51,.18,wood]]);
  const sails = blades.mesh(scene,material);
  sails.position.set(x,y+4.21,z+1.85);
  return t => { sails.rotation.z = -.4*t; };
}

function suspensionBridge(batch, x, y, z) {
  for (const sign of [-1,1]) {
    const pole = x + sign * 4.46;
    batch.lathe(pole,y,z+.6,6,[[0,.12,0x9b5247],[2,.12,0x9b5247]]);
    flag(batch,pole,y+2,z+.6,.91);
  }
  const point = (i,dy,dz) => {
    const t = i / 8 - 1;
    return [x+t*4.46, y+.07+dy-.79*(1-t*t), z+dz];
  };
  for (let i = 0; i < 16; i++) {
    batch.quad(point(i,0,-.59),point(i,0,.59),point(i+1,0,.59),point(i+1,0,-.59),0xfeca7b);
    batch.quad(point(i,0,.59),point(i,-.19,.59),point(i+1,-.19,.59),point(i+1,0,.59),i%2 ? 0x965343 : 0xb5603e);
    for (const dz of [-.59,.59]) {
      batch.quad(point(i,1,dz),point(i,1.08,dz),point(i+1,1.08,dz),point(i+1,1,dz),0x623b48);
    }
    if (i%2 === 1) {
      batch.quad(point(i,0,.59),point(i,1,.59),point(i+.12,1,.59),point(i+.12,0,.59),0x9b5247);
    }
  }
}

export function skiff(batch, accent) {
  batch.lathe(0,0,0,8,[[-.12,1.38,0x293e65],[.33,1.7,accent],[.48,1.83,0xfff0d2]],{stretch:.37});
  batch.lathe(0,.46,0,5,[[0,.045,0x704e5c],[3.9,.033]]);
  batch.tri([-.07, .71, 0],[-1.45,.75,0],[-.07,3.86,0],0xfff6dd);
  batch.tri([.09,.76,0],[1.56,.7,0],[.09,3.43,0],0xfffce5);
  batch.quad([.09,1.04,.02],[1.37,1.02,.02],[1.22,1.32,.02],[.09,1.34,.02],accent);
  batch.tri([0,4.37,0],[.82,4.21,0],[0,3.98,0],accent);
}

function wake(batch) {
  batch.tri([1.27,.049,0],[1.38,.085,.21],[4.06,.02,.43],0xc5fffd);
  batch.lathe(.31, 0, .36, 7, [[0,1.84,0x078ab4],[.012,1.84,0x078ab4]],{stretch:.46});
  for (let i = 0; i < 6; i++) {
    const depth = 1.23+i*.29, w = 1.24-.19*i;
    batch.quad([w,.02,depth],[-w,.02,depth],[-w+.2,.02,depth+.12],[w+.2,.02,depth+.12],0x6bd9f7);
  }
}

export function flock(scene, material, x, y, z) {
  const bird = new Batch();
  for (let i = 0; i < 4; i++) {
    const cx = i*1.48, cy = [0,.34,1,.29][i], cz = [0,-.93,.77,.97][i];
    const p = (dx,dy,dz = 0) => [cx+dx,cy+dy,cz+dz];
    bird.tri(p(-.19,0,-.38),p(.17,.012,-.38),p(0,-.08,.49),0xfff9e9);
    for (const side of [-1,1]) {
      bird.tri(p(0,-.06),p(.42*side,.27),p(.35*side,.086),0xfffdfa);
      bird.tri(p(.42*side,.27),p(.81*side,.14),p(.35*side,.086),0x31527c);
    }
  }
  const group = bird.mesh(scene, material), vertices = group.geometry.getAttribute('position');
  vertices.setUsage(THREE.DynamicDrawUsage);
  return t => {
    group.position.set(x+sin(t*.125+x)*9,y+sin(t*.6+x)*.72,z+cos(t*.125+x)*5);
    for (let i = 0; i < 4; i++) {
      const flap = sin(t*5+x+i)*Math.max(0, sin(t*.99+x-i*2))*.5;
      for (let v = i*15+3; v < (i+1)*15; v++) {
        const hinge = Math.abs(bird.points[3*v] - i*1.48);
        vertices.setY(v, bird.points[3*v+1] + hinge*flap);
      }
    }
    vertices.needsUpdate = true;
  };
}

export function createScenery(scene) {
  let seed = 438;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const material = new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide});
  const updates = [horizon(scene)];
  scene.fog = new THREE.Fog(0xb7edfb, 22, 80);

  const clouds = new Batch();
  for (let i = -3; i < 8; i++) {
    cloud(clouds, i*36 + random()*12, 2 + random()*8, -94-random()*20, random()*.6+.72, random);
    cloud(clouds, i*34 + random()*31, -1+random()*4, -124, .55 + random()*.56, random);
  }
  const skyBand = clouds.mesh(scene, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide, fog:false}));
  updates.push((time,camera) => {
    skyBand.position.x = camera.position.x * .69 + 12 * sin(time * .015);
    skyBand.position.y = (camera.position.y - 4.6) * .69;
  });

  const ridges = new Batch();
  for (const [x,h] of [
    [-29,7],[-19,3],[-11,9],[-5,6],[14,3],[19,7],[26,4],[33,11],[41,8],[56,6],
    [61,8],[69,4],[74,2],[90,10],[97,7],[104,3],[112,9],[123,4],[130,7],[144,11],
    [150,6],[157,7],[168,3],[175,9],[183,6],[197,2],[206,8],[214,7],[219,4],
  ]) {
    mountain(ridges,x,-39-random()*7,4+random()*5,h,random);
    mountain(ridges,x+2,-33-random()*6,3+random()*3,h*.43,random);
  }
  ridges.mesh(scene, material);

  // Each landmark has its own silhouette and can be culled independently.
  for (const [x,z,r,h,kind] of [
    [-17,-23,6,4,'palms'], [17,-21,5.2,3.55,'light'],
    [43,-29,7,4.6,'town'], [68,-15,4.7,3.45,'palms'],
    [88,-31,6.2,5,'mill'], [115,-24,5.75,3.8,'town'],
    [139,-19,4.5,3.45,'palms'], [164,-28,3.8,5,'bridge'],
    [198,-21,5.2,3.55,'light'],
  ]) {
    const batch = new Batch(), y = SEA+h;
    if (kind === 'bridge') {
      island(batch,x-6,z,r,h,random);
      island(batch,x+6,z,r,h,random);
      palm(batch,x-6.93,y,z+.22,1.52,-1.17);
      cottage(batch,x+6.71,y,z,1.17);
      suspensionBridge(batch,x,y,z);
      batch.mesh(scene,material);
      continue;
    }
    island(batch,x,z,r,h,random);
    if (kind !== 'palms') island(batch,x-r*.96,z+.88,r*.35,h*.53,random);
    if (kind !== 'town') island(batch,x+r*.83,z+1.62,r*.27,h*.42,random);
    if (kind === 'light') {
      lighthouse(batch,x+.27,y,z);
      cottage(batch,x-1.78,y,z+1.03,.78);
      palm(batch,x+r*.47,y,z+.55,1.16,1.05);
      palm(batch,x-r*.6,y,z+.6,.85,-.69);
    } else if (kind === 'mill') {
      updates.push(windmill(batch,x,y,z,scene,material));
      cottage(batch,x+2.22,y,z+.49,1.03);
      palm(batch,x-r*.61,y,z+.2,.88,-.67);
    } else if (kind === 'town') {
      cottage(batch,x-1.53,y,z-.29,1.38);
      cottage(batch,x+.89,y,z+.75,1.1);
      cottage(batch,x+3.04,y,z+.25,.84);
      palm(batch,x-3.57,y,z+.53,1.47,-1.24);
      flag(batch,x+.54,y+2.37,z+.73,1.05);
    } else {
      palm(batch,x-r*.36,y,z+.42,1.3,-1.41);
      palm(batch,x+r*.18,y,z,1.76,.67);
      palm(batch,x+r*.52,y,z+1.1,1.15,1.32);
    }
    batch.mesh(scene,material);
  }

  for (const x of [-6,7,30,55,78,103,128,151,179,211]) {
    const batch = new Batch(), trail = new Batch(), z = -21-random()*7;
    skiff(batch, x % 2 ? 0xff4a3d : 0xffa217);
    wake(trail);
    const reflection = trail.mesh(scene,material), ship = batch.mesh(reflection,material);
    reflection.scale.setScalar(.71+random()*.34);
    updates.push(t => {
      ship.rotation.z = .049*sin(t*1.67+x);
      ship.position.y = .039*sin(t*2+x);
      reflection.position.set(x+1.45*cos(t*.17+x), SEA, z);
    });
  }
  for (const x of [-3,38,72,111,147,184]) {
    updates.push(flock(scene,material,x,7.7+random()*1.65,-25-random()*14));
  }
  return (time, camera) => { for (const step of updates) step(time,camera); };
}
