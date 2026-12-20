import test from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../game/run.js';
import {trackPatches} from '../game/patch-run.js';
import {createGhostStore} from '../game/ghost.js';
import {bestFor,recordWin} from '../game/progress.js';
import {bay} from '../game/stage.js';
import {hollow} from '../game/hollow-stage.js';
import {neon} from '../game/neon-stage.js';
import {frost} from '../game/frost-stage.js';
import {cinder} from '../game/cinder-stage.js';
import {cake} from '../game/cake-stage.js';
import {acts} from '../game/acts.js';
import {route} from './route.js';
import {route as hollowRoute} from './hollow-route.js';
import {route as neonRoute} from './neon-route.js';
import {route as frostRoute} from './frost-route.js';
import {route as cinderRoute} from './cinder-route.js';
import {route as cakeRoute} from './cake-route.js';
import {actRoute} from './act-route.js';

const idle=()=>({axis:0});
const act=(id,n=2)=>acts[id-9][n-1];
function profile(){
  const data=new Map();
  return {prefs:{},ghosts:createGhostStore(()=>({
    getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value),
  }))};
}

// Use actual controls, pickups, records and trails. No synthetic awards.
function attempt(stage=bay,{difficulty='normal',outfit,kite,prefs={},ghosts,onSpore}={}){
  const earned=[];
  const run=new Run((type,...args)=>{
    patches.event(type,...args);
    if(type==='win'){
      const group=run.difficulty.records;
      const previous=bestFor(group?prefs[group]:prefs,stage);
      patches.finish({...recordWin(prefs,run),previousTime:previous.time,previousScore:previous.score});
    }
  },stage,difficulty);
  run.equippedKite=kite;
  const race=ghosts?.start(run,difficulty);
  const patches=trackPatches(run,{race,outfit,onSpore,award:id=>earned.push(id)});
  return {run,earned,clear(drive=actRoute(stage)){
    run.advance(250,drive);
    assert.equal(run.player.won,true);
    return earned;
  }};
}
function pauseAt(drive,x,ticks){
  return r=>r.player.x>=x && ticks-->0?idle():drive(r);
}

test('clean runs and recoveries have different awards, with no first-time PB',()=>{
  assert.deepEqual(attempt().clear(route()),['dry-socks','net','golden-paws','perfect']);
  assert.ok(attempt(bay,{difficulty:'veryHard'}).clear(route()).includes('blink'));
  const {clear}=attempt(),drive=route();
  assert.deepEqual(clear(r=>!r.falls && r.player.x>31?{axis:1}:drive(r)),['blue','golden-paws']);
});

test('a close comeback passes the ghost after the last flag and improves both records',()=>{
  const save=profile();
  attempt(bay,save).clear(pauseAt(route(),177,10));
  const replay=attempt(bay,save);
  replay.run.advance(1,idle);
  assert.deepEqual(replay.earned,[]);
  const earned=replay.clear(pauseAt(route(),3,5));
  for(const key of ['copy','photo','comeback','yesterday','double'])assert.ok(earned.includes(key),key);
  const tie=attempt(bay,save).clear(pauseAt(route(),3,5));
  assert.deepEqual(tie,['copy','dry-socks','net','golden-paws','perfect']);
  assert.ok(attempt(bay,save).clear(pauseAt(route(),3,62*120)).includes('late'));
});

test('a recovery can beat a ghost and a five-ghost flight can win a rematch',()=>{
  const save=profile();
  attempt(bay,save).clear(route({splash:true,twice:true}));
  assert.ok(attempt(bay,save).clear(route({splash:true})).includes('odds'));
  const manor=act(9);
  attempt(manor,save).clear(actRoute(manor,{splash:true}));
  assert.ok(attempt(manor,save).clear().includes('haunted'));
});

test('idle discoveries use real seconds and a nap requires an unstarted clock',()=>{
  const {run,earned}=attempt(cake,{difficulty:'veryHard'});
  run.advance(12.1,idle);
  assert.deepEqual(earned,['quality']);
  run.advance(7,idle);
  assert.deepEqual(earned,['quality','nap']);
  const moved=attempt();
  moved.run.advance(.2,()=>({axis:1}));
  moved.run.advance(20,idle);
  assert.deepEqual(moved.earned,[]);
});

test('returning from the first Bay flag counts, pushing against the starting wall does not',()=>{
  const blocked=attempt();
  blocked.run.advance(6,()=>({axis:-1}));
  assert.deepEqual(blocked.earned,[]);
  const {run,earned}=attempt(),drive=route();
  let previous=Infinity;
  run.advance(12,r=>{
    if(!r.checkpoint)return drive(r);
    const {x}=r.player;
    const jump=[39,11.8].some(at=>previous>at && x<=at);
    previous=x;
    return {axis:-1,jump,held:true};
  });
  assert.equal(run.falls,0);
  assert.deepEqual(earned,['wrong-way']);
});

test('coasting beyond the first three ice coins requires releasing the controls',()=>{
  const {run,earned}=attempt(frost),drive=frostRoute();
  run.advance(3,r=>r.player.x>=18?idle():drive(r));
  assert.deepEqual(earned,['no-paws']);
  assert.ok(!attempt(frost).clear(frostRoute()).includes('no-paws'));
});

test('a missed landing and a cupcake collision have distinct secret rewards',()=>{
  const bayRun=attempt(),drive=route();
  bayRun.run.advance(6,r=>r.kites?idle():drive(r));
  assert.deepEqual(bayRun.earned,['meant']);
  const party=attempt(cake,{outfit:{hat:'cupcake'}}),cakeDrive=cakeRoute();
  party.run.advance(4,r=>r.player.x>20?idle():cakeDrive(r));
  assert.deepEqual(party.earned,['gale','occupational']);
});

test('spores, boosts, crumbling ledges and costume combinations work on authored routes',()=>{
  let spores=0;
  for(let visit=1;visit<=2;visit++){
    attempt(hollow,{onSpore:()=>spores++}).clear(hollowRoute());
    assert.equal(spores,visit*5);
  }
  assert.ok(attempt(neon).clear(neonRoute()).includes('afterburner'));
  const lava=attempt(cinder,{kite:10}).clear(cinderRoute());
  assert.ok(lava.includes('lava') && lava.includes('snowball'));
  assert.ok(attempt(cake,{kite:23,outfit:{hat:'cupcake'}}).clear(cakeRoute()).includes('wish'));
  assert.ok(attempt(act(10),{kite:29,outfit:{outfit:'astronaut'}}).clear().includes('ground-control'));
  assert.ok(!attempt(act(10),{kite:29}).clear().includes('ground-control'));
  const spire=act(14);
  assert.ok(attempt(spire).clear(pauseAt(actRoute(spire),1500,14*120)).includes('second'));
});

test('final flower and bee chains, a five-second flight and a dash kite are feasible',()=>{
  assert.ok(attempt(act(11)).clear().includes('flowers'));
  const picnic=act(16),earned=attempt(picnic).clear();
  for(const key of ['needle','frequent-flyer','bees'])assert.ok(earned.includes(key),key);
  const drive=actRoute(picnic),retry=attempt(picnic);
  retry.run.advance(170,r=>r.spentSpores.size===7?idle():drive(r));
  assert.ok(retry.earned.includes('kidding'));
  assert.ok(!retry.earned.includes('bees'));
});
