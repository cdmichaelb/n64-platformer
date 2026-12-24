import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Run} from '../game/run.js';
import {createHero} from '../game/hero.js';
import {plantBed} from '../game/foliage.js';
import {createHaze} from '../game/haze.js';
import {contactShadow,waterSkims} from '../game/surface-fx.js';

function flowers(){
  const run=new Run(()=>{}),vertices=[0,-1,0];
  const bed=plantBed(vertices,run.player.floor);
  for(const x of [-.35,.35,5])bed.grow(x,()=>vertices.push(x,0,1,x,.6,1));
  const pos=new T.Float32BufferAttribute(vertices,3);
  const update=bed.bind(new T.Mesh(new T.BufferGeometry().setAttribute('position',pos)));
  return {run,pos,vertices,update};
}

test('stems bend in the direction of travel, then settle without moving the roots or terrain',()=>{
  for(const dir of [-1,1]){
    const {run,pos,vertices,update}=flowers();
    update(0,run,false);
    run.player.vx=8.55*dir;
    update(.12,run,false);
    assert.ok((pos.getX(2)+.35)*dir>.22);
    assert.ok(Math.abs(pos.getX(6)-5)<.08);
    assert.deepEqual(pos.array.slice(0,6),new Float32Array(vertices.slice(0,6)));
    run.player.vx=0;
    for(let i=1;i<61;i++)update(.12+i/60,run,false);
    assert.ok(Math.abs(pos.getX(2)+.35)<.08);
    update(1.2,run,true);
    assert.deepEqual(pos.array,new Float32Array(vertices));
    const version=pos.version;
    update(1.35,run,true);
    assert.equal(pos.version,version);
  }
});

test('landings fan the foliage out, with the same spring response at different frame rates',()=>{
  function drop(fps){
    const {run,pos,update}=flowers();
    Object.assign(run.player,{y:.1,vy:-16,grounded:false});
    update(0,run,false);
    Object.assign(run.player,{y:0,vy:0,grounded:true});
    for(let i=1;i<=fps/15;i++)update(i/fps,run,false);
    assert.ok(pos.getX(2)<-.55 && pos.getX(4)>.55);
    return pos.getX(4);
  }
  assert.ok(Math.abs(drop(30)-drop(120))<.01);
});

test('a late tap clears the first channel and leaves a wake while a high jump clears the spray',()=>{
  for(const low of [true,false]){
    const run=new Run(()=>{}),actors=new T.Group(),fx=waterSkims(actors);
    const foam=actors.getObjectByName('Skim ripples'),drops=actors.getObjectByName('Skim spray');
    let crossed=false,seen=false;
    for(let i=0;i<120;i++){
      run.advance(1/60,({player:p})=>{
        const jump=!crossed && p.x>=(low?8.04:6.9);
        crossed||=jump;
        return {axis:1,jump,held:!low};
      });
      fx.update(1/60,run,run.stage.floorAt(run.player.x),false);
      if(foam.visible){
        seen=true;
        assert.ok(foam.count<=4 && drops.count<=64);
        assert.ok(drops.instanceMatrix.array.every(Number.isFinite));
        const origin=foam.instanceMatrix.array[12];
        assert.ok(origin>8 && origin<11.1);
      }
    }
    assert.ok(run.player.grounded && run.player.x>11.1 && !run.falls);
    assert.equal(seen,low);
    assert.ok(!foam.visible && !drops.visible);
  }
});

test('skims stay above open water and clear on retries, invisibility or reduced motion',()=>{
  const run=new Run(()=>{}),actors=new T.Group(),fx=waterSkims(actors);
  const visible=()=>actors.children.some(m=>m.visible);
  Object.assign(run.player,{x:9,y:0,vx:11,grounded:false});
  for(let id=1;id<=16;id++){
    run.stage={id};
    fx.update(.05,run,null,false);
    assert.equal(visible(),[1,2,7,11,12].includes(id));
    fx.clear();
    assert.ok(!visible());
  }
  run.stage={id:1};
  fx.update(.05,run,run.player.floor,false);
  assert.ok(!visible());
  fx.update(.05,run,null,false);
  assert.ok(visible());
  fx.update(.05,run,null,true);
  assert.ok(!visible());
  run.wait=.5;
  fx.update(.05,run,null,false);
  assert.ok(!visible());
});

test('landing shadow tracks both boots, clips at ledges and respects the optional invisible guide',()=>{
  const run=new Run(()=>{}),actors=new T.Group(),hero=createHero();
  const draw=contactShadow(actors,hero.boots),patch=actors.children[0];
  const {edges,leftBoot,rightBoot,height}=patch.material.uniforms;
  const p=run.player;
  p.x=7.95;
  hero.root.position.x=p.x;
  draw(run,p.floor,false);
  assert.ok(patch.visible && Math.abs(edges.value.y-.05)<.001);
  assert.notEqual(leftBoot.value.x,rightBoot.value.x);
  assert.ok(Math.abs(leftBoot.value.y)<.04);
  p.y=5;
  draw(run,p.floor,false);
  assert.ok(height.value>.8 && leftBoot.value.y>.5);
  draw(run,null,false);
  assert.ok(!patch.visible);
  run.isBroken=()=>true;
  draw(run,p.floor,false);
  assert.ok(!patch.visible);
  run.isBroken=()=>false;
  for(const guide of [true,false]){
    run.cheats.shadow=guide;
    draw(run,p.floor,true);
    assert.equal(patch.visible,guide);
  }
});

test('haze follows the scene palette, recedes in bad weather and clears inside tunnels',()=>{
  const run=new Run(()=>{}),scene=new T.Scene(),draw=createHaze(scene);
  scene.fog=new T.Fog(0x65aaff,20,95);
  const veil=scene.children[0],u=veil.material.uniforms;
  draw(1,scene,run,false,0);
  assert.ok(veil.visible && u.sun.value && u.strength.value===1);
  const daylight=u.tint.value.clone();
  scene.fog.color.setHex(0x604faa);
  run.weather={phase:.4};
  draw(2,scene,run,true,0);
  assert.ok(u.strength.value<1 && !u.sun.value && !u.clock.value);
  assert.ok(!daylight.equals(u.tint.value));
  draw(3,scene,run,false,1);
  assert.ok(!veil.visible);
});
