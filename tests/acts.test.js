import test from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../game/run.js';
import {difficulties} from '../game/difficulty.js';
import {haunt} from '../game/haunt-stage.js';
import {orbit} from '../game/orbit-stage.js';
import {ridge} from '../game/ridge-stage.js';
import {lantern} from '../game/lantern-stage.js';
import {reef} from '../game/reef-stage.js';
import {clock} from '../game/clock-stage.js';
import {dragon} from '../game/dragon-stage.js';
import {acts as courses} from '../game/acts.js';
import {actRoute} from './act-route.js';

function play(stage,difficulty,options={}){
  const events={flag:[],warning:[],impact:[],bloom:[],spring:[],boost:[],return:[],win:[]};
  const run=new Run((type,x)=>{
    events[type]?.push(x);
    if(type==='return'){
      assert.equal(run.player.floor,stage.floorAt(x));
      assert.ok(run.player.grounded && run.player.available);
      assert.equal(run.projectile,null);
    }
  },stage,difficulty);
  const drive=actRoute(stage,options);
  const retries=options.retryAll?[0,...stage.flags]:[];
  if(options.listen){
    run.advance(1/run.speed,drive);
    assert.equal(run.elapsed,0);
    assert.equal(run.player.x,0);
    assert.equal(run.taken.size,0);
    assert.equal(run.projectile,null);
  }
  run.advance(250,r=>{
    const input=drive(r);
    // Run off the first ledge after each restart, then replay from the flag.
    return r.checkpoint===retries[r.falls]?{axis:1}:input;
  });
  assert.ok(run.player.won && run.player.grounded);
  assert.equal(run.player.floor,stage.spans.at(-1));
  assert.equal(events.win.length,1);
  assert.deepEqual(events.flag,stage.flags);
  assert.deepEqual(events.return,options.splash?[stage.flags[3]]:retries);
  assert.equal(run.falls,events.return.length);
  assert.equal(run.hits,0);
  assert.equal(run.rings,stage.rings.length);
  assert.equal(run.kites,3);
  assert.equal(run.taken.size,stage.items.length);
  assert.deepEqual(events.bloom,stage.spores.map(s=>s.x));
  assert.equal(events.spring.length,stage.springs.length);
  assert.equal(events.boost.length,stage.boosts.length);
  if(!run.falls){
    const targets=stage.strikes.map(([,x])=>x);
    assert.deepEqual(events.warning,targets);
    assert.deepEqual(events.impact,targets);
    const limit=stage.id===16 && stage.act===1?190:180;
    assert.ok(run.elapsed<=limit/difficulties[difficulty].speed);
  }
}

for(const island of [haunt,orbit,ridge,lantern,reef,clock,dragon]){
  const midpoint=island.finish/2;
  const middle=island.flags.reduce((a,b)=>Math.abs(a-midpoint)<Math.abs(b-midpoint)?a:b);
  const landing={...island.floorAt(middle)};
  const acts=courses.find(([stage])=>stage.id===island.id);
  test(island.name+' splits at the middle flag without changing the original course',()=>{
    const [first,second]=acts;
    assert.deepEqual(acts.map(a=>a.act),[1,2]);
    assert.deepEqual(acts.map(a=>a.start),[0,middle]);
    assert.deepEqual(acts.map(a=>a.finish),[middle,island.finish-middle]);
    assert.deepEqual(island.floorAt(middle),landing);
    assert.equal(first.floorAt(middle).top,landing.top);
    assert.equal(second.floorAt(0).top,landing.top);
    assert.equal(first.rings.length+second.rings.length,island.rings.length);
    assert.deepEqual([...first.flags,middle,...second.flags.map(x=>x+middle)],island.flags);
    assert.deepEqual([...first.strikes,...second.strikes.map(([a,b])=>[a+middle,b+middle])],
      island.strikes.filter(([a,b])=>b<middle || a>middle));
    for(const stage of acts){
      assert.equal(stage.id,island.id);
      assert.equal(stage.name,island.name);
      assert.equal(stage.floorAt(-6),stage.spans[0]);
      assert.equal(stage.floorAt(stage.finish+6),stage.spans.at(-1));
      for(const item of stage.items)assert.ok(item.x>=2 && item.x<=stage.finish-2);
      for(const [trigger,x] of stage.strikes){
        assert.ok(trigger>0 && trigger<x && x<stage.finish);
        assert.ok(stage.floorAt(x));
      }
      let previous=0;
      for(const [a,b] of stage.hints){
        assert.ok(previous<=a && a<b && b<stage.finish);
        previous=b;
      }
    }
  });
}

for(const stage of courses.flat()){
  const label=stage.name+' act '+stage.act;
  for(const difficulty of Object.keys(difficulties)){
    test(label+' full collection on '+difficulty,()=>play(stage,difficulty));
  }
  test(label+' recovers from spawn and every flag',()=>play(stage,'normal',{retryAll:true}));
  test(label+' capture waits and takes one fall',()=>play(stage,'normal',{listen:true,splash:true}));
}

test('Picnic Act 2 can skip all three kites and fly the final eight bees',()=>{
  const stage=courses.at(-1)[1];
  const actions=[];
  const run=new Run(type=>{
    if(run.checkpoint===stage.flags.at(-1) && ['jump','boost','spring','bloom'].includes(type))
      actions.push(type);
  },stage);
  run.advance(200,actRoute(stage,{skipKites:true}));
  assert.ok(run.player.won);
  assert.equal(run.falls,0);
  assert.equal(run.kites,0);
  assert.deepEqual(actions,['jump','boost','spring',...Array(8).fill('bloom')]);
});
