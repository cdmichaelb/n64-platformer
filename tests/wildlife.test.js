import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {Run} from '../game/run.js';
import {createWildlife} from '../game/wildlife.js';
import {bay} from '../game/stage.js';
import {hollow} from '../game/hollow-stage.js';
import {neon} from '../game/neon-stage.js';
import {frost} from '../game/frost-stage.js';
import {cinder} from '../game/cinder-stage.js';
import {desert} from '../game/desert-stage.js';
import {jungle} from '../game/jungle-stage.js';
import {cake} from '../game/cake-stage.js';
import {acts} from '../game/acts.js';

function setup(stage=bay){
  const scene=new Scene(),update=createWildlife(scene,stage);
  const run=new Run(()=>{},stage);
  const birds=()=>scene.children.filter(m=>m.visible && m.name==='Shore bird');
  const fans=()=>scene.children.filter(m=>m.visible && m.name.endsWith('spectator'));
  return {scene,run,update,birds,fans};
}

test('birds flush in sequence, travel away from Pip and return on retries',()=>{
  const {run,update,birds}=setup();
  update(0,run);
  const [a,b]=birds();
  const start=a.position.clone(),wing=a.children[0].rotation.z;
  run.player.x=start.x-3;
  update(.1,run);
  update(.4,run);
  assert.ok(a.position.x>start.x && a.position.y>1 && a.position.z<start.z);
  assert.notEqual(a.children[0].rotation.z,wing);
  assert.equal(b.position.y,0);
  run.player.x=b.position.x+1;
  const second=b.position.x;
  update(.5,run);
  update(.7,run);
  assert.ok(b.position.x<second && b.position.y>0);
  update(3,run);
  assert.equal(birds().length,0);
  run.wait=.3;
  update(3.1,run);
  run.wait=run.player.x=0;
  update(3.5,run);
  assert.deepEqual(birds()[0].position,start);
  run.player.x=start.x;
  update(3.6,run);
  update(4,run);
  update(4.1,new Run(()=>{}));
  assert.deepEqual(birds()[0].position,start);
});

test('reduced motion holds a still pose and invisible Pip does not startle birds',()=>{
  const {scene,run,update,birds}=setup();
  run.player.x=5;
  function poses(t){
    update(t,run,true);
    scene.updateMatrixWorld();
    const matrices=[];
    scene.traverseVisible(m=>matrices.push(...m.matrixWorld.elements));
    return matrices;
  }
  assert.deepEqual(poses(1),poses(5));
  run.cheats.apply({enabled:new Set(['invisible'])});
  update(6,run);
  update(7,run);
  assert.ok(birds().every(b=>b.position.y===0));
  run.cheats.apply({enabled:new Set()});
  update(7.1,run);
  update(7.3,run);
  assert.ok(birds().some(b=>b.position.y>0));
});

test('spectators turn toward passing Pip and raise both paws at the bell',()=>{
  const {run,update,fans}=setup();
  update(0,run);
  const [face,left,right]=fans()[0].children;
  assert.ok(face.rotation.y>0);
  run.player.x=-3;
  run.player.vx=-8;
  update(.4,run);
  assert.ok(face.rotation.y<0 && left.rotation.z<-1 && right.rotation.z>1);
  run.player.x=bay.finish;
  run.player.won=true;
  update(1,run);
  const atBell=fans().filter(m=>Math.abs(m.position.x-bay.finish)<2);
  assert.equal(atBell.length,2);
  for(const {children:[,l,r]} of atBell)assert.ok(l.rotation.z<-1 && r.rotation.z>1);
});

test('all acts have stable perches, a checkpoint crew and a bounded pool of finite poses',()=>{
  for(const stage of [bay,hollow,neon,frost,cinder,desert,jungle,cake,...acts.flat()]){
    const {scene,run,update,birds,fans}=setup(stage);
    const flock=new Set(),crew=new Set();
    for(let x=0;x<=stage.finish;x+=24){
      run.player.x=x;
      update(x,run,true);
      scene.updateMatrixWorld();
      scene.traverseVisible(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite),stage.name));
      for(const {position:p} of birds()){
        const span=stage.floorAt(p.x);
        assert.equal(p.y,span.top);
        assert.notEqual(span.mat,'crust');
        flock.add(p.x);
      }
      for(const {position:p} of fans())crew.add(p.x);
    }
    assert.ok(flock.size>=4 && Math.min(...flock)>3.4,stage.name);
    assert.equal(crew.size,stage.flags.length+3,stage.name);
    assert.ok(scene.children.length<=20,stage.name);
  }
});
