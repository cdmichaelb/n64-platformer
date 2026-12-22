import test from 'node:test';
import assert from 'node:assert/strict';
import {DirectionalLight,Group,HemisphereLight,PerspectiveCamera} from 'three';
import {cheatList,createCheats,RunCheats} from '../game/cheats.js';
import {discoLights} from '../game/cheat-art.js';
import {Run,TICKS_PER_SECOND} from '../game/run.js';
import {canPlayActTwo,cleared,clearProgress,recordWin,unlockedThrough} from '../game/progress.js';
import {createGhostStore} from '../game/ghost.js';
import {trackPatches} from '../game/patch-run.js';
import {bay} from '../game/stage.js';
import {route} from './route.js';

const finished=()=>({acts:{'16-2':{time:165}}});

test('the final bell opens all eight independent cheats together',()=>{
  const cheats=createCheats(finished());
  assert.equal(cheats.unlocked,true);
  assert.equal(cheatList.length,8);
  assert.equal(cheats.enabled.size,0);
  for(const [i,{id}] of cheatList.entries()){
    cheats.toggle(id);
    assert.equal(cheats.enabled.size,i+1);
    cheats.toggle(id);
    assert.equal(cheats.enabled.has(id),false);
    assert.equal(cheats.enabled.size,i);
    cheats.toggle(id);
  }
  cheats.allOff();
  assert.equal(cheats.enabled.size,0);
  cheats.toggle('unknown');
  assert.equal(cheats.enabled.size,0);
});

test('debug, old codes and Picnic Act 1 do not grant cheats, reset relocks the live menu',()=>{
  const prefs={unlockAll:true,codes:['moon','fluff'],landingShadow:false,picnicBest:187};
  const cheats=createCheats(prefs);
  assert.equal(cheats.unlocked,false);
  for(const {id} of cheatList)cheats.toggle(id);
  assert.equal(cheats.enabled.size,0);
  Object.assign(prefs,finished());
  for(const {id} of cheatList)cheats.toggle(id);
  assert.equal(cheats.enabled.size,8);
  assert.equal(cheats.shadow,false);
  assert.equal(createCheats(prefs).enabled.size,0);
  cheats.allOff();
  clearProgress(prefs);
  assert.equal(cheats.unlocked,false);
  cheats.toggle('fluff');
  assert.equal(cheats.enabled.size,0);
});

test('Moon Boots raises the apex and extends hang time without changing takeoff',()=>{
  function jump(moon){
    const run=new Run(()=>{});
    if(moon)run.cheats.apply({enabled:new Set(['moon'])});
    let apex=0;
    do{
      run.tick(1/TICKS_PER_SECOND,{axis:0,jump:!run.clock,held:true});
      apex=Math.max(apex,run.player.y);
    }while(!run.player.grounded && run.clock<5);
    assert.equal(run.player.x,0);
    assert.equal(run.player.y,0);
    return {apex,time:run.clock};
  }
  const normal=jump(false),moon=jump(true);
  assert.ok(moon.apex>normal.apex*2 && moon.time>normal.time*2);
});

test('Disco restores each island’s original colors',()=>{
  const actors=new Group(),hemi=new HemisphereLight(),sun=new DirectionalLight();
  const camera=new PerspectiveCamera(36,1.5);
  camera.position.set(3,4,18);
  const draw=discoLights(actors,hemi,sun);
  const fan=actors.getObjectByName('Disco lights');
  const colors=()=>[sun.color,hemi.color,hemi.groundColor].map(c=>c.getHex());
  const normal=colors();
  draw(true,0,camera,true);
  const still=colors();
  assert.ok(fan.visible);
  assert.notDeepEqual(still,normal);
  draw(true,2,camera,false);
  assert.notDeepEqual(colors(),still);
  draw(true,0,camera,false);
  assert.deepEqual(colors(),still);
  draw(false,0,camera,false);
  assert.deepEqual(colors(),normal);
  assert.ok(!fan.visible);
  draw(true,4,camera,false);
  sun.color.setHex(0xffc100);
  hemi.color.setHex(0x1166dd);
  hemi.groundColor.setHex(0x662200);
  const second=colors();
  draw(true,5,camera,true);
  draw(false,6,camera,false);
  assert.deepEqual(colors(),second);
});

test('Chaos previews changes, waits for landings in both gravity transitions and cycles all effects',()=>{
  const cheats=new RunCheats(),enabled=new Set(['chaos']);
  cheats.apply({enabled});
  assert.equal(cheats.current,'fluff');
  assert.equal(cheats.next,'moon');
  cheats.tick(9.9,true);
  cheats.apply({enabled,shadow:false});
  assert.ok(cheats.remaining<.11);
  cheats.tick(1,false);
  assert.ok(cheats.active('fluff') && !cheats.active('moon'));
  cheats.tick(.01,true);
  assert.ok(cheats.active('moon') && !cheats.active('fluff'));
  cheats.tick(10,false);
  assert.ok(cheats.active('moon'));
  cheats.tick(.01,true);
  assert.ok(cheats.active('disco') && !cheats.active('moon'));
  const seen=new Set();
  for(let i=0;i<7;i++){
    const {current,next}=cheats;
    seen.add(current);
    cheats.tick(10,true);
    assert.equal(cheats.current,next);
  }
  assert.equal(seen.size,7);
  cheats.apply({enabled:new Set()});
  assert.ok(cheats.used && !cheats.current && !cheats.next);
  assert.ok(cheatList.every(({id})=>!cheats.active(id)));
});

test('Chaos counts playing seconds on Very Hard and skips manually selected effects',()=>{
  const run=new Run(()=>{},bay,'veryHard');
  run.cheats.apply({enabled:new Set(['chaos','moon'])});
  assert.equal(run.cheats.next,'disco');
  run.advance(9.99,()=>({axis:0}));
  assert.equal(run.cheats.current,'fluff');
  run.advance(.01,()=>({axis:0}));
  assert.ok(run.cheats.active('disco') && run.cheats.active('moon'));
});

test('an assisted clear advances the route, including both acts, without seeding records',()=>{
  const prefs={codes:['fluff'],landingShadow:false};
  for(let id=1;id<=16;id++){
    assert.equal(unlockedThrough(prefs),id);
    for(const act of id<9?[undefined]:[1,2]){
      const run=new Run(()=>{},bay,'hard');
      run.stage={id,act};
      run.cheats.apply({enabled:new Set(['disco'])});
      assert.deepEqual(recordWin(prefs,run),{record:false,high:false});
      assert.ok(cleared(prefs,id,act));
      if(act===1)assert.ok(canPlayActTwo(prefs,id) && !cleared(prefs,id,2));
    }
  }
  assert.equal(prefs.assistedClears.length,24);
  assert.equal(prefs.hardBests,undefined);
  clearProgress(prefs);
  assert.deepEqual(prefs,{});
});

test('turning cheats off during a faster run preserves the normal records, ghost and time challenges',()=>{
  const data=new Map(),store=createGhostStore(()=>data);
  data.setItem=data.set;
  data.getItem=data.get;
  const prefs={};
  const attempt=(fall,assist)=>{
    const run=new Run(()=>{},bay,'veryHard');
    const race=store.start(run,'veryHard');
    const drive=route({splash:fall});
    run.advance(2,drive);
    if(assist){
      const cheats=createCheats(finished());
      cheats.toggle('fluff');
      run.cheats.apply(cheats);
      cheats.toggle('fluff');
      run.cheats.apply(cheats);
    }
    run.advance(40,drive);
    assert.ok(run.player.won);
    return {run,race,...recordWin(prefs,run)};
  };
  const slow=attempt(true,false);
  assert.ok(slow.record && slow.high && slow.race.saved);
  const original=structuredClone(prefs.veryHardBests),trails=[...data];
  const fast=attempt(false,true);
  assert.ok(fast.run.elapsed<slow.run.elapsed);
  assert.ok(fast.run.cheats.used && !fast.high && !fast.record && !fast.race.saved);
  assert.deepEqual([...data],trails);
  assert.deepEqual(prefs.veryHardBests,original);
  const earned=[];
  trackPatches(fast.run,{award:id=>earned.push(id),race:fast.race}).finish(fast);
  assert.ok(!earned.includes('blink') && !earned.includes('photo'));
  const clean=attempt(false,false);
  assert.ok(clean.record && clean.high && clean.race.saved);
  assert.notDeepEqual([...data],trails);
});
