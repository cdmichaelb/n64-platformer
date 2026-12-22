import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { Run, TICKS_PER_SECOND } from '../game/run.js';
import { difficulties } from '../game/difficulty.js';
import { canRest, idlePose } from '../game/idle.js';
import { createHero } from '../game/hero.js';

const tick=1/TICKS_PER_SECOND;
const still={axis:0};

test('Pip rests only on safe ground and with all controls released',()=>{
  const run=new Run(()=>{});
  const {player}=run;
  assert.ok(canRest(run,still));
  for(const input of [{jump:true},{held:true},{axis:-1},{dash:true}]){
    assert.equal(canRest(run,input),false);
  }
  for(const patch of [{grounded:false},{dash:.02},{vx:.001},{vy:-.01},{won:true},
    {buffer:.01},{x:7.8},{floor:null},{floor:{...player.floor,mat:'ice'}},
    {floor:{...player.floor,mat:'crust'}}]){
    assert.equal(canRest({...run,player:{...player,...patch}},still),false);
  }
  assert.equal(canRest({...run,projectile:{age:0}},still),false);
  assert.equal(canRest({...run,wait:.7},still),false);
  run.wait=.78;
  run.advance(1,()=>still);
  assert.ok(run.idleSeconds>.2 && run.idleSeconds<.23);
});

test('napping takes real seconds on every difficulty and never delays the first input',()=>{
  for(const difficulty of Object.keys(difficulties)){
    for(const input of [{axis:-1},{axis:0,jump:true,held:true},{axis:0,dash:true}]){
      const run=new Run(()=>{},undefined,difficulty);
      const fresh=new Run(()=>{},undefined,difficulty);
      for(let i=0;i<19*60;i++)run.advance(1/60,()=>still);
      assert.ok(Math.abs(run.idleSeconds-19)<1e-8);
      assert.equal(run.elapsed,0);
      run.tick(tick,input);
      fresh.tick(tick,input);
      assert.equal(run.idleSeconds,0);
      assert.equal(run.elapsed,fresh.elapsed);
      for(const key of ['x','y','vx','vy','grounded','jump','dash','facing','available']){
        assert.equal(run.player[key],fresh.player[key],key);
      }
    }
  }
});

test('ears follow the flyby, then two tugs, one island reaction and a nap',()=>{
  assert.ok(idlePose(3.4).pan<0 && idlePose(4.6).pan>0);
  assert.equal(idlePose(6.95).tug,1);
  assert.equal(idlePose(7.3).tug,0);
  assert.equal(idlePose(7.8).tug,1);
  const bay=idlePose(12.3,1),pass=idlePose(12.3,4),cake=idlePose(12.3,8);
  assert.equal(bay.pounce,1);
  assert.equal(bay.mist+bay.taste,0);
  assert.equal(pass.mist,1);
  assert.equal(pass.pounce+pass.taste,0);
  assert.equal(cake.taste,1);
  assert.equal(cake.mist+cake.pounce,0);
  assert.equal(idlePose(18).nap,1);
});

// Check the rendered joints and the actual bent tail and scarf vertices.
function snapshot(hero){
  hero.root.updateMatrixWorld(true);
  const shapes=[];
  hero.root.traverseVisible(node=>{
    if(node.isMesh)shapes.push([node.matrixWorld.toArray(),node.geometry.attributes.position.array.slice()]);
  });
  return shapes;
}

test('every gesture clears in one frame, including the curled tail and local props',()=>{
  const hero=createHero(),control=createHero();
  const run=new Run(()=>{});
  for(const pip of [hero,control])pip.setOutfit({hat:'cupcake',scarf:'gull',boots:'wing'});
  const height=()=>hero.head.getWorldPosition(new Vector3()).y;
  const standing=height();
  for(const [island,time] of [[1,4],[1,6.95],[1,12.3],[4,12.3],[8,12.02],[1,19]]){
    const pose={...run.player,time,island};
    hero.update(1,{...pose,idleSeconds:time});
    control.update(1,pose);
    assert.notEqual(hero.head.rotation.x,control.head.rotation.x);
    if(time===19)assert.ok(height()<standing-.5);
    const jump={...pose,time:time+tick,jump:1,grounded:false,vy:12};
    for(const pip of [hero,control])pip.update(tick,jump);
    assert.deepEqual(snapshot(hero),snapshot(control));
  }
});

test('reduced motion holds one quiet pose through all the gestures',()=>{
  const hero=createHero();
  const {player}=new Run(()=>{});
  let first;
  for(const [island,time] of [[1,1],[1,4],[1,7],[4,12],[8,12.2],[1,20]]){
    hero.update(1/60,{...player,time,island,idleSeconds:time,reduced:true});
    first??=snapshot(hero);
    assert.deepEqual(snapshot(hero),first);
  }
});

test('Big Head keeps the boots planted and Invisible Pip leaves only the scarf',()=>{
  const hero=createHero(),control=createHero();
  const pose={...new Run(()=>{}).player,time:1};
  for(const pip of [hero,control])pip.setOutfit({hat:'cupcake',scarf:'sunset',outfit:'astronaut',boots:'wing'});
  hero.update(tick,{...pose,bigHead:true});
  const bounds=new Box3().setFromObject(hero.root,true);
  assert.ok(bounds.max.y>3 && Math.abs(bounds.min.y)<1e-6);
  hero.update(tick,{...pose,bigHead:true,fluff:true,invisible:true,island:4,idleSeconds:12.3});
  assert.equal(snapshot(hero).length,2); // collar and streamer, no idle props
  for(const pip of [hero,control])pip.update(tick,pose);
  assert.deepEqual(snapshot(hero),snapshot(control));
});

test('Maximum Fluff trails a turn, with no added lag under reduced motion',()=>{
  for(const reduced of [false,true]){
    const hero=createHero();
    const pose={...new Run(()=>{}).player,time:1,fluff:true,reduced};
    const extent=()=>new Box3().setFromObject(hero.root,true);
    hero.update(1,pose);
    assert.ok(extent().min.x<-2.5);
    hero.update(.08,{...pose,facing:-1});
    assert.equal(extent().min.x<-1,!reduced);
    hero.update(1,{...pose,facing:-1});
    assert.ok(extent().max.x>2.5);
  }
});
