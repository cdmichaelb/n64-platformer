import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../game/run.js';
import {listenForRadio,loadRadio,stations} from '../game/radio.js';
import {clearProgress} from '../game/progress.js';
import {bay} from '../game/stage.js';
import {cake} from '../game/cake-stage.js';
import {frost} from '../game/frost-stage.js';
import {kiteId} from '../game/collection.js';
import {route as cakeRoute} from './cake-route.js';
import {route as frostRoute} from './frost-route.js';
import {route} from './route.js';

const wait=()=>({axis:0});
test('the brass horn is optional, off the coin line and within a single jump of the pier',()=>{
  const log={},calls=[];
  const run=new Run(()=>{});
  run.radio=listenForRadio(bay,log,id=>calls.push(id));
  assert.ok(run.radio.showHorn);
  run.advance(4,({player:p})=>({
    axis:p.x>30?0:1,held:true,jump:p.grounded && (p.x>6.85 && p.x<7 || p.x>23.7 && p.x<23.84)
  }));
  assert.equal(run.falls,0);
  assert.equal(run.radio.showHorn,false);
  assert.deepEqual(log,{brass:'found'});
  assert.deepEqual(calls,['brass']);
  assert.equal(run.score,run.rings*100);
  const race=new Run(()=>{});
  race.radio=listenForRadio(bay,{},()=>assert.fail('The normal route should miss the horn'));
  race.advance(28,route());
  assert.ok(race.player.won && race.kites===3 && race.rings===81);
});

test('a later visit gives the lighthouse story before the clock starts or across the first gap',()=>{
  for(const cross of [false,true]){
    const log={brass:'heard'},calls=[];
    const run=new Run(()=>{});
    run.radio=listenForRadio(bay,log,id=>calls.push(id));
    if(cross)run.advance(3,({player:p})=>({axis:p.x>14?0:1,jump:p.x>7 && p.x<7.1 && p.grounded,held:p.x<9}));
    run.advance(3,wait);
    assert.deepEqual(calls,[]);
    run.advance(10,wait);
    assert.deepEqual(calls,['ferry']);
    assert.equal(run.elapsed>0,cross);
    assert.equal(log.ferry,'found');
    log.ferry='heard';
    assert.equal(listenForRadio(bay,log,()=>{}),undefined);
  }
});

test('an interrupted exchange stays available and can retry at a checkpoint',()=>{
  const calls=[],log={brass:'found'};
  const run=new Run(()=>{});
  run.radio=listenForRadio(bay,log,(...args)=>calls.push(args));
  run.advance(6,wait);
  assert.deepEqual(calls,[['brass',false]]);
  const input=route({splash:true});
  run.advance(15,r=>r.falls?wait():input(r));
  run.advance(7,wait);
  assert.ok(run.falls && run.checkpoint>0);
  assert.deepEqual(calls,[['brass',false],['brass',false]]);
  assert.equal(loadRadio({radio:log},new Set()).brass,'found');
});

for(const [stage,drive] of [[frost,frostRoute],[cake,cakeRoute]]){
  test(stage.name+' unlocks both parts in order without changing the full-collection route',()=>{
    const {kite,calls:[first,last]}=stations.find(s=>s.island===stage.id);
    const log={},calls=[];
    const run=new Run((type,x,y,strength,item)=>{
      if(type==='kite')run.radio.catchKite(kiteId(stage,item));
    },stage);
    run.radio=listenForRadio(stage,log,id=>{calls.push(id);log[id]='heard';});
    run.advance(7,wait);
    assert.deepEqual(calls,[]);
    run.advance(240,drive());
    assert.deepEqual(calls,[first]);
    assert.ok(run.player.won && !run.falls && run.kites===3);
    const next=new Run(()=>{},stage,'veryHard');
    next.radio=listenForRadio(stage,log,id=>calls.push(id));
    next.advance(6,wait);
    assert.deepEqual(calls,[first,last]);
    assert.equal(next.elapsed,0);
    assert.deepEqual(loadRadio({},new Set([kite])),{[first]:'found'});
    assert.deepEqual(loadRadio({radio:log},new Set([kite])),log);
  });
}
test('invalid saves cannot skip calls and reset clears discoveries but keeps weather',()=>{
  const prefs={weather:'original',radio:{snow:'heard',brass:'x',pocket:'heard',ferry:'found',bogus:'heard'}};
  assert.deepEqual(loadRadio(prefs,new Set()),{});
  clearProgress(prefs);
  assert.deepEqual(prefs,{weather:'original'});
});
