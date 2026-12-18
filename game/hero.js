import * as THREE from 'three';

const { PI, sin, cos, abs, min, max } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(x, b));
const side = [-1, 1];
const contact = .8, touchdown = Math.asin(contact);

// A half-turn starts on heel strike, synchronized with the physics footfall.
// During stance the boot moves backwards at world speed, then eases into flight.
function footTravel(stride) {
  const a = abs(stride);
  const stance = .58 * Math.asin(min(.6, a));
  const reach = .094 * (1 - Math.exp(-7.7 * max(0, a - .6)));
  return Math.sign(stride) * (stance + reach);
}

// Model space faces +Z. Each joint owns one mesh, including all of its small
// details. Hard-edged facets and baked colour bands keep the silhouette clear.
function joint(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  if (parent) parent.add(g);
  g.position.set(x, y, z);
  return g;
}

function sculpt(parent, material, draw) {
  const xyz = [], rgb = [];
  const color = new THREE.Color();
  const tri = (a, b, c) => {
    for (const v of [a, b, c]) {
      xyz.push(v.x, v.y, v.z);
      rgb.push(color.r, color.g, color.b);
    }
  };
  // Sections run from bottom to top, with optional forward and lateral offsets.
  function loft(paint, sections, pos = [0, 0, 0], rotation = [], n = 10) {
    const mat = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation));
    mat.setPosition(...pos);
    const rings = sections.map(([y, rx, rz, z = 0, x = 0]) =>
      Array.from({ length: n }, (_, i) => {
        const a = i * PI * 2 / n;
        return new THREE.Vector3(x + rx * sin(a), y, z + rz * cos(a)).applyMatrix4(mat);
      }));
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1], b = rings[i];
      color.set(Array.isArray(paint) ? paint[i - 1] : paint);
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        if (sections[i - 1][1]) tri(a[j], a[k], b[k]);
        if (sections[i][1]) tri(a[j], b[k], b[j]);
        if (j > 0 && j < n - 1) {
          if (i === 1 && sections[0][1]) tri(a[0], a[k], a[j]);
          if (i === rings.length - 1 && sections[i][1]) tri(b[0], b[j], b[k]);
        }
      }
    }
  }
  function oval(paint, pos, [x, y, z], rot = [], n = 8) {
    const count = n > 8 ? 6 : 4;
    const sections = Array.from({ length: count + 1 }, (_, i) => {
      const a = i * PI / count;
      const r = i && i !== count ? sin(a) : 0;
      return [-cos(a) * y, r * x, r * z];
    });
    loft(paint, sections, pos, rot, n);
  }
  draw(loft, oval);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// Both the tail and the silk streamer move in waves from root to tip.
function trailingMesh(mesh, length) {
  const geom = mesh.geometry, pos = geom.attributes.position;
  const rest = pos.array.slice();
  pos.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return (phase, rise, wave, sway) => {
    for (let i = 0; i < rest.length; i += 3) {
      const u = -rest[i + 2] / length;
      pos.array[i] = rest[i] + u * sway * sin(phase - u * 2.7);
      pos.array[i + 1] = rest[i + 1] + u * (rise + wave * sin(phase - u * 5));
    }
    pos.needsUpdate = true;
    geom.computeVertexNormals();
  };
}

const fur = 0xf67521, gold = 0xffb62e, rust = 0xb33b1a;
const cream = 0xffedc8, white = 0xffffff, ink = 0x211829;
const red = 0xff2537, crimson = 0xbd102d, teal = 0x008e9c;
const navy = 0x133354, dark = 0x15213c, leather = 0x7d3725;

export function createHero() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const part = (parent, draw) => sculpt(parent, material, draw);
  const root = joint(), turn = joint(root), tumble = joint(turn, 0, .82);
  const hips = joint(tumble, 0, -.38), torso = joint(hips);
  const head = joint(torso, 0, .68);

  part(head, (loft, oval) => {
    loft([cream, cream, fur, fur, fur, fur, fur], [
      [-.305, .132, .128, .06], [-.251, .277, .234, .038],
      [-.137, .388, .317], [-.051, .411, .34], [.102, .404, .33],
      [.236, .327, .261], [.313, .18, .158], [.338, 0, 0]
    ], undefined, [], 16);
    for (const s of side) {
      // Sweep cheek tufts outwards behind the muzzle.
      loft([cream, cream, fur], [
        [-.241, .077, .137, .052, s * .205], [-.143, .178, .205, .069, s * .259],
        [-.062, .102, .129, .028, s * .321], [.015, 0, 0, -.065, s * .47]
      ]);
      oval(cream, [s * .175, -.117, .218], [.228, .118, .123], [0, s * .48, s * .2], 12);
      oval(cream, [s * .062, -.151, .326], [.126, .119, .143], [0, s * .4, 0], 12);
    }
    // Chin, tiny smile and dark triangular nose.
    oval(cream, [0, -.22, .307], [.128, .081, .115]);
    for (const s of side) {
      oval(ink, [s * .056, -.208, .445], [.064, .012, .013], [0, s * .11, s * .225]);
    }
    loft([ink, ink], [[-.159, .021, .021], [-.11, .081, .064], [-.077, .052, .035]], [0, 0, .452]);
    oval(white, [-.022, -.089, .499], [.022, .008, .009]);

    // Leather strap, brass hinge pins and raised, sea-glass flight goggles.
    loft([leather, dark, leather], [
      [.069, .421, .342], [.084, .426, .346],
      [.153, .405, .334], [.166, .396, .328]
    ], undefined, [], 16);
    oval(leather, [0, .217, .291], [.095, .039, .037]);
    for (const s of side) {
      oval(gold, [s * .412, .128, .054], [.027, .051, .051]);
      const hinge = new THREE.Vector3(s * .182, .218, .265);
      const lens = new THREE.Euler(-.409, s * .506, 0, 'YXZ');
      const local = (x, y, z) => {
        return new THREE.Vector3(x, y, z).applyEuler(lens).add(hinge).toArray();
      };
      const angle = [PI / 2 - .409, s * .506, 0, 'YXZ'];
      loft([dark, gold, 0xffdb75, dark, 0x024775, 0x029bba, 0x35eef6], [
        [-.099, .138, .115], [-.019, .189, .148], [.022, .189, .148],
        [.042, .174, .135], [.044, .153, .114], [.067, .143, .104],
        [.093, .114, .08], [.106, .049, .038]
      ], hinge.toArray(), angle, 14);
      oval(white, local(-.055, .037, .102), [.056, .019, .008],
        [-.409, s * .506, .61, 'YXZ']);
      oval(0xbdffff, local(.073, -.015, .103), [.017, .016, .008]);
    }
  });
  const eyes = part(head, (_, oval) => {
    for (const s of side) {
      const rot = [0, s * .41, s * .045];
      oval(ink, [s * .168, 0, .303], [.065, .101, .037], rot, 12);
      oval(0x8b4830, [s * .179, -.047, .324], [.036, .024, .012], rot);
      oval(white, [s * .184 - .012, .031, .335], [.024, .028, .011], rot);
    }
  });
  const ears = side.map(s => {
    const ear = joint(head, s * .219, .2, -.076);
    part(ear, (loft) => {
      loft([rust, fur, fur, dark, dark], [
        [-.035, .116, .086], [.111, .187, .121], [.236, .143, .102],
        [.327, .091, .074], [.398, .049, .045], [.446, .01, .012]
      ]);
      loft([cream, 0xffae88, 0xff9968], [
        [.058, .079, .042, .082], [.14, .127, .043, .097],
        [.257, .067, .032, .082], [.37, 0, 0, .06]
      ]);
    });
    return ear;
  });

  part(torso, (loft, oval) => {
    oval(navy, [0, .022, 0], [.217, .14, .158], [], 12);
    loft([leather, gold, teal, teal], [
      [.049, .217, .159], [.118, .218, .171], [.137, .215, .17],
      [.285, .19, .158], [.376, .158, .141]
    ]);
    oval(cream, [0, .285, .148], [.113, .131, .044]);
    // Courier's satchel and cross-body strap.
    oval(leather, [0, .183, -.174], [.204, .155, .102]);
    oval(0xd87934, [0, .219, -.212], [.207, .105, .091]);
    oval(leather, [0, .225, .181], [.031, .204, .021], [0, 0, -.85]);
    oval(gold, [0, .219, .204], [.044, .043, .023]);
    loft([crimson, red, red], [
      [.322, .166, .153], [.362, .254, .218],
      [.433, .234, .214], [.458, .202, .184]
    ]);
    oval(crimson, [0, .39, -.205], [.13, .094, .109]);
  });
  const arms = [], legs = [], boots = [];
  for (const s of side) {
    const arm = joint(torso, s * .182, .286);
    part(arm, (loft, oval) => {
      loft([dark, gold, fur, navy, teal, teal], [
        [-.238, .074, .073, .063], [-.184, .093, .087, .034],
        [-.158, .087, .081, .02], [-.106, .066, .069],
        [-.09, .095, .092], [.009, .097, .095], [.073, .051, .061]
      ]);
      oval(navy, [0, -.246, .085], [.102, .108, .114]);
      oval(dark, [0, -.264, .115], [.103, .08, .095]);
      oval(cream, [-s * .067, -.226, .142], [.052, .062, .059]);
    });
    const leg = joint(hips, s * .117, .019);
    part(leg, (loft) => {
      loft([fur, navy, navy], [
        [-1, .067, .067], [-.47, .087, .08], [-.43, .1, .099], [0, .096, .103]
      ]);
    });
    const boot = joint(hips, s * .122);
    part(boot, (loft, oval) => {
      loft([dark, cream, red, crimson, dark, navy], [
        [-.112, .102, .167, .064], [-.078, .133, .207, .066],
        [-.039, .133, .208, .066], [.031, .128, .191, .059],
        [.068, .104, .116], [.109, .122, .115], [.133, .099, .093]
      ]);
      oval(cream, [0, .018, .187], [.107, .044, .037], [.5, 0, 0]);
      oval(gold, [s * .113, .07, .021], [.024, .038, .045]);
    });
    arms.push(arm);
    legs.push(leg);
    boots.push(boot);
  }
  const tail = part(hips, (loft) => {
    loft([rust, fur, fur, fur, fur, cream, cream, cream], [
      [0, .069, .065], [.144, .103, .09], [.263, .148, .134], [.433, .174, .18],
      [.593, .183, .197], [.714, .171, .179], [.838, .139, .142],
      [.975, .07, .073], [1.053, 0, 0, .056]
    ], undefined, [-PI / 2]);
  });
  tail.position.set(0, .016, -.095);
  const wag = trailingMesh(tail, 1.053);
  const scarf = part(torso, (loft) => {
    const bands = Array.from({ length: 20 }, (_, i) =>
      [i * .064, .028, .078 - i * .001, 0, sin(i * .4) * .05]);
    loft(bands.slice(1).map((_, i) => i === 15 ? gold : i === 17 ? cream : red),
      bands, undefined, [-PI / 2], 6);
  });
  scarf.position.set(0, .394, -.227);
  const flutter = trailingMesh(scarf, 1.216);

  let phase = touchdown, wind = 0, speed = 0, sprint = 0, spring = 0, flying = false;
  let glide = 0, flip = 1, doubleJump = false, first = true;
  const update = (dt, {time: t, vx, vy, grounded, facing, dash, jump, won, stride: gait, floor}) => {
    const ease = (value, target, rate) => target + (value - target) * Math.exp(-rate * dt);
    if (!first && grounded && flying) spring = 1;
    flying = !grounded;
    spring = ease(spring, 0, 14);
    speed = ease(speed, grounded && !won ? clamp(abs(vx) / 6) : 0, 18);
    sprint = ease(sprint, dash > 0 ? 1 : 0, dash > 0 ? 38 : 19);
    phase = gait == null ? phase + dt * abs(vx) * 1.885 : gait + touchdown;
    wind += dt * abs(vx);
    // Skating stance on ice. Relax the stride, stagger the boots and
    // spread the arms for balance as speed builds, then release on takeoff.
    const skating = grounded && floor?.mat === 'ice' && !won;
    glide = ease(glide, skating ? clamp((abs(vx)-1)/6) : 0, skating ? 13 : 27);
    const run = speed * (1 - sprint) * (1 - glide*.94);
    const yaw = won ? sin(t * 4) * .3 : facing * (1.025 + run * .13 + sprint * .21);
    turn.rotation.y = first ? yaw : ease(turn.rotation.y, yaw, 20);
    first = false;

    // Keep the feet planted through a stride and compress the pelvis on landing.
    const breath = sin(t * 3.63) * (1 - speed);
    const bob = won ? abs(sin(t * 5.8)) * .13 : run * (.015 + .04 * cos(phase * 2));
    const lift = clamp(vy / 10, -1, 1);
    const hop = flying ? (1 - speed) * (1 - sprint) : 0;
    hips.position.y = -.38 + bob + breath * .009 - spring * .106 + sprint * .11;
    torso.rotation.x = .265 * run + glide * (vx*facing < 0 ? .26 : .15) + .78 * sprint + hop * (.12 - lift * .096);
    torso.rotation.y = -.183 * run * sin(phase);
    scarf.rotation.x = -.94 * torso.rotation.x;
    torso.scale.y = 1 + breath * .013 - .071 * spring;
    if (jump === 2 && !doubleJump) flip = 0;
    doubleJump = jump === 2;
    flip = grounded ? 1 : min(1, flip + dt / .385);
    tumble.rotation.x = PI * 2 * (flip - sin(2 * PI * flip) / (2 * PI));
    head.rotation.x = -.76 * torso.rotation.x + breath * .034 - lift * .135 + spring * .128;
    head.rotation.y = -torso.rotation.y - (won ? 0 : facing * .19) + sin(t * 1.9) * .057;
    head.rotation.z = won ? .145 * sin(t * 5.8) : .035 * sin(t * 2.116);
    const blink = t % 3.67;
    eyes.scale.y = clamp(abs(blink - 2.95) * 15, .07, 1);
    wag(t * 5.7 + wind * .28, .22 - run * .151 - lift * .18 - sprint * .142, .094, .19 - .117 * speed);
    flutter(t * 8.1 + wind * .79, .16 - lift * .15 - sprint * .126, .103, .12);

    for (let i = 0; i < 2; i++) {
      const s = side[i], lead = s * facing;
      const stride = cos(phase) * s, swing = sin(phase) * s;
      const ear = ears[i];
      ear.rotation.z = -s * (.347 + .05 * sin(t * 5 + s) + spring * .24);
      ear.rotation.x = -.12 - .253 * run - .4 * sprint + .06 * sin(phase * 2 + s);
      ear.rotation.y = s * .31;
      const arm = arms[i];
      arm.rotation.z = s * (.297 + .056 * breath + .115 * run + glide * .97 + hop * .64 + sprint * .23);
      arm.rotation.x = .146 + .54 * glide * lead + 1.24 * stride * run + hop * (.78 * lead - .26) + .93 * sprint;
      if (won) {
        arm.rotation.z = s * (2.15 + .18 * sin(t * 11.6));
        arm.rotation.x = -.53;
      }
      const boot = boots[i], leg = legs[i];
      const curl = max(0, -swing);
      const pitch = run * (-.37 * stride + .53 * curl);
      const sole = .112 * cos(pitch) + (pitch > 0 ? .231 : -.103) * sin(pitch);
      boot.rotation.x = pitch + hop * (.49 - lead * .29) + sprint * .97;
      boot.position.z = lead * .061 * (1 - run) + run * (footTravel(stride) - .119 * curl)
        + hop * .173 * lead - sprint * .365 + glide * lead * .16;
      boot.position.y = sole - .44 + spring * .106 - breath * .009 - (won ? 0 : bob)
        + run * .105 * clamp(contact - swing, 0, .86)
        + hop * (.122 + .056 * lead) + sprint * .159;
      const dy = leg.position.y - boot.position.y;
      leg.rotation.x = -Math.atan2(boot.position.z, dy);
      leg.scale.y = Math.hypot(dy, boot.position.z);
    }
  };
  update(0, { time: 0, vx: 0, vy: 0, grounded: true, facing: 1, dash: 0, jump: 0, won: false });
  return { root, update, head, arms };
}
