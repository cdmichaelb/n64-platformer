import test from 'node:test';
import assert from 'node:assert/strict';
import {createFollowCamera} from '../game/follow-camera.js';
import {Run} from '../game/run.js';
import {bay} from '../game/stage.js';
import {acts} from '../game/acts.js';
import {route} from './route.js';
import {actRoute} from './act-route.js';

const dt=1/60, wide=16/9;

test('lead grows with speed, eases through turns and settles on a resting fox',()=>{
  const camera=createFollowCamera(),run=new Run(()=>{}),p=run.player;
  function lead(vx,frames){
    p.vx=vx;
    let view;
    for(let i=0;i<frames;i++){
      p.x+=vx*dt;
      run.idleSeconds=vx===0?run.idleSeconds+dt:0;
      view=camera.update(dt,run,wide,false,false);
    }
    return view.x-p.x;
  }
  const walking=lead(3,120),running=lead(8.55,120);
  assert.ok(walking>0 && running>walking+1);
  assert.ok(lead(-8.55,1)>0);
  assert.ok(lead(-8.55,60)<-2);
  assert.ok(lead(0,20)<-2);
  assert.ok(Math.abs(lead(0,240))<.1);
});

test('dash eases out and back, with fixed framing for reduced motion and fresh spawns',()=>{
  const camera=createFollowCamera(),run=new Run(()=>{}),p=run.player;
  const frame=(reduced=false)=>camera.update(dt,run,wide,reduced,false);
  p.dash=.16;
  const start=frame().distance,next=frame().distance;
  assert.ok(start>18 && start<next && next<19);
  p.dash=0;
  assert.ok(frame().distance<next);
  assert.ok(frame().distance>18);
  camera.snap(0,0);
  assert.deepEqual(frame(),{x:3,y:2,distance:18});
  p.dash=.16;
  p.vx=20;
  run.idleSeconds=5;
  for(let i=0;i<120;i++)assert.equal(frame(true).distance,18);
  assert.ok(Math.abs(frame(true).x-3.3)<.01);
});

test('the follow anticipates a high jump, then looks down past the apex',()=>{
  const run=new Run(()=>{}),p=run.player;
  const camera=createFollowCamera(),quiet=createFollowCamera();
  p.grounded=false;
  p.y=2;
  p.vy=14;
  assert.ok(camera.update(dt,run,wide,false,false).y>2);
  assert.equal(quiet.update(dt,run,wide,true,false).y,2);
  p.y=8;
  p.vy=0;
  for(let i=0;i<60;i++)camera.update(dt,run,wide,false,false);
  p.vy=-15;
  assert.ok(camera.update(dt,run,wide,false,false).y<7.1);
  assert.ok(camera.update(dt,run,wide,false,true).y>=p.y-.7);
});

test('framing survives a real fall, respawn, boost and bee chains in portrait and widescreen',()=>{
  for(const stage of [bay,acts.at(-1)[1]]){
    const camera=createFollowCamera(),phone=createFollowCamera();
    const drive=stage===bay?route({splash:true}):actRoute(stage);
    const run=new Run(type=>{
      if(type==='return')for(const cam of [camera,phone])cam.snap(run.player.x,run.player.y);
    },stage,'veryHard');
    const p=run.player,distance=stage===bay?18:23.5;
    for(let frame=0;frame<12000&&!p.won;frame++){
      run.advance(dt,drive);
      const full=camera.update(dt*run.speed,run,wide,false,false);
      const tall=phone.update(dt*run.speed,run,9/16,false,true);
      assert.ok(Math.abs(full.x-p.x)<4.41 && Math.abs(tall.x-p.x)<1.73);
      assert.ok(full.y>=p.y-3.23 && full.y<=p.y+4.29);
      assert.ok(tall.y>=p.y-.7 && tall.y<=p.y+4.29);
      assert.ok(full.distance>=distance && full.distance<distance*1.06);
    }
    assert.equal(p.won,true);
    assert.equal(run.falls,stage===bay?1:0);
  }
});
