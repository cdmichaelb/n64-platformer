import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {particles} from '../game/islands.js';
import {Run} from '../game/run.js';
import {route} from './route.js';

function setup(){
  const scene=new Scene(),fx=particles(scene);
  const mesh=scene.getObjectByName('Movement bursts');
  const {attributes:{position,color},drawRange}=mesh.geometry;
  function bounds(){
    const {count}=drawRange;
    assert.ok(mesh.visible && count>0 && count<=position.count);
    const coords=position.array.subarray(0,count*3);
    assert.ok(coords.every(Number.isFinite));
    const xs=coords.filter((_,i)=>i%3===0);
    return {left:Math.min(...xs),right:Math.max(...xs)};
  }
  function tint(){return color.array.slice(0,drawRange.count*4);}
  return {fx,mesh,bounds,tint};
}

test('Bay movement cues consume the right events without changing the run',()=>{
  const {fx,mesh,bounds}=setup(),types=new Set();
  const run=new Run((type,x,y,strength)=>{
    if(fx.motionEvent(type,x,y,strength,run,false))types.add(type);
  });
  const control=new Run(()=>{}),drive=route(),plain=route();
  for(let i=0;i<1500 && !run.player.won;i++){
    run.advance(1/60,drive);
    control.advance(1/60,plain);
    fx.update(1/60);
    if(mesh.visible)bounds();
  }
  assert.ok(run.player.won);
  assert.deepEqual(run.player,control.player);
  assert.equal(run.elapsed,control.elapsed);
  assert.equal(run.score,control.score);
  assert.deepEqual(types,new Set(['jump','sail','dash','land-grass','land-wood','land-stone']));
});

test('landing feedback follows incoming material and strength, even before player.floor updates',()=>{
  const {fx,bounds,tint}=setup(),run=new Run(()=>{});
  function land(mat,strength){
    fx.clear();
    fx.motionEvent('land-'+mat,0,1,strength,run,false);
    fx.update(.1);
    return bounds().right;
  }
  assert.ok(land('sand',1.05)>land('sand',.62));
  const colors=new Set();
  for(const surface of ['grass','wood','sand','snow','ice','sponge','crust']){
    land(surface,1);
    colors.add(tint().join());
  }
  assert.equal(colors.size,7);
});

test('lift bursts are themed, expand, share bounded storage and clear on respawn or lost visibility',()=>{
  const {fx,mesh,bounds,tint}=setup(),run=new Run(()=>{});
  const lift=reduced=>fx.motionEvent('bloom',2,2,1,run,reduced);
  const colors=new Set();
  for(let id=2;id<=16;id++){
    run.stage={id};
    lift(false);
    fx.update(.02);
    const start=bounds().right;
    colors.add(tint().join());
    fx.update(.1);
    assert.ok(bounds().right>start);
    fx.clear();
    assert.ok(!mesh.visible);
  }
  assert.equal(colors.size,15);
  for(let i=0;i<30;i++)lift(false);
  fx.update(.02);
  bounds();
  fx.update(.5);
  assert.ok(!mesh.visible);
  assert.ok(lift(true));
  fx.update(.02);
  assert.ok(!mesh.visible);
  lift(false);
  fx.update(.02,false,true);
  assert.ok(!mesh.visible);
  run.cheats.apply({enabled:new Set(['invisible'])});
  assert.ok(lift(false));
  fx.update(.02);
  assert.ok(!mesh.visible);
});
