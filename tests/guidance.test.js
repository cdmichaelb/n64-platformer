import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuidance} from '../game/guidance.js';
import {Run,TICKS_PER_SECOND} from '../game/run.js';
import {bay} from '../game/stage.js';
import {hollow} from '../game/hollow-stage.js';
import {neon} from '../game/neon-stage.js';
import {frost} from '../game/frost-stage.js';
import {cinder} from '../game/cinder-stage.js';
import {desert} from '../game/desert-stage.js';
import {jungle} from '../game/jungle-stage.js';
import {cake} from '../game/cake-stage.js';
import {acts} from '../game/acts.js';
import {route} from './route.js';

const keys=['J / L','M','K'];
function setup(stage=bay,teach=stage===bay){
  const run=new Run((type,x)=>guide.event(type,x),stage);
  const guide=createGuidance(run,teach);
  return {run,guide};
}

test('a new player can read at their own pace, change bindings and finish without acknowledging anything',()=>{
  const {run,guide}=setup();
  run.advance(45,()=>({axis:0}));
  assert.equal(run.elapsed,0);
  assert.match(guide.lesson(keys),/J \/ L/);
  assert.match(guide.lesson(['Stick','A','X']),/Stick/);
  const drive=route(),lessons=new Set();
  run.advance(32,r=>{
    lessons.add(guide.lesson(keys));
    return drive(r);
  });
  const all=Array.from(lessons).join('\n');
  for(const part of ['Hold <b>M','coconut','<b>K</b> to dash','<b>M</b> again','spring','last kite','bell'])
    assert.ok(all.includes(part),part);
  assert.equal(run.kites,3);
  assert.equal(run.falls,0);
  assert.ok(run.player.won);
  const plain=new Run(()=>{});
  plain.advance(32,route());
  assert.equal(run.elapsed,plain.elapsed);
  assert.equal(run.score,plain.score);
});

test('already demonstrated actions stay learned across respawns and on later approaches',()=>{
  const {run,guide}=setup();
  for(const [x,type,word] of [[20,'dash','dash'],[28,'sail','again'],[52,'spring','spring']]){
    run.player.x=x;
    assert.ok(guide.lesson(keys).includes(word));
    guide.event(type,x);
    guide.event('return',0);
    assert.equal(guide.lesson(keys),'');
  }
  assert.equal(setup(bay,false).guide.lesson(keys),undefined);
});

test('four escalating tips on real missed jumps, then no fifth step or loss of control',()=>{
  const {run,guide}=setup();
  const messages=new Set();
  for(let n=1;n<=6;n++){
    const start=run.clock;
    while(run.falls<n && run.clock<start+3)run.tick(1/TICKS_PER_SECOND,{axis:1});
    assert.equal(run.falls,n);
    const text=guide.advice();
    if(n<=4){
      assert.match(text,/Gale/);
      messages.add(text);
    }else assert.equal(text,'');
    while(run.wait>0)run.tick(1/TICKS_PER_SECOND,{axis:0});
    assert.equal(guide.advice(),text);
  }
  assert.equal(messages.size,4);
  run.advance(30,route());
  assert.equal(run.falls,6);
  assert.ok(run.player.won);
  assert.equal(guide.advice(),'');
});

test('hazard targets and gaps have separate counts. Flags and disabling tips clear them',()=>{
  const {run,guide}=setup();
  run.wait=.78;
  guide.event('splash',10);
  const first=guide.advice();
  guide.event('hit',19);
  const strike=guide.advice();
  assert.match(strike,/red target/);
  guide.event('splash',9);
  assert.notEqual(guide.advice(),first);
  assert.match(guide.advice(),/closer to the edge/);
  guide.event('flag',47);
  assert.equal(guide.advice(),'');
  guide.event('splash',10);
  assert.equal(guide.advice(),first);
  guide.enable(false);
  guide.event('splash',9);
  assert.equal(guide.advice(),'');
  guide.enable(true);
  guide.event('splash',11);
  assert.equal(guide.advice(),first);
});

test('far-away retries leave earlier hints clear and distinguish long shelves and lift chains',()=>{
  for(const [stage,x,expected] of [
    [acts.at(-1)[1],1443,/Hold right through the lifts/],
    [cinder,335,/Jump twice, then dash/],
    [cinder,669,/lifts/],
  ]){
    const {run,guide}=setup(stage);
    run.player.x=x;
    run.player.floor=stage.floorAt(x);
    for(let i=0;i<4;i++)guide.event('splash',x+4);
    assert.match(guide.advice(),expected);
    run.player.floor=stage.floorAt(0);
    run.player.x=0;
    guide.event('return',0);
    assert.match(guide.advice(),expected);
    run.player.x=3;
    assert.equal(guide.advice(),'');
  }
});

test('all course targets and takeoffs have independent four-tip sequences',()=>{
  for(const stage of [bay,hollow,neon,frost,cinder,desert,jungle,cake,...acts.flat()]){
    const {run,guide}=setup(stage);
    run.wait=.78;
    function check(type,x){
      const messages=new Set();
      for(let i=0;i<4;i++){
        guide.event(type,x);
        const message=guide.advice();
        assert.ok(message && !messages.has(message),stage.name+' at '+x);
        messages.add(message);
      }
      guide.event(type,x);
      assert.equal(guide.advice(),'');
    }
    for(const [,x] of stage.strikes)check('hit',x);
    for(const floor of stage.spans.slice(0,-1)){
      run.player.floor=floor;
      check('splash',floor.right+2);
    }
  }
});
