import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {courseCache} from '../game/course-cache.js';
import {frameBudget} from '../game/frame-budget.js';

test('Auto adapts to sustained drops, ignores interruptions and waits for stable recovery',()=>{
  const budget=frameBudget();
  const frames=(fps,seconds)=>{
    for(let i=0;i<fps*seconds;i++)budget.sample(1/fps);
  };
  for(let i=0;i<10;i++){
    frames(45,1);
    budget.sample(.12);
  }
  frames(60,3);
  assert.equal(budget.scale(),1);
  frames(45,2);
  assert.equal(budget.scale(),5/6);
  frames(30,6);
  assert.equal(budget.scale(),.5);
  frames(60,12);
  assert.equal(budget.scale(),.5);
  frames(60,6);
  assert.equal(budget.scale(),2/3);
  frames(120,40);
  assert.equal(budget.scale(),1);
});

test('handheld Auto keeps full resolution under a stable cap and reacts to uneven frame pacing',()=>{
  const budget=frameBudget(true);
  for(const fps of [30,40,45,50]){
    for(let i=0;i<fps*6;i++)budget.sample(1/fps+(i%2?1:-1)*.0006);
    assert.equal(budget.scale(),1);
  }
  for(let i=0;i<180;i++)budget.sample(i%2?1/30:1/60);
  assert.ok(budget.scale()<1);
  for(let i=0;i<40*55;i++)budget.sample(1/40);
  assert.equal(budget.scale(),1);
  for(let i=0;i<24*3;i++)budget.sample(1/24);
  assert.ok(budget.scale()<1);
});

test('course cache retires the least recent stage and preserves resources shared with the next scene',()=>{
  const disposed=[],material=new T.MeshBasicMaterial();
  material.addEventListener('dispose',()=>disposed.push('shared'));
  const world=courseCache(stage=>{
    const scene=new T.Scene();
    const geometry=new T.BoxGeometry();
    geometry.addEventListener('dispose',()=>disposed.push(stage));
    scene.add(new T.Mesh(geometry,material),new T.Mesh(geometry,material));
    return {scene};
  });
  const a=world(1),b=world(2);
  assert.equal(world(1),a);
  world(3);
  assert.deepEqual(disposed,[2]);
  assert.notEqual(world(2),b);
  assert.deepEqual(disposed,[2,1]);
});
