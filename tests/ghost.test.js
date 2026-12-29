import test from 'node:test';
import assert from 'node:assert/strict';
import {Run,TICKS_PER_SECOND} from '../game/run.js';
import {createGhostStore} from '../game/ghost.js';
import {bay} from '../game/stage.js';
import {acts} from '../game/acts.js';
import {difficulties} from '../game/difficulty.js';
import {route} from './route.js';
import {actRoute} from './act-route.js';

function memory(){
  return {
    getItem(key){return this[key];},
    setItem(key,value){this[key]=value;},
    removeItem(key){delete this[key];},
  };
}
const trails=store=>Object.keys(store).filter(key=>key.startsWith('kitewake.ghost.'));
const dt=1/TICKS_PER_SECOND;
const idle=()=>({axis:0,held:true});

function attempt(store,{stage=bay,difficulty='normal',scarf,emit=()=>{},syncedBest}={}){
  const run=new Run(emit,stage,difficulty);
  const race=store.start(run,difficulty,scarf,syncedBest);
  return {run,race};
}

for(const difficulty of Object.keys(difficulties)){
  test(difficulty+' replays movement and splits from the first input through two falls',()=>{
    const storage=memory();
    const {run}=attempt(createGhostStore(()=>storage),{difficulty,scarf:'gull'});
    const drive=()=>route({splash:true,twice:true});
    run.advance(45,drive());
    assert.ok(run.player.won && run.falls===2);
    assert.ok(storage[trails(storage)[0]].length<10000);
    const {run:other,race}=attempt(createGhostStore(()=>storage),{difficulty,scarf:'sunset'});
    other.advance(5,idle);
    assert.equal(other.elapsed,0);
    assert.equal(race.pose(other),null);
    assert.ok(Math.abs(run.elapsed-race.time)<1e-9);
    const input=drive();
    let flag=0,segment=0,wait=0;
    while(!other.player.won && other.clock<50){
      other.tick(dt,input(other));
      const p=race.pose(other);
      if(other.player.won)break;
      if(other.checkpoint===bay.flags[flag])assert.equal(race.split(other,flag++),0);
      if(other.wait>0){
        if(++wait===1)assert.equal(p.opacity,1);
        if(wait===8)assert.ok(p.opacity>0 && p.opacity<1);
        if(wait>16)assert.equal(p,null);
        continue;
      }
      if(wait){
        wait=0;
        segment++;
        assert.equal(p.x,other.checkpoint);
      }
      assert.equal(p.segment,segment);
      assert.equal(p.scarf,'gull');
      const live=other.player;
      assert.ok(Math.hypot(p.x-live.x,p.y-live.y)<.03);
      assert.equal(p.grounded,live.grounded);
      assert.equal(p.facing,live.facing);
      assert.equal(p.dash>0,live.dash>0);
      assert.equal(p.jump,live.jump);
    }
    assert.equal(segment,2);
    assert.equal(flag,bay.flags.length);
    assert.equal(other.score,run.score);
    assert.equal(race.split(other),0);
    assert.equal(race.pose(other),null);
    assert.equal(race.saved,undefined,'ties preserve the original scarf');
  });
}

test('split differences use actual playing seconds, even after the ghost finishes',()=>{
  const storage=memory(),ghosts=createGhostStore(()=>storage);
  const options={difficulty:'veryHard'};
  const slow=attempt(ghosts,options);
  slow.run.advance(35,route({splash:true}));
  const fast=attempt(ghosts,options);
  fast.run.advance(35,route());
  assert.ok(fast.race.split(fast.run)<0);
  assert.ok(Math.abs(fast.race.split(fast.run)-(fast.run.elapsed-slow.run.elapsed))<1e-9);
  const late=attempt(ghosts,options);
  late.run.advance(1,route());
  late.run.advance(60,idle);
  assert.equal(late.race.pose(late.run),null);
  assert.ok(late.race.split(late.run,0)>50);
  assert.equal(late.race.saved,undefined);
  assert.equal(attempt(ghosts,options).race.target.ticks,Math.round(fast.run.raceClock/dt));
});

test('each island, act and difficulty has its own trail and reset keeps unrelated data',()=>{
  const storage=memory(),ghosts=createGhostStore(()=>storage);
  storage.setItem('kitewake.1','existing progress');
  for(const stage of [bay,...acts.flat()]){
    for(const difficulty of Object.keys(difficulties)){
      const {run,race}=attempt(ghosts,{stage,difficulty});
      assert.equal(race.target,undefined);
      run.advance(240,stage.act?actRoute(stage):route());
      assert.equal(race.saved,'local');
      const replay=attempt(ghosts,{stage,difficulty});
      assert.equal(replay.race.target.flags.length,stage.flags.length);
      assert.ok(Math.abs(replay.race.time-run.elapsed)<1e-8);
    }
  }
  assert.equal(trails(storage).length,51);
  ghosts.clear();
  assert.equal(trails(storage).length,0);
  assert.equal(storage.getItem('kitewake.1'),'existing progress');
});

test('abandoned runs and corrupt trails cannot create a ghost',()=>{
  const storage=memory(),ghosts=createGhostStore(()=>storage);
  attempt(ghosts).run.advance(12,route());
  assert.equal(trails(storage).length,0);
  attempt(ghosts).run.advance(35,route());
  const [key]=trails(storage),saved=JSON.parse(storage[key]);
  for(const raw of ['{','null',JSON.stringify({...saved,ticks:1}),JSON.stringify({...saved,flags:[]}),
    JSON.stringify({...saved,trail:'***'}),JSON.stringify({...saved,trail:saved.trail.slice(4)})]){
    storage[key]=raw;
    assert.equal(attempt(ghosts).race.target,undefined);
  }
  attempt(ghosts).run.advance(35,route());
  assert.ok(attempt(ghosts).race.target);
});

test('desktop account, guest and browser ghosts are isolated on the same machine',()=>{
  const storage=memory();
  const [first,second,guest,web]=['100','1001','guest',undefined].map(id=>createGhostStore(()=>storage,id));
  for(const ghosts of [first,second,guest,web]){
    assert.equal(attempt(ghosts).race.target,undefined);
    attempt(ghosts).run.advance(35,route());
  }
  first.clear();
  assert.equal(attempt(first).race.target,undefined);
  for(const ghosts of [second,guest,web])assert.ok(attempt(ghosts).race.target);
  web.clear();
  assert.ok(attempt(second).race.target);
});

test('desktop sync hides stale trails and only rebuilds at the synced time or faster',()=>{
  for(const difficulty of Object.keys(difficulties)){
    const storage=memory(),ghosts=createGhostStore(()=>storage,'123');
    const old=attempt(ghosts,{difficulty,scarf:'gull',syncedBest:{}});
    old.run.advance(35,route({splash:true}));
    const [key]=trails(storage),trail=storage[key];
    const other=attempt(createGhostStore(()=>memory()),{difficulty});
    other.run.advance(35,route());
    const syncedBest={time:other.run.elapsed};
    assert.ok(syncedBest.time<old.run.elapsed);
    const stale=attempt(ghosts,{difficulty,syncedBest});
    assert.equal(stale.race.target,undefined);
    assert.equal(stale.race.time,null);
    assert.equal(stale.race.split(stale.run),null);
    stale.run.advance(35,route({splash:true}));
    assert.equal(stale.race.saved,undefined);
    assert.equal(storage[key],trail);

    const tie=attempt(ghosts,{difficulty,syncedBest,scarf:'sunset'});
    tie.run.advance(35,route());
    assert.equal(tie.race.saved,'local');
    assert.equal(attempt(ghosts,{difficulty,syncedBest}).race.target.scarf,'sunset');
    const slower={time:syncedBest.time+dt/tie.run.speed};
    assert.equal(attempt(ghosts,{difficulty,syncedBest:slower}).race.target,undefined);
    const reset=attempt(ghosts,{difficulty,syncedBest:{}});
    assert.equal(reset.race.target,undefined);
    reset.run.advance(35,route({splash:true}));
    assert.equal(reset.race.saved,'local');
  }
});

test('blocked storage still supports racing, improving and resetting within a session',()=>{
  const ghosts=createGhostStore(()=>{throw new Error('Private session');});
  const first=attempt(ghosts,{scarf:'sunset'});
  first.run.advance(35,route({splash:true}));
  assert.equal(first.race.saved,'session');
  const next=attempt(ghosts,{scarf:'gull'});
  assert.equal(next.race.target.scarf,'sunset');
  next.run.advance(35,route());
  assert.equal(attempt(ghosts).race.target.scarf,'gull');
  ghosts.clear();
  assert.equal(attempt(ghosts).race.target,undefined);
});
