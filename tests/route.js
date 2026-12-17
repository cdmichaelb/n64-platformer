// One call per simulation tick (120 Hz). No teleports or state edits.
// Each entry specifies the takeoff coordinate and how long to hold jump.
const jumps = [
  [7.1, 12], [32.4, 24], [34.5, 6], [70.6, 10],
  [93.68, 4], [99.32, 24], [101.12, 8], [104.4, 15],
  [138, 12], [156.3, 10], [167.55, 26], [169.9, 6],
];

export function route({ splash = false, listen = false, twice = false } = {}) {
  const rests = listen ? [[0, 1.8], [86, 2.25], [178.5, 1.08]] : [];
  let until = 0;
  let previous = -1;
  let hold = 0, recoveries = 0;
  return function input(run) {
    const { x, y } = run.player;
    // Allow time to get one's bearings after the first of two missed jumps.
    if (twice && run.falls > recoveries && run.wait <= 0) {
      if (++recoveries === 1) until = run.clock + 2;
    }
    if (rests.length && x >= rests[0][0]) until = run.clock + rests.shift()[1];
    if (run.clock < until) return {axis:0, held:false, jump:false, dash:false};
    const crossed = at => previous < at && x >= at;
    const takeoff = jumps.find(([at]) => crossed(at));
    // Optional falls at the same ledge, then a full recovery from the flag.
    const skip = splash && run.falls < (twice ? 2 : 1) && takeoff?.[0] === 93.68;
    const jump = Boolean(takeoff) && !skip;
    if (jump) hold = takeoff[1];
    const held = hold > 0;
    if (held) hold--;
    const dash = crossed(25);
    // Release right over the cave kite to drop back onto the stone shelf.
    const axis = x >= 102.1 && x < 104.3 && y > 1.4 ? 0 : 1;
    previous = x;
    return { axis, held, jump, dash };
  };
}
