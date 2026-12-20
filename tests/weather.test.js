import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene} from 'three';
import {createWeather,pickWeather} from '../game/weather.js';
import {createAlps} from '../game/alps.js';
import {Run} from '../game/run.js';
import {bay} from '../game/stage.js';
import {neon} from '../game/neon-stage.js';
import {frost} from '../game/frost-stage.js';
import {haunt} from '../game/haunt-stage.js';
import {acts} from '../game/acts.js';
import {route} from './route.js';

test('all 24 courses have a forecast and can keep their original scenery',()=>{
  const islands=Array.from({length:8},(_,i)=>({id:i+1,spans:[],caveAmount:()=>0}));
  for(const stage of [...islands,...acts.flat()]){
    const scene=new Scene(),camera=new PerspectiveCamera();
    const paint=createWeather(scene,stage);
    const run={clock:0,speed:1};
    paint(run,camera,false);
    assert.equal(scene.children.length,0);
    run.weather=pickWeather(stage,()=>.1);
    assert.ok(run.weather.kind);
    assert.notDeepEqual(run.weather,pickWeather(stage,()=>.8));
    paint(run,camera,false);
    if(stage.id===4)continue; // Its existing alpine shaders handle the snow.
    const group=scene.children[0];
    assert.ok(group.visible);
    assert.ok(group.children.every(m=>!m.material.depthWrite && m.material.depthTest));
    const geometry=group.children[0].geometry;
    run.weather=null;
    paint(run,camera,false);
    assert.equal(group.visible,false);
    run.weather=pickWeather(stage,()=>.8);
    paint(run,camera,false);
    assert.ok(group.visible);
    assert.equal(scene.children.length,1);
    assert.equal(group.children[0].geometry,geometry);
  }
});

test('a splash leaves the forecast, movement, hazards, score and clock intact',()=>{
  const camera=new PerspectiveCamera(),paint=createWeather(new Scene(),bay);
  const weather=Object.freeze(pickWeather(bay));
  function play(dynamic){
    const events=[],run=new Run(type=>events.push(type)),input=route({splash:true});
    if(dynamic)run.weather=weather;
    for(let i=0;i<2400 && !run.player.won;i++){
      run.advance(1/60,input);
      camera.position.x=run.player.x;
      paint(run,camera,false);
    }
    assert.ok(run.player.won);
    assert.ok(events.includes('return'));
    if(dynamic)assert.equal(run.weather,weather);
    return {events,player:run.player,score:run.score,elapsed:run.elapsed};
  }
  assert.deepEqual(play(true),play(false));
});

test('Neon showers stop in the tunnels and become a still reflection with reduced motion',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(),paint=createWeather(scene,neon);
  const run=new Run(()=>{},neon);
  run.weather=pickWeather(neon,()=>.7);
  paint(run,camera,false);
  const [group]=scene.children;
  const [,rain,roofs]=group.children;
  const {clock}=roofs.material.uniforms;
  const initial=clock.value;
  run.clock=2;
  paint(run,camera,false);
  assert.notEqual(clock.value,initial);
  assert.ok(rain.visible);
  camera.position.x=93;
  paint(run,camera,false);
  assert.equal(group.visible,false);
  camera.position.x=0;
  paint(run,camera,true);
  assert.ok(group.visible && roofs.visible && !rain.visible);
  assert.equal(clock.value,initial);
  // At every span, the reflective film lies below the red bullseye.
  const vertices=roofs.geometry.attributes.position;
  neon.spans.forEach(({top},i)=>{
    const height=vertices.getY(i*6)-top;
    assert.ok(height>0 && height<.045);
  });
});

test('Manor fog uses one depth-tested layer without falling particles',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera();
  const run=new Run(()=>{},haunt);
  run.weather=pickWeather(haunt);
  createWeather(scene,haunt)(run,camera,false);
  const fog=scene.children[0].children;
  assert.equal(fog.length,1);
  assert.ok(fog[0].material.defines.LOW_BANK);
});

test('Frostbell clears the snow as the aurora appears, then restores the daylight route',t=>{
  globalThis.innerHeight=720;
  t.after(()=>{delete globalThis.innerHeight;});
  const scene=new Scene(),camera=new PerspectiveCamera(),paint=createAlps(scene,frost);
  const flakes=scene.children.find(obj=>obj.isPoints);
  const {night,weather:snow,evening}=flakes.material.uniforms;
  const run=new Run(()=>{},frost,'hard');
  const draw=(seconds,reduced=false)=>{
    run.clock=run.speed*seconds;
    paint(run.clock,camera,reduced,run);
    return [night.value,snow.value,flakes.visible];
  };
  assert.deepEqual(draw(0),[0,1,true]);
  run.weather=pickWeather(frost,()=>.5);
  assert.deepEqual(draw(0),[0,.82,true]);
  assert.ok(evening.value>0);
  assert.deepEqual(draw(6),[.5,.41,true]);
  assert.deepEqual(draw(10),[1,0,false]);
  assert.deepEqual(draw(0,true),[1,0,false]);
  run.weather=null;
  assert.deepEqual(draw(10),[0,1,true]);
  assert.equal(evening.value,0);
});
