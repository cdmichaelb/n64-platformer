import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Matrix4, Vector3 } from 'three';
import { Run } from '../game/run.js';
import { WARNING_TIME, IMPACT_TIME, updateProjectile } from '../game/hazards.js';
import { createProjectile } from '../game/projectile.js';
import { createPickups } from '../game/islands.js';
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

import { desert } from '../game/desert-stage.js';
import { route as desertRoute } from './desert-route.js';
import { cake } from '../game/cake-stage.js';
import { route as cakeRoute } from './cake-route.js';
import { jungle } from '../game/jungle-stage.js';
import { route as jungleRoute } from './jungle-route.js';

const courses=[[bay,route],[hollow,hollowRoute],[neon,neonRoute],[frost,frostRoute],
  [cinder,cinderRoute],[desert,desertRoute],[jungle,jungleRoute],[cake,cakeRoute]];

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
      assert.equal(run.projectile, null);
    }
    if (name === 'bloom') {
      assert.ok(!run.player.grounded && run.player.vy > 0);
      assert.ok(run.player.available && run.player.jump === 1);
    }
  }, stage);
  const splash = checkpoint === stage.flags[stage.id>=3 ? 3 : 1];
  const input = driver({ splash });
  let longestChain = 0;
  for (let i = 0; i < 175 / dt && !run.player.won; i++) {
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
  assert.equal(longestChain, [0,2,3,3,2,3,4,5][stage.id-1]);
  if (!run.falls) {
    assert.equal(locations('spring').length, stage.springs.length);
    assert.equal(locations('boost').length, stage.boosts?.length ?? 0);
    const targets=stage.strikes.map(([,x])=>x);
    assert.ok(targets.length>0);
    assert.deepEqual(locations('warning'),targets);
    assert.deepEqual(locations('impact'),targets);
    for (const x of targets) {
      assert.notEqual(stage.floorAt(x).mat,'crust');
      assert.ok([...stage.flags,...stage.springs,stage.finish].every(at=>Math.abs(at-x)>1.5));
    }
  }
  assert.ok(locations('dash').length > 0);
  for (const mat of new Set(stage.spans.map(s => s.mat))) {
    assert.ok(locations('step-' + mat).length > 0, mat);
    assert.ok(locations('land-' + mat).length > 0, mat);
  }
}

for (const [stage, driver] of courses) {
  test(stage.name + ' full collection without falling', () => checkRoute(stage, driver));
  for (const flag of stage !== bay ? stage.flags : [stage.flags[1]]) {
    test(stage.name + ' full collection after recovery at ' + flag, () => checkRoute(stage, driver, flag));
  }
}

test('guide coins disappear on contact without scoring twice, and skipped guides clear at the next flag',()=>{
  let rings=0;
  const run=new Run(name=>{if(name==='ring') rings++;});
  assert.equal(run.guideCoins.size,0);
  // Walk off the first ledge twice. Only the four ground coins have been paid.
  const ground=new Set(bay.items.slice(0,4));
  function walkOff() {
    const before=run.falls;
    for(let i=0;i<3/dt && (run.falls===before || run.wait>0);i++) run.tick(dt,right);
    assert.equal(run.player.x,0);
    assert.deepEqual(run.guideCoins,ground);
  }
  walkOff();
  for(let i=0;i<2/dt && run.player.x<8;i++) run.tick(dt,right);
  assert.equal(run.guideCoins.size,0);
  assert.deepEqual(run.taken,ground);
  assert.deepEqual([rings,run.rings,run.kites,run.score],[4,4,0,400]);
  walkOff();
  // Jump over the first guides and take the untouched coins on the normal route.
  const drive=route();
  run.tick(dt,{...right,jump:true,held:true});
  for(let i=0;i<8/dt && run.player.x<46;i++) run.tick(dt,run.player.x<5?{...right,held:true}:drive(run));
  assert.ok(run.guideCoins.size>0 && run.taken.has(bay.items[4]));
  for(let i=0;i<1/dt && !run.checkpoint;i++) run.tick(dt,right);
  assert.equal(run.checkpoint,bay.flags[0]);
  assert.equal(run.guideCoins.size,0);
});

test('a shorter retry rebuilds the guide trail only up to the new fall and excludes the cave kite',()=>{
  const run=new Run(()=>{}), drive=route();
  // Take the kite, miss the exit, then miss the first jump on the retry.
  for(let attempt=1;attempt<=2;attempt++){
    for(let i=0;i<16/dt && run.falls<attempt;i++)
      run.tick(dt,attempt===1 && run.player.x<104 ? drive(run) : right);
    const end=run.player.x;
    for(let i=0;i<1/dt && run.wait>0;i++) run.tick(dt,right);
    assert.equal(run.player.x,bay.flags[1]);
    assert.equal(run.kites,2);
    assert.equal(run.guideCoins.size,attempt===1?7:4);
    for(const coin of run.guideCoins)
      assert.ok(coin.kind==='ring' && run.taken.has(coin) && coin.x>run.checkpoint && coin.x<=end);
  }
});

test('a guide trail excludes a coin exactly on the flag and includes one at the death position',()=>{
  const run=new Run(()=>{});
  const [atFlag,atDeath,ahead]=bay.items;
  run.taken=new Set([atFlag,atDeath,ahead]);
  run.checkpoint=atFlag.x;
  run.player.x=atDeath.x;
  run.wait=dt;
  run.tick(dt,right);
  assert.equal(run.guideCoins.size,1);
  assert.ok(run.guideCoins.has(atDeath));
});

test('the retry trail draws translucent blue rings at the original pickups and resets on restart',()=>{
  const scene=new Group(), draw=createPickups(scene,bay.items);
  const run=new Run(()=>{});
  const [first,second]=bay.items;
  run.taken.add(first);
  run.guideCoins.add(first);
  draw(0,run);
  const trail=scene.children.find(obj=>obj.isInstancedMesh && obj.visible);
  assert.equal(trail.count,1);
  assert.ok(trail.material.transparent && trail.material.opacity>0 && trail.material.opacity<1);
  const tint=trail.geometry.attributes.color;
  assert.ok(tint.getZ(0)>tint.getX(0));
  const goldAt=x=>scene.children.some(obj=>obj.isMesh && obj.visible && obj.position.x===x);
  const pose=new Matrix4();
  trail.getMatrixAt(0,pose);
  const position=new Vector3().setFromMatrixPosition(pose);
  assert.ok(Math.abs(position.x-first.x)<1e-6 && Math.abs(position.y-first.y)<.1);
  assert.ok(!goldAt(first.x) && goldAt(second.x));
  draw(0,new Run(()=>{}));
  assert.ok(!trail.visible && goldAt(first.x));
});

test('each stage shows its own falling object over the shared warning target',()=>{
  const parent=new Group(), draw=createProjectile(parent);
  const names=['coconut','spore drop','pulse bomb','snowball','meteor','scarab','coconut','cupcake'];
  const render=(run,reduced)=>{
    draw(run,reduced);
    const nodes=[];
    parent.traverseVisible(node=>nodes.push(node));
    return nodes;
  };
  for(const reduced of [false,true]) for(const [stage] of courses) {
    const run=new Run(()=>{},stage), [trigger,x]=stage.strikes[0];
    run.player.x=trigger;
    updateProjectile(run,trigger-1,dt);
    const markers=render(run,reduced).filter(n=>n.isMesh);
    assert.equal(markers.length,2); // Target and pin only.
    updateProjectile(run,trigger,IMPACT_TIME-dt);
    const falling=render(run,reduced);
    assert.equal(markers.filter(n=>falling.includes(n)).length,1); // Pin clears on approach.
    const models=falling.filter(n=>names.includes(n.name));
    assert.deepEqual(models.map(n=>n.name),[names[stage.id-1]]);
    assert.equal(models[0].name,stage.hazard);
    const position=models[0].getWorldPosition(new Vector3());
    assert.ok(position.distanceTo(new Vector3(x,run.projectile.y,0))<1e-6);
    assert.ok(falling.some(n=>n.isMesh && !markers.includes(n)));
    updateProjectile(run,trigger,2*dt);
    assert.ok(!render(run,reduced).some(n=>n.isMesh));
  }
});

test('a coconut warns, falls, hits once and resets at the flag with pickups intact',()=>{
  for (const hard of [false,true]) {
    const events=[];
    const run=new Run((name,x)=>events.push([name,x]),bay,hard);
    const drive=route(), flag=bay.flags[0], [,target]=bay.strikes[1];
    const p=run.player;
    for (let i=0;i<8/dt && run.checkpoint!==flag;i++) run.tick(dt,drive(run));
    assert.equal(run.checkpoint,flag);
    events.length=0;
    const idle={axis:0};
    for (let i=0;i<2/dt;i++) run.tick(dt,idle);
    assert.equal(run.projectile,null);
    // Stop under the next marker. No hit until the coconut reaches Pip.
    let lastY=Infinity;
    for (let i=0;i<2/dt && !run.falls;i++) {
      run.tick(dt,p.x<target-.5 ? right : idle);
      const shot=run.projectile;
      if (!shot) continue;
      assert.equal(shot.x,target);
      if (shot.age<WARNING_TIME) assert.equal(shot.y,null);
      else {
        assert.ok(shot.y<lastY && shot.y>shot.top && shot.age<IMPACT_TIME);
        lastY=shot.y;
      }
    }
    assert.ok(Number.isFinite(lastY) && p.grounded && run.wait>0);
    assert.equal(run.falls,1);
    assert.equal(run.hits,1);
    assert.equal(run.projectile,null);
    const pickups=[...run.taken];
    for (let i=0;i<1/dt && run.wait>0;i++) run.tick(dt,idle);
    assert.equal(p.x,flag);
    assert.deepEqual([...run.taken],pickups);
    assert.deepEqual(run.guideCoins,new Set(pickups.filter(item=>item.x>flag && item.x<=target)));
    // Cross at speed on retry and let the same coconut hit the ground.
    for (let i=0;i<1.4/dt;i++) run.tick(dt,right);
    assert.equal(run.guideCoins.size,0);
    assert.equal(run.falls,1);
    assert.equal(run.projectile,null);
    assert.deepEqual(events.filter(([e])=>['warning','hit','splash','return','impact'].includes(e)),
      [['warning',target],['hit',target],['return',flag],['warning',target],['impact',target]]);
  }
});

test('jumping into a falling coconut hits Pip before it reaches the platform',()=>{
  const drive=route(), [,target]=bay.strikes[0];
  let hitY;
  const run=new Run((name,x,y)=>{if(name==='hit')hitY=y;});
  for(let i=0;i<4/dt && !run.falls;i++) {
    const jump=run.projectile?.age>.86 && run.player.grounded;
    run.tick(dt,run.player.x<target-.5 ? drive(run) : {axis:0,jump,held:true});
  }
  assert.equal(run.falls,1);
  assert.ok(!run.player.grounded && hitY>bay.floorAt(target).top+3);
});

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

for(const [stage,routeForStage] of courses) {
  test(stage.name+' Hard preserves jump arcs, all pickups and recovery across frame rates',()=>{
    for(const splash of [false,true]){
      const play=(hard,hz)=>{
        const events=[];
        const run=new Run((name,x,y)=>events.push([name,x,y]),stage,hard);
        const input=routeForStage({splash});
        for(let n=0;n<hz*175 && !run.player.won;n++) run.advance(1/hz,input);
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

test('Confetti Cake links rainbow strips to a five-balloon finish',()=>{
  assert.equal(cake.finish,jungle.finish*1.25);
  assert.equal(cake.rings.length,625);
  assert.equal(cake.strikes.length,52);
  assert.equal(cake.flags.length,14);
  assert.equal(cake.springs.length,11);
  assert.equal(cake.spores.length,26);
  assert.equal(cake.boosts.length,14);
  const actions=[], drive=cakeRoute();
  const run=new Run((type,x)=>{
    if(['boost','bloom','dash','spring'].includes(type))actions.push(type);
  },cake);
  for(let i=0;i<175/dt && !run.player.won;i++)run.tick(dt,drive(run));
  assert.ok(run.player.won);
  assert.equal(actions.filter(a=>a==='dash').length,5);
  assert.deepEqual(actions.slice(-6),['boost','bloom','bloom','bloom','bloom','bloom']);
  for(const x of cake.boosts){
    assert.equal(cake.floorAt(x).mat,'sponge');
    assert.ok(cake.strikes.every(([,target])=>Math.abs(x-target)>2.15));
  }
});

test('Canopy Falls crosses the jungle on water jets, springs and four airborne dashes',()=>{
  assert.equal(jungle.finish,desert.finish*1.25);
  assert.equal(jungle.rings.length,500);
  assert.equal(jungle.flags.length,11);
  assert.equal(jungle.strikes.length,36);
  assert.equal(jungle.spores.length,24);
  assert.equal(jungle.springs.length,10);
  assert.ok(jungle.flags.every(x=>jungle.floorAt(x).mat==='temple'));
  const drive=jungleRoute(),dashes=[];
  const run=new Run((event,x)=>{if(event==='dash')dashes.push(x);},jungle);
  while(!run.player.won && run.clock<140)run.tick(dt,drive(run));
  assert.equal(dashes.length,4);
  for(const [i,edge] of [221,498,711,1051].entries()){
    assert.ok(dashes[i]>edge && dashes[i]<edge+16.4 && !jungle.floorAt(dashes[i]));
  }
});

test('a falling coconut in Canopy Falls leaves a blue trail without awarding coins twice',()=>{
  for(const hard of [false,true]) {
    const run=new Run(()=>{},jungle,hard),drive=jungleRoute();
    const [,target]=jungle.strikes[0];
    for(let i=0;i<4/dt && !run.falls;i++)
      run.tick(dt,run.player.x<target-.5?drive(run):{axis:0});
    assert.equal(run.hits,1);
    const count=run.rings,score=run.score;
    for(let i=0;i<1/dt && run.wait>0;i++)run.tick(dt,{axis:0});
    assert.equal(run.player.x,0);
    assert.equal(run.guideCoins.size,count);
    assert.ok(count>0);
    for(let i=0;i<4/dt && run.player.x<target;i++)run.tick(dt,drive(run));
    assert.equal(run.guideCoins.size,0);
    assert.equal(run.rings,count);
    assert.equal(run.score,score);
    for(let i=0;i<1/dt && run.rings===count;i++)run.tick(dt,drive(run));
    assert.equal(run.hits,1);
    assert.equal(run.score,score+100);
  }
});

test('Sunscar Sands has gradual storms, clear checkpoints and a trio of dash crossings',()=>{
  assert.equal(desert.finish,cinder.finish*1.25);
  assert.equal(desert.rings.length,400);
  assert.equal(desert.flags.length,9);
  for(const x of [0,...desert.flags,desert.finish]) {
    assert.equal(desert.stormAmount(x),0);
    assert.ok(desert.floorAt(x));
  }
  assert.equal(desert.storms.length,5);
  for(const [start,end] of desert.storms){
    const sample=x=>desert.stormAmount(x);
    assert.deepEqual([start,start+5,(start+end)/2,end-5,end].map(sample),[0,.5,1,.5,0]);
  }
  const drive=desertRoute(),dashes=[];
  const run=new Run((event,x)=>{if(event==='dash')dashes.push(x);},desert);
  while(!run.player.won && run.clock<110)run.tick(dt,drive(run));
  assert.equal(dashes.length,3);
  for(const [i,edge] of [302,569.3,838].entries()) {
    assert.ok(dashes[i]>edge && dashes[i]<edge+16.5);
  }
  assert.ok(dashes.every(x=>!desert.floorAt(x)));
});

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

test('the second kite coin trail needs a dash on the shelf and another over the lava',()=>{
  const shelf=cinder.floorAt(330);
  for(const skip of ['ground','air',null]){
    const run=new Run(()=>{},cinder);
    const drive=cinderRoute();
    const p=run.player;
    for(let i=0;i<45/dt && !run.falls && run.checkpoint<360;i++){
      const input=drive(run);
      if(p.floor===shelf && skip===(p.grounded?'ground':'air')) input.dash=false;
      run.tick(dt,input);
    }
    assert.equal(run.falls,Number(skip!==null));
    if(skip) assert.equal(p.floor,shelf);
    else assert.equal(run.checkpoint,360);
  }
});

test('the long lava gap is beyond a running double jump even with ledge grace',()=>{
  const floor=cinder.floorAt(330);
  // Start at the last fraction of the collision margin, spend the full
  // grace period running, then try every useful second-jump timing.
  for(let delay=1;delay<=150;delay++){
    const run=new Run(()=>{},cinder);
    Object.assign(run.player,{floor,x:floor.right+.159,y:floor.top,vx:8.55});
    for(let i=0;i<3/dt && !run.falls && run.player.floor===floor;i++){
      run.tick(dt,{...right,jump:i===12 || i===12+delay,held:true});
    }
    assert.equal(run.falls,1,`second jump after ${delay} ticks`);
  }
});

test('each pickup scores once and the finish rewards faster runs at any course length',()=>{
  for (const [stage] of courses){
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
