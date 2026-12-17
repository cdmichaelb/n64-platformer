import test from 'node:test';
import assert from 'node:assert/strict';
import { Run } from '../game/run.js';
import { bay, caveAmount, obstruction } from '../game/stage.js';
import { hollow } from '../game/hollow-stage.js';
import { frost } from '../game/frost-stage.js';
import { route as frostRoute } from './frost-route.js';
import { neon } from '../game/neon-stage.js';
import { route as neonRoute } from './neon-route.js';
import { route } from './route.js';
import { route as hollowRoute } from './hollow-route.js';

import { cinder, BREAK_AFTER, REBUILD_AFTER } from '../game/cinder-stage.js';
import { route as cinderRoute } from './cinder-route.js';

const dt = 1 / 120;
const right = { axis: 1 };

test('the Hollow doubles playable length and rings with the same checkpoint count', () => {
  assert.equal(hollow.finish, 2 * bay.finish);
  assert.equal(hollow.rings.length, 2 * bay.rings.length);
  assert.equal(hollow.flags.length, bay.flags.length);
  assert.equal(hollow.spores.length, 5);
});

test('Neon Overdrive is one quarter longer than the Hollow with three more checkpoints', () => {
  assert.equal(neon.finish, 1.25 * hollow.finish);
  assert.equal(neon.flags.length, hollow.flags.length + 3);
  assert.equal(neon.rings.length, 200);
  assert.equal(neon.boosts.length, 4);
});

test('Frostbell Pass adds 25 percent to Neon Overdrive and keeps seven safe flags', () => {
  assert.equal(frost.finish, neon.finish*1.25);
  assert.equal(frost.flags.length, neon.flags.length);
  assert.equal(frost.rings.length,250);
  for (const x of frost.flags) {
    const bank=frost.floorAt(x);
    assert.equal(bank.mat,'snow');
    assert.ok(bank.right-x >= 5);
  }
});

test('release coasts on ice, steering back brakes, and snow stops quickly', () => {
  function stop(x,axis) {
    const run=new Run(()=>{},frost);
    const floor=frost.floorAt(x);
    Object.assign(run.player,{x,y:floor.top,floor,vx:8.55});
    for(let i=0; i<180 && run.player.vx>0; i++) run.tick(dt,{axis});
    assert.ok(run.player.grounded && run.player.vx<=0);
    return run.player.x-x;
  }
  const snow=stop(0,0), ice=stop(18,0), brake=stop(18,-1);
  assert.ok(snow<.6 && ice>4.5 && ice<5);
  assert.ok(brake>snow && brake<ice*.4);
});

test('the ice route supports coasting without a manual dash', () => {
  const run=new Run(()=>{},frost);
  const drive=frostRoute();
  for(let i=0;i<75/dt && !run.player.won;i++)run.tick(dt,{...drive(run),dash:false});
  assert.ok(run.player.won);
  assert.equal(run.falls,0);
  assert.equal(run.taken.size,frost.items.length);
});

function checkRoute(stage, driver, checkpoint = null) {
  const events = [];
  const run = new Run((name, x, y, strength) => {
    assert.ok([x, y, strength].every(Number.isFinite), name);
    events.push({ name, x });
    if (name === 'return') {
      assert.equal(run.player.y, stage.floorAt(checkpoint).top);
      assert.ok(run.player.grounded && run.player.available);
      assert.equal(run.spentSpores.size, 0);
      assert.equal(run.crumbling.size, 0);
    }
    if (name === 'bloom') {
      assert.ok(!run.player.grounded && run.player.vy > 0);
      assert.ok(run.player.available && run.player.jump === 1);
    }
  }, stage);
  const splash = checkpoint === stage.flags[stage.id>=3 ? 3 : 1];
  const input = driver({ splash });
  let longestChain = 0;
  for (let i = 0; i < 110 / dt && !run.player.won; i++) {
    const action = input(run);
    // Each route includes an optional fall. At the other flags,
    // simply walk off the next ledge, then resume the route from the flag.
    const walkOff = !splash && run.checkpoint === checkpoint && run.falls === 0;
    run.tick(dt, walkOff ? right : action);
    longestChain = Math.max(longestChain, run.spentSpores.size);
  }
  assert.ok(run.player.won && run.player.grounded);
  assert.equal(run.spentSpores.size, 0);
  assert.equal(run.score,100*stage.rings.length+3*2500+run.timeBonus);
  const time = run.clock;
  run.tick(dt, { ...right, jump: true });
  assert.equal(run.clock, time);
  const locations = name => events.filter(e => e.name === name).map(e => e.x);
  assert.equal(locations('win').length, 1);
  assert.deepEqual(locations('flag'), stage.flags);
  assert.equal(run.falls, Number(checkpoint !== null));
  assert.equal(locations('splash').length, run.falls);
  assert.deepEqual(locations('return'), checkpoint === null ? [] : [checkpoint]);
  assert.equal(run.taken.size, stage.items.length);
  assert.equal(run.rings, stage.rings.length);
  assert.equal(run.kites, 3);
  assert.equal(locations('ring').length, run.rings);
  assert.equal(locations('kite').length, run.kites);
  assert.deepEqual(locations('bloom'), stage.spores.map(s => s.x));
  assert.equal(longestChain, stage===cinder ? 2 : stage.id>=3 ? 3 : stage === hollow ? 2 : 0);
  if (!run.falls) {
    assert.equal(locations('spring').length, stage.springs.length);
    assert.equal(locations('boost').length, stage.boosts?.length ?? 0);
  }
  assert.ok(locations('dash').length > 0);
  for (const mat of new Set(stage.spans.map(s => s.mat))) {
    assert.ok(locations('step-' + mat).length > 0, mat);
    assert.ok(locations('land-' + mat).length > 0, mat);
  }
}

for (const [stage, driver] of [[bay, route], [hollow, hollowRoute], [neon, neonRoute], [frost, frostRoute], [cinder, cinderRoute]]) {
  test(stage.name + ' full collection without falling', () => checkRoute(stage, driver));
  for (const flag of stage !== bay ? stage.flags : [stage.flags[1]]) {
    test(stage.name + ' full collection after recovery at ' + flag, () => checkRoute(stage, driver, flag));
  }
}

test('a short grace period preserves the first jump after stepping off a ledge', () => {
  for (const [delay, expected] of [[5, 'jump'], [17, 'sail']]) {
    const events = [];
    const run = new Run(name => events.push(name));
    for (let i = 0; i < 180 && run.player.grounded; i++) run.tick(dt, right);
    assert.ok(!run.player.grounded);
    for (let i = 0; i < delay; i++) run.tick(dt, right);
    run.tick(dt, { ...right, jump: true, held: true });
    assert.equal(events.at(-1), expected);
  }
});

test('releasing jump early lowers the apex', () => {
  function apex(hold) {
    const run = new Run(() => {});
    let peak = 0;
    for (let i = 0; i < 120; i++) {
      run.tick(dt, { axis: 0, jump: i === 0, held: i < hold });
      peak = Math.max(peak, run.player.y);
    }
    return peak;
  }
  assert.ok(apex(24) > apex(2) + 1);
});

test('jump buffering near landing respects the double jump and single dash limits', () => {
  const events = [];
  const run = new Run(name => { if (name !== 'ring') events.push(name); });
  const tick = (jump = false, dash = false) => run.tick(dt, { axis: 0, held: true, jump, dash });
  for (let i = 0; i < 80; i++) tick(i === 0 || i === 26 || i === 32, i === 48 || i === 73);
  assert.deepEqual(events, ['jump', 'sail', 'dash']);
  assert.ok(!run.player.available);
  for (let i = 0; i < 90 && run.player.y > .65; i++) tick();
  assert.ok(!run.player.grounded);
  tick(true);
  for (let i = 0; i < 10; i++) tick();
  assert.deepEqual(events.slice(3), ['land-grass', 'jump']);
  assert.ok(run.player.available && run.player.vy > 0);
});

test('portal transitions shield the sea and leave nearby cave sources clear', () => {
  assert.deepEqual([79, 82, 85, 115, 118, 121].map(caveAmount), [0, .5, 1, 1, .5, 0]);
  assert.equal(obstruction(97, 3, 99, 2, 0), 0);
  assert.equal(obstruction(97, 3, 99, -3, 0), 1);
  assert.equal(obstruction(97, 3, 73, 2, 0), 1);
  assert.equal(obstruction(82, 3, 73, 2, 0), .5);
});

test('the two Hollow tunnels occlude exterior sounds and have separate entrances', () => {
  for (const x of [85, 216]) {
    assert.deepEqual([x, x + 4, x + 8].map(hollow.caveAmount), [0, .5, 1]);
    assert.equal(hollow.obstruction(x + 8, 3, x + 9, 3, 0), 0);
    assert.equal(hollow.obstruction(x + 8, 3, x + 9, 3, -3), 1);
    assert.equal(hollow.obstruction(x + 8, 3, x - 5, 3, 0), 1);
  }
  assert.equal(hollow.caveAmount(180), 0);
});

test('Neon Overdrive speed strips carry a runner across without manual dash', () => {
  const events = [];
  const run = new Run(name => events.push(name), neon);
  const input = neonRoute();
  for (let i=0; i<60/dt && !run.player.won; i++) {
    run.tick(dt, {...input(run), dash:false});
  }
  assert.equal(run.falls, 0);
  assert.ok(run.player.won);
  assert.equal(run.taken.size, neon.items.length);
  assert.equal(events.filter(name => name==='boost').length, 4);
  assert.ok(!events.includes('dash'));
});

test('the city tunnels block outside traffic without muffling events on the same deck', () => {
  for (const [left,right] of neon.tunnels) {
    for (const x of [left+7,right-7]) {
      assert.equal(neon.caveAmount(x), 1);
      assert.equal(neon.obstruction(x,3,x,2,0), 0);
      assert.equal(neon.obstruction(x,3,x,1,-4), 1);
    }
    assert.equal(neon.caveAmount(right+1), 0);
  }
});

test('Hard advances 20% more physics time and counts real playing seconds', () => {
  const run = new Run(()=>{},bay,true);
  const input = ()=>({axis:0});
  for (let n=0;n<60;n++) run.advance(1/60,input);
  assert.ok(Math.abs(run.clock-1.2)<1e-6);
  assert.ok(Math.abs(run.elapsed-1)<1e-6);
});

for(const [stage,routeForStage] of [[bay,route],[hollow,hollowRoute],[neon,neonRoute],[frost,frostRoute],[cinder,cinderRoute]]) {
  test(stage.name+' Hard preserves jump arcs, all pickups and recovery across frame rates',()=>{
    for(const splash of [false,true]){
      const play=(hard,hz)=>{
        const events=[];
        const run=new Run((name,x,y)=>events.push([name,x,y]),stage,hard);
        const input=routeForStage({splash});
        for(let n=0;n<hz*110 && !run.player.won;n++) run.advance(1/hz,input);
        assert.ok(run.player.won);
        assert.equal(run.taken.size,stage.items.length);
        assert.equal(run.falls,Number(splash));
        return {events,elapsed:run.elapsed,score:run.score};
      };
      const normal=play(false,60);
      for(const hz of [30,60,144]){
        if(hz!==60)assert.deepEqual(play(false,hz),normal);
        const hard=play(true,hz);
        assert.ok(hard.score>normal.score);
        assert.deepEqual(hard.events,normal.events);
        assert.equal(hard.elapsed,normal.elapsed/1.2);
      }
    }
  });
}

test('Cinderfall adds a quarter to Frostbell and keeps all seven checkpoints on solid rock',()=>{
  assert.equal(cinder.finish,frost.finish*1.25);
  assert.equal(cinder.flags.length,frost.flags.length);
  assert.equal(cinder.rings.length,320);
  assert.equal(cinder.spans.filter(s=>s.mat==='crust').length,26);
  for(const x of [...cinder.flags,...cinder.springs]) assert.equal(cinder.floorAt(x).mat,'basalt');
});

test('the shelf cracks once, falls out from under Pip and rebuilds when clear',()=>{
  for (const hard of [false,true]) {
    const events=[];
    const run=new Run(type=>events.push(type),cinder,hard);
    const p=run.player, floor=cinder.floorAt(32);
    Object.assign(p,{floor,x:32,y:floor.top});
    const idle=()=>run.tick(dt,{axis:0});
    idle();
    assert.ok(run.crumbling.has(floor));
    const start=run.elapsed;
    while(run.clock<BREAK_AFTER && p.grounded)idle();
    assert.ok(p.grounded && !run.isBroken(floor));
    idle();
    assert.ok(!p.grounded && run.isBroken(floor) && p.y<floor.top);
    assert.ok(Math.abs(run.elapsed-start-BREAK_AFTER/run.speed)<dt);
    assert.deepEqual(events.filter(e=>['crack','crumble'].includes(e)),['crack','crumble']);
    const solid=cinder.floorAt(44);
    Object.assign(p,{floor:solid,x:44,y:solid.top,vy:0,grounded:true});
    while(run.clock<REBUILD_AFTER+.05)idle();
    assert.equal(run.crumbling.size,0);
    assert.ok(!run.isBroken(floor) && p.grounded);
  }
});

test('each pickup scores once and the finish rewards faster runs at any course length',()=>{
  for (const stage of [bay,hollow,neon,frost,cinder]){
    const run=new Run(()=>{},stage);
    assert.equal(run.score,0);
    run.rings++;
    assert.equal(run.score,100);
    run.kites++;
    assert.equal(run.score,2600);
    const reference=stage.finish/8.55;
    run.clock=reference;
    assert.equal(run.timeBonus,0);
    run.player.won=true;
    assert.equal(run.score,12600);
    run.clock=reference*.9;
    assert.ok(run.score>12600);
    run.clock=reference*3;
    assert.equal(run.score,7600);
  }
});
