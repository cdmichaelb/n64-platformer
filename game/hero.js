import * as THREE from 'three';
import { createClothes } from './hero-clothes.js';
import { idlePose } from './idle.js';
import { createIdleProps } from './hero-idle.js';
import { createFace } from './hero-face.js';
import { createBackpack } from './backpack.js';
import { createScarfGlint } from './scarf-glint.js';

const { PI, sin, cos, abs, min, max } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(x, b));
const side = [-1, 1];
const contact = .8, touchdown = Math.asin(contact);
const standing = idlePose(0);

// A half-turn starts on heel strike, synchronized with the physics footfall.
// During stance the boot moves backwards at world speed, then eases into flight.
function footTravel(stride) {
  const a = abs(stride);
  const stance = .58 * Math.asin(min(.6, a));
  const reach = .094 * (1 - Math.exp(-7.7 * max(0, a - .6)));
  return Math.sign(stride) * (stance + reach);
}

// Model space faces +Z. Bake the small details into the same mesh as their
// parent piece. Hard-edged facets and colour bands keep the silhouette clear.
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
  return (phase, rise, wave, sway, curl = 0) => {
    for (let i = 0; i < rest.length; i += 3) {
      const u = -rest[i + 2] / length;
      pos.array[i] = rest[i] + u * sway * sin(phase - u * 2.7);
      pos.array[i + 1] = rest[i + 1] + u * (rise + wave * sin(phase - u * 5));
      // Bend the tail along a circular arc, keeping its cross sections
      // perpendicular to the curve as Pip tucks the tip under his chin.
      if (abs(curl) > .001) {
        const radius = length / curl, a = u * curl, x = pos.array[i] + radius;
        pos.array[i] = x * cos(a) - radius;
        pos.array[i + 2] = -x * sin(a) + .12 * abs(curl) * u * u;
      } else pos.array[i + 2] = rest[i + 2];
    }
    pos.needsUpdate = true;
    geom.computeVertexNormals();
  };
}

const fur = 0xf67521, gold = 0xffb62e, rust = 0xb33b1a;
const cream = 0xffedc8, white = 0xffffff, ink = 0x211829;
const dark = 0x15213c, leather = 0x7d3725;

export function createHero() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const part = (parent, draw) => sculpt(parent, material, draw);
  const root = joint(), turn = joint(root), tumble = joint(turn, 0, .82);
  const hips = joint(tumble, 0, -.38), torso = joint(hips);
  // Keep the scarf on the moving torso even when its wearer is invisible.
  const upper = joint(torso), lower = joint(hips);
  const head = joint(upper, 0, .68);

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
    // Chin and dark triangular nose.
    oval(cream, [0, -.22, .307], [.128, .081, .115]);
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
  const face = createFace(part, head);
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

  const arms = side.map(s => joint(upper, s * .182, .286));
  const legs = side.map(s => joint(lower, s * .117, .019));
  const boots = side.map(s => joint(lower, s * .122));
  const dress = createClothes(part, trailingMesh, {head, upper, torso, arms, legs, boots});
  let clothes = dress();
  let backpack, packed = false;
  const setOutfit = equipped => {
    clothes = dress(equipped);
    packed = !!equipped?.pinned?.length;
    if (packed) backpack ??= createBackpack(part, upper);
    backpack?.(equipped?.pinned ?? []);
  };
  const tail = part(lower, (loft) => {
    loft([rust, fur, fur, fur, fur, cream, cream, cream], [
      [0, .069, .065], [.144, .103, .09], [.263, .148, .134], [.433, .174, .18],
      [.593, .183, .197], [.714, .171, .179], [.838, .139, .142],
      [.975, .07, .073], [1.053, 0, 0, .056]
    ], undefined, [-PI / 2]);
  });
  tail.position.set(0, .016, -.095);
  const wag = trailingMesh(tail, 1.053);
  const props = createIdleProps(part, root, head, arms);

  let phase = touchdown, wind = 0, speed = 0, sprint = 0, spring = 0, flying = false;
  let glide = 0, flip = 1, doubleJump = false, first = true, tailYaw = 0;
  let glint, wasReady, rechargeAge = Infinity, launchAge = Infinity, landAge = Infinity, weight = 0;
  let kiteAge = Infinity;
  function motionEvent(type, strength = 1) {
    if (type === 'kite') kiteAge = 0;
    if (type.startsWith('land-')) {
      // The simulation measures impact before zeroing downward velocity.
      weight = .46 + .98 * clamp((strength - .6) / .45);
      landAge = 0;
    }
    if (type === 'spring' || type === 'bloom') {
      launchAge = rechargeAge = 0;
      doubleJump = false;
    }
    if (type === 'dash' || type === 'boost' || type === 'sail') launchAge = Infinity;
    if (type === 'dash' || type === 'boost') wasReady = false;
  }
  function resetMotion() {
    rechargeAge = launchAge = landAge = kiteAge = Infinity;
    wasReady = undefined;
    first = true;
    phase = touchdown;
    wind = speed = sprint = spring = glide = tailYaw = 0;
    flip = 1;
    flying = doubleJump = false;
  }
  const update = (dt, {time: t, vx, vy, grounded, facing, dash, jump, won, stride: gait, floor,
                       idleSeconds = 0, island, reduced, showPack, bigHead, invisible, fluff,
                       playable = false, available}) => {
    const {scarf, flutter, earTilt} = clothes;
    upper.visible = lower.visible = !invisible;
    const quiet = reduced && idleSeconds > 0;
    if (quiet) t = 0;
    clothes.twinkle?.(reduced ? 0 : t);
    const idle = !quiet && idleSeconds > 2.7 ? idlePose(idleSeconds, island) : standing;
    const {look, pan, check, tug, taste, lick, mist, chase, pounce, nap} = idle;
    const ease = (value, target, rate) => target + (value - target) * Math.exp(-rate * dt);
    if (playable) {
      if (available && wasReady === false) rechargeAge = 0;
      wasReady = available;
      if (grounded) launchAge = Infinity;
      else landAge = Infinity;
      // Bend on impact, then release while the player is already running.
      spring = reduced ? 0 : weight * min(1, landAge * 24) * Math.exp(-16 * max(0, landAge - .042));
    } else {
      if (!first && grounded && flying) spring = 1;
      spring = ease(spring, 0, 14);
    }
    flying = !grounded;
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
    const breath = (sin(t * 3.63) * (1 - nap) + sin(idleSeconds * 2) * nap) * (1 - speed);
    const bob = won ? abs(sin(t * 5.8)) * .13 : run * (.015 + .04 * cos(phase * 2));
    const lift = clamp(vy / 10, -1, 1);
    const hop = flying ? (1 - speed) * (1 - sprint) : 0;
    if (jump === 2 && !doubleJump) flip = 0;
    doubleJump = jump === 2;
    flip = grounded || reduced ? 1 : min(1, flip + dt / .385);
    tumble.rotation.x = PI * 2 * flip - sin(2 * PI * flip);
    // Fold the boots and paws inward through the fast part of the flip.
    const tuck = playable && flip < 1 ? sin(PI * flip) ** 2 * (1 - sprint) : 0;
    const fall = playable ? hop * clamp((-vy - 1.5) / 8) : 0;
    const boost = reduced ? 0 : clamp(1 - launchAge / .33) ** 2;
    const crouch = .06 * chase + .16 * pounce + .25 * nap;
    hips.position.y = -.38 + bob + breath * .009 - spring * .106 + sprint * .11 - crouch;
    torso.rotation.x = .265 * run + glide * (vx*facing < 0 ? .26 : .15) + .78 * sprint + hop * (.12 - lift * .096);
    if (playable) torso.rotation.x += .38 * tuck - .18 * boost + .14 * spring;
    torso.rotation.x += .13 * check - .08 * tug + .23 * chase + .54 * pounce + 1.13 * nap;
    torso.rotation.y = -.183 * run * sin(phase) - facing * (.23 * pan - .32 * check + .55 * chase + .63 * nap);
    scarf.rotation.x = -.94 * torso.rotation.x + .28 * tug - .27 * nap;
    // Let the streamer sweep past oversized cheeks and over the near side of the tail.
    const sweep = !invisible && (fluff || bigHead);
    scarf.rotation.y = packed && showPack ? .86 : sweep ? turn.rotation.y * .72 : 0;
    scarf.position.z = -.227 - .07 * tug;
    // Even without a trail, a dash pulls every scarf long and taut.
    const spent = playable && !available ? 1 - sprint : 0;
    if (playable) {
      // Only dim the streamer. The rest of the outfit shares one material.
      if (scarf.material === material) scarf.material = material.clone();
      scarf.material.color.setScalar(1 - .53 * spent);
    }
    scarf.scale.z = (sweep ? 1.65 : 1) * (1 - .12 * spent) + .42 * sprint;
    torso.scale.y = 1 + breath * .013 - .071 * spring - .1 * nap;
    head.rotation.x = -.76 * torso.rotation.x + breath * .034 - lift * .135 + spring * .128;
    head.rotation.x += .36 * tuck;
    head.rotation.y = -torso.rotation.y - (won ? 0 : facing * .19) + sin(t * 1.9) * .057;
    head.rotation.z = won ? .145 * sin(t * 5.8) : .035 * sin(t * 2.116);
    head.rotation.x += -.58 * look + .24 * check + .12 * tug + .25 * taste + .08 * lick
      - .32 * mist + .58 * chase - .07 * pounce + .38 * nap;
    head.rotation.y -= facing * (1.5 * pan + .35 * check + .36 * taste + 1.5 * chase + 1.04 * nap);
    head.rotation.z += facing * (.18 * look + .16 * check + .27 * taste - .22 * chase + .33 * nap);
    // Scale around the neck so Pip's chin stays at the scarf through a stride.
    if (bigHead) head.rotation.x -= .31 * pounce + .26 * nap;
    head.scale.setScalar(bigHead ? 2.85 : 1);
    head.position.set(0, .295 * (head.scale.y - 1), 0).applyQuaternion(head.quaternion);
    head.position.y += .68;
    face(t, idle, {facing, run, sprint, spring, lift, fall, tuck, boost, kiteAge, won, reduced});
    kiteAge += dt;
    const coil = chase + nap;
    // Leave a little space between the tail and the decorated pocket.
    tail.position.y = .016 - (packed ? .062 : 0);
    // The heavy tail follows the hips at its base and bends farther at the tip.
    tailYaw = fluff && !reduced ? ease(tailYaw, turn.rotation.y, 5.5) : turn.rotation.y;
    const lag = tailYaw - turn.rotation.y;
    tail.rotation.y = lag * .5;
    tail.scale.setScalar(fluff ? 3.45 : 1);
    const rise = fluff ? .48 - run * .11 - lift * .12 - sprint * .09 - nap * .17
      : (packed ? .073 : .22) - run * .151 - lift * .18 - sprint * .142
        + .19 * chase - .31 * pounce - .17 * nap;
    wag(t * 5.7 + wind * .28, rise + .21 * fall + .17 * tuck, .094 * (1 - nap), (.19 - .117 * speed) * (1 - coil),
      lag + facing * (4.4 * coil + .32 * chase * sin(11 * idleSeconds)));
    const loose = (1 - nap * .85) * (1 - .48 * spent);
    flutter(t * 8.1 + wind * .79, .16 - lift * .15 - sprint * .09 - .42 * spent,
      (.103 - .074 * sprint) * loose, (.12 - .09 * sprint) * loose);
    if (playable) glint ??= createScarfGlint(root);
    glint?.(scarf, playable && available && !won, t, rechargeAge, reduced);
    rechargeAge += dt;
    landAge += dt;
    launchAge += dt;

    for (let i = 0; i < 2; i++) {
      const s = side[i], lead = s * facing;
      const stride = cos(phase) * s, swing = sin(phase) * s;
      const ear = ears[i];
      ear.rotation.z = -s * (earTilt + .05 * sin(t * 5 + s) + spring * .24);
      ear.rotation.x = -.12 - .253 * run - .4 * sprint + .06 * sin(phase * 2 + s);
      ear.rotation.y = s * .31;
      ear.rotation.z += s * (.24 * look - .16 * tug - .44 * nap) - facing * .45 * pan;
      ear.rotation.x += .29 * look + .31 * chase - .43 * nap;
      ear.rotation.y -= facing * .78 * pan;
      const arm = arms[i];
      arm.rotation.z = s * (.297 + .056 * breath + .115 * run + glide * .97 + hop * .64 + sprint * .23);
      arm.rotation.x = .146 + .54 * glide * lead + 1.24 * stride * run + hop * (.78 * lead - .26) + .93 * sprint;
      arm.rotation.z += s * (.58 * fall + 1.22 * boost - .72 * tuck);
      arm.rotation.x += (.23 - .59 * lead) * fall - .78 * tuck - .42 * boost;
      if (won) {
        arm.rotation.z = s * (2.15 + .18 * sin(t * 11.6));
        arm.rotation.x = -.53;
      }
      // One paw reaches the knot behind the collar, the other steadies
      // the front band. A pair of short tugs ripples down the scarf.
      const near = lead < 0;
      arm.rotation.x += (near ? 1.88 + .21 * tug : -1.31) * check - 1.18 * nap
        - .7 * chase - .73 * pounce - (near ? 1.33 * taste : 0);
      arm.rotation.z -= s * ((near ? .26 : .54) * check + .20 * nap - .28 * chase + (near ? .27 * taste : 0));
      const boot = boots[i], leg = legs[i];
      const curl = max(0, -swing);
      const pitch = run * (-.37 * stride + .53 * curl);
      const sole = .112 * cos(pitch) + (pitch > 0 ? .231 : -.103) * sin(pitch);
      boot.rotation.x = pitch + hop * (.49 - lead * .29) + sprint * .97 - .46 * tuck;
      boot.position.z = lead * .061 * (1 - run) + run * (footTravel(stride) - .119 * curl)
        + hop * .173 * lead - sprint * .365 + glide * lead * .16 + .21 * nap + .17 * tuck;
      boot.position.y = sole - .44 + spring * .106 - breath * .009 - (won ? 0 : bob)
        + run * .105 * clamp(contact - swing, 0, .86)
        + hop * (.122 + .056 * lead) + sprint * .159 + crouch + .105 * tuck + .08 * boost * lead;
      const dy = leg.position.y - boot.position.y;
      leg.rotation.x = -Math.atan2(boot.position.z, dy);
      leg.scale.y = Math.hypot(dy, boot.position.z);
    }
    props(invisible ? standing : idle, idleSeconds, facing, island, floor);
  };
  update(0, { time: 0, vx: 0, vy: 0, grounded: true, facing: 1, dash: 0, jump: 0, won: false });
  return { root, update, head, arms, boots, setOutfit, motionEvent, resetMotion };
}
