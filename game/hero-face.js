const {abs, max, min, sin} = Math;
const sides = [-1, 1], ink = 0x211829;

// Animate the entire eye, catchlight included, along the slope of the cheek.
// Keep the face on the rig's material so the race ghost gets the same mask.
export function createFace(part, head) {
  const eyes = sides.map(s => {
    const eye = part(head, (_, oval) => {
      oval(ink, [0, 0, 0], [.065, .101, .037], [], 12);
      oval(0x8b4830, [0, -.047, .024], [.036, .024, .012]);
      oval(0xffffff, [-.012, .031, .036], [.024, .028, .011]);
    });
    eye.name = 'Pip eye';
    eye.rotation.order = 'YXZ';
    eye.rotation.y = s * .41;
    return eye;
  });
  // Arched lids and rosy cheeks on a laugh. Leave the goggles clear.
  const laugh = part(head, (_, oval) => {
    for (const s of sides) {
      for (const d of sides) {
        oval(ink, [s * .168 + d * .031, .008, .322 - s * d * .013],
          [.05, .019, .016], [0, s * .41, -d * .56]);
      }
      oval(0xff8067, [s * .258, -.083, .307], [.059, .026, .014], [0, s * .65, 0]);
    }
  });
  laugh.name = 'Pip laugh';
  const smile = part(head, (_, oval) => {
    for (const s of sides) {
      oval(ink, [s * .056, -.208, .445], [.064, .012, .013], [0, s * .11, s * .225]);
    }
  });
  const grin = part(head, (loft, oval) => {
    loft(ink, [[-.078, 0, 0], [-.061, .057, .015], [-.024, .086, .019], [0, .097, .013]]);
    oval(0xfc657b, [0, -.053, .015], [.049, .017, .01]);
  });
  grin.name = 'Pip grin';
  grin.position.set(0, -.202, .444);
  const gasp = part(head, (_, oval) => oval(ink, [0, 0, 0], [.048, .053, .02]));
  gasp.name = 'Pip gasp';
  gasp.position.set(0, -.222, .444);

  return (t, {look, pan, check, tug, lick, mist, chase, nap},
          {facing, run, sprint, spring, lift, fall, tuck, boost, kiteAge, won, reduced}) => {
    const delight = won ? 1 : reduced ? 0 : min(1, max(0, (.57 - kiteAge) * 5));
    const focus = max(sprint, tuck, .42 * chase);
    const surprise = max(mist, fall);
    const rise = max(0, lift) * (1 - focus);
    const glance = facing * (.013 * run + .018 * sprint - .024 * pan - .016 * chase);
    // An occasional double blink. Squint into a dash and brace on impact.
    const blink = reduced ? 1 : min(1, abs(t % 3.67 - 2.95) * 15, abs(t % 7.34 - 3.2) * 17);
    const open = max(.08, min(blink, 1 - max(nap, lick, tug, spring * .75)));
    laugh.visible = delight > .55 || lick > .64;
    for (let i = 0; i < 2; i++) {
      const eye = eyes[i], s = sides[i];
      eye.visible = !laugh.visible;
      eye.position.set(s * .168 + glance, .015 * (look + rise - check) - .01 * fall, .303 - s * .42 * glance);
      eye.rotation.z = s * (.045 + .44 * focus - .2 * surprise);
      eye.scale.set(1 + .21 * surprise + .12 * rise,
        open * (1 + .16 * max(look, rise, surprise) - .57 * focus), 1);
    }
    // Open from the corners of the resting smile. Round the mouth on a
    // fast drop or a puff of cold breath, unless celebrating a catch.
    const cheer = won && !reduced ? .87 + .13 * sin(t * 11.6) : delight;
    const joy = max(cheer, boost, .55 * rise);
    gasp.visible = surprise > .35 && delight === 0;
    gasp.scale.setScalar(surprise);
    smile.visible = !gasp.visible;
    grin.visible = joy > .08 && !gasp.visible;
    grin.scale.y = joy;
  };
}
