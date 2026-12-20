// All of Pip's clothing rides the existing joints. The cuffs and soles use
// the same pivots in every outfit, including the original flight gear.
const { PI, sin, cos } = Math;
const side = [-1, 1];
const fur = 0xf67521, gold = 0xffb62e, cream = 0xffedc8, white = 0xffffff;
const red = 0xff2537, crimson = 0xbd102d, teal = 0x008e9c;
const navy = 0x133354, dark = 0x15213c, leather = 0x7d3725;
const royal = 0x175cec, aqua = 0x00e5dc, orange = 0xff6818, steel = 0x869ac2;

function cupcake(loft, oval) {
  // Pleated paper liner, three tiers of frosting and a cherry.
  loft([0xbd5715, 0xff9e16, 0xffd458], [
    [.3, .154, .143], [.347, .174, .162], [.465, .222, .21], [.485, .225, .214]
  ], undefined, [], 16);
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8;
    loft(0xffdf60, [[0, .012, .011], [.145, .018, .014]],
      [.169 * sin(a), .336, .157 * cos(a)], [.37, a, 0, 'YXZ'], 5);
  }
  loft([0xdf2861, 0xff5793, 0xff95ba, 0xffbdd1, 0xf34a81, 0xff7eb2, 0xffadd0, 0xff659a, 0xffbbce], [
    [.466, .195, .195], [.487, .251, .251], [.532, .269, .269], [.576, .243, .243],
    [.59, .18, .18], [.609, .214, .214], [.648, .194, .194],
    [.672, .115, .115], [.69, .139, .139], [.752, .042, .042, 0, -.025]
  ], undefined, [], 16);
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8, r = i % 2 ? .207 : .264;
    oval([aqua, cream, royal, gold, white][i % 5], [r * sin(a), i % 2 ? .624 : .535, r * cos(a)],
      [.028, .01, .011], [0, a, i % 3 ? .54 : -.43, 'YXZ'], 6);
  }
  oval(red, [-.022, .773, 0], [.089, .081, .089], [], 12);
  oval(white, [-.061, .8, .07], [.018, .012, .008]);
  loft(0x386c1c, [[0, .014, .014], [.08, .009, .009, 0, .02]],
    [-.022, .827, 0], [0, 0, -.42], 6);
  oval(0x6fd520, [.061, .863, 0], [.077, .025, .03], [0, 0, .38]);
}

function mushroom(loft, oval) {
  // Tip the brim up at the front to leave the goggles clear.
  loft([0xf6b34c, cream, 0xffefb2, crimson, red, 0xff3c31, 0xff543a, 0xff7250], [
    [.25, .223, .223], [.342, .354, .354], [.356, .516, .516],
    [.404, .565, .565], [.463, .551, .551], [.583, .479, .479],
    [.696, .347, .347], [.762, .19, .19], [.786, 0, 0]
  ], undefined, [-.11], 20);
  for (let i = 0; i < 10; i++) {
    const a = i * PI / 5, r = i % 2 ? .346 : .501;
    const size = i % 2 ? .093 : .121, y = i % 2 ? .695 : .543, z = r * cos(a);
    oval(0xfff4ce, [r * sin(a), y * cos(.11) + z * sin(.11), z * cos(.11) - y * sin(.11)],
      [size, .03, size], [-.11, a - PI / 2, i % 2 ? -.54 : -1.03], 12);
  }
  oval(cream, [0, .774, -.085], [.134, .024, .134], [-.11], 12);
}

function flightJacket(loft, oval) {
  oval(navy, [0, .022, 0], [.217, .14, .158], [], 12);
  loft([leather, gold, teal, teal], [
    [.049, .217, .159], [.118, .218, .171], [.137, .215, .17],
    [.285, .19, .158], [.376, .158, .141]
  ]);
  oval(cream, [0, .285, .148], [.113, .131, .044]);
  // Pip's satchel and cross-body strap.
  oval(leather, [0, .183, -.174], [.204, .155, .102]);
  oval(0xd87934, [0, .219, -.212], [.207, .105, .091]);
  oval(leather, [0, .225, .181], [.031, .204, .021], [0, 0, -.85]);
  oval(gold, [0, .219, .204], [.044, .043, .023]);
}

function sailor(loft, oval) {
  oval(navy, [0, .022, 0], [.217, .14, .158], [], 12);
  loft([royal, white, royal, white, royal, white], [
    [.04, .234, .18], [.10, .225, .18], [.153, .215, .177], [.205, .21, .174],
    [.252, .205, .17], [.306, .20, .168], [.365, .16, .15]
  ], undefined, [], 12);
  loft([navy, white, navy], [[.152, .158, .027], [.176, .163, .033],
    [.192, .166, .034], [.349, .183, .041]], [0, 0, -.153]);
  for (const s of side) {
    oval(navy, [s * .078, .309, .151], [.046, .13, .034], [0, 0, -s * .84]);
    for (const y of [.07, .18]) oval(gold, [s * .116, y, .15], [.024, .024, .021]);
  }
  loft([crimson, red], [[.084, 0, 0], [.138, .045, .021], [.252, .015, .017]], [0, 0, .19]);
  oval(red, [0, .251, .193], [.044, .044, .039]);
}

function astronaut(loft, oval) {
  oval(white, [0, .021, 0], [.229, .143, .174], [], 12);
  loft([navy, orange, white, white], [
    [.046, .228, .183], [.095, .235, .189], [.121, .235, .189],
    [.266, .23, .19], [.374, .172, .148]
  ]);
  // Chest controls and two oxygen tanks.
  loft([steel, navy, steel], [[.115, .11, .041], [.139, .134, .059],
    [.273, .134, .059], [.298, .11, .041]], [0, 0, .163]);
  oval(0x43ecff, [0, .23, .219], [.084, .026, .012]);
  for (const s of side) {
    oval(s < 0 ? gold : red, [s * .048, .168, .22], [.022, .022, .012]);
    loft([navy, steel, white, orange, white, steel], [
      [.048, .061, .061], [.088, .093, .093], [.128, .093, .093],
      [.224, .093, .093], [.265, .094, .094], [.302, .089, .089], [.346, .044, .044]
    ], [s * .098, 0, -.204]);
  }
}

function headset(loft) {
  for (const s of side) {
    loft([navy, white, steel, navy, aqua], [
      [0, .129, .129], [.044, .128, .128], [.099, .114, .114],
      [.115, .086, .086], [.119, .061, .061], [.124, .043, .043]
    ], [s * .379, .089, -.058], [0, 0, -s * PI / 2], 12);
  }
}

function shoe(loft, oval, s, id) {
  const rain = id === 'rain', wing = id === 'wing';
  const colors = rain ? [navy, orange, 0xffdf09, 0xffc315, 0xffdb0f, teal]
    : wing ? [royal, white, aqua, teal, gold, aqua] : [dark, cream, red, crimson, dark, navy];
  loft(colors, [
    [-.112, .102, .167, .064], [-.078, .133, .207, .066],
    [-.039, .133, .208, .066], [.031, .128, .191, .059],
    [.068, .104, .116], [rain ? .143 : .109, .122, .115], rain ? [.187, .124, .103] : [.133, .099, .093]
  ]);
  oval(rain ? 0xffef65 : cream, [0, .018, .187], [.107, .044, .037], [.5, 0, 0]);
  if (wing) {
    for (let i = 0; i < 3; i++) {
      oval(i === 1 ? 0xb9e6ff : white, [s * .169, .132 - .057 * i, -.105 + .018 * i],
        [.024, .033, .157 - .021 * i], [.52 - .194 * i, -s * .41, 0, 'YXZ']);
    }
    oval(gold, [s * .133, .07, .021], [.034, .051, .05]);
  } else {
    oval(rain ? teal : gold, [s * .113, .07, .021], [.024, .038, .045]);
  }
}

function streamer(loft, id) {
  const gull = id === 'gull', sunset = id === 'sunset';
  const bands = Array.from({ length: 20 }, (_, i) =>
    [i * .064, .028, (gull || sunset ? .105 : .078) - i * .001, 0, sin(i * .4) * .05]);
  const dyes = [0x6721bf, 0xa22ad0, 0xe831ae, 0xff406b, 0xff6736, 0xffac24, gold];
  const colors = bands.slice(1).map((_, i) => sunset ? dyes[Math.floor(i / 3)]
    : i === 15 ? gold : i === 17 ? cream : gull ? 0x0585ff : red);
  loft(colors, bands, undefined, [-PI / 2], 6);
  if (gull) {
    // Match the band's sections so both rows of raised white stitching
    // ride the exact same wave as the silk, right through a dash.
    for (const s of side) for (const start of [1, 6, 11]) {
      loft(white, [.003, .027, -.025, .027, .003].map((y, i) => {
        const band = bands[start + i];
        const tip = i === 0 || i === 4;
        return [band[0], tip ? 0 : .007, tip ? 0 : .021, y, band[4] + s * .025];
      }), undefined, [-PI / 2], 6);
    }
  }
}

export function createClothes(part, trailingMesh, {head, torso, arms, legs, boots}) {
  // Build a piece on first use. A preview can then swap freely without
  // rebuilding geometry or changing any of Pip's animated pivots.
  function slot(build) {
    const cache = new Map();
    let current;
    return id => {
      if (!cache.has(id)) {
        const meshes = [];
        function add(parent, draw) {
          const mesh = part(parent, draw);
          meshes.push(mesh);
          return mesh;
        }
        cache.set(id, {meshes, value: build(add, id)});
      }
      const next = cache.get(id);
      if (current !== next) {
        if (current) for (const mesh of current.meshes) mesh.visible = false;
        for (const mesh of next.meshes) mesh.visible = true;
        current = next;
      }
      return current.value;
    };
  }

  const wearHat = slot((add, id) => {
    if (id === 'cupcake') add(head, cupcake);
    if (id === 'mushroom') add(head, mushroom);
    // Pip's ears splay to either side of the liner or under the brim.
    return id === 'mushroom' ? 1.32 : id === 'cupcake' ? .78 : .347;
  });
  const wearBoots = slot((add, id) => {
    boots.forEach((boot, i) => add(boot, (loft, oval) => shoe(loft, oval, side[i], id)));
  });
  const wearSuit = slot((add, id) => {
    const space = id === 'astronaut', sea = id === 'sailor';
    add(torso, space ? astronaut : sea ? sailor : flightJacket);
    if (space) add(head, headset);
    const sleeve = space ? [navy, orange, white, steel, white, white]
      : sea ? [royal, white, fur, royal, white, royal] : [dark, gold, fur, navy, teal, teal];
    side.forEach((s, i) => {
      add(arms[i], (loft, oval) => {
        loft(sleeve, [
          [-.238, .074, .073, .063], [-.184, .093, .087, .034],
          [-.158, .087, .081, .02], [-.106, .066, .069],
          [-.09, .095, .092], [.009, .097, .095], [.073, .051, .061]
        ]);
        oval(space ? white : navy, [0, -.246, .085], [.102, .108, .114]);
        oval(space ? steel : dark, [0, -.264, .115], [.103, .08, .095]);
        oval(cream, [-s * .067, -.226, .142], [.052, .062, .059]);
      });
      add(legs[i], loft => {
        loft(space ? [white, steel, white] : [fur, navy, navy], [
          [-1, .067, .067], [-.47, .087, .08], [-.43, .1, .099], [0, .096, .103]
        ]);
      });
    });
  });
  const wearScarf = slot((add, id) => {
    const [knot, silk] = id === 'gull' ? [royal, 0x0585ff] : id === 'sunset' ? [0x501096, 0x9723d8] : [crimson, red];
    add(torso, (loft, oval) => {
      loft([knot, silk, silk], [
        [.322, .166, .153], [.362, .254, .218],
        [.433, .234, .214], [.458, .202, .184]
      ]);
      oval(knot, [0, .39, -.205], [.13, .094, .109]);
    });
    const scarf = add(torso, loft => streamer(loft, id));
    scarf.position.set(0, .394, -.227);
    return {scarf, flutter: trailingMesh(scarf, 1.216)};
  });
  return (equipped = {}) => {
    wearSuit(equipped.outfit);
    wearBoots(equipped.boots);
    return {...wearScarf(equipped.scarf), earTilt: wearHat(equipped.hat)};
  };
}
