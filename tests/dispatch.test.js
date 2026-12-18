import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dispatch} from '../game/dispatch.js';
import {Run} from '../game/run.js';
import {bay} from '../game/stage.js';
import {hollow} from '../game/hollow-stage.js';
import {desert} from '../game/desert-stage.js';
import {route as desertRoute} from './desert-route.js';
import {cake} from '../game/cake-stage.js';
import {route as cakeRoute} from './cake-route.js';
import {jungle} from '../game/jungle-stage.js';
import {route as jungleRoute} from './jungle-route.js';
import {cinder} from '../game/cinder-stage.js';
import {route as cinderRoute} from './cinder-route.js';
import {frost} from '../game/frost-stage.js';
import {route as frostRoute} from './frost-route.js';
import {neon} from '../game/neon-stage.js';
import {route as neonRoute} from './neon-route.js';
import {route} from './route.js';
import {route as hollowRoute} from './hollow-route.js';

const {rate,clips}=JSON.parse(readFileSync('bank/dispatch.json'));
const courses=[
  [bay,route,'bay',54],[hollow,hollowRoute,'hollow',54],[neon,neonRoute,'neon',61],
  [frost,frostRoute,'frost',77],[cinder,cinderRoute,'cinder',100],
  [desert,desertRoute,'desert',125],[jungle,jungleRoute,'jungle',150],[cake,cakeRoute,'cake',175]
];

test('a splash beats a pending dash, expires quickly and gets a callback on recovery',()=>{
  const d=new Dispatch();
  const run=new Run(()=>{});
  d.event('dash',run,0);
  run.falls++;
  d.event('splash',run,.12);
  assert.equal(d.next(run,.3),undefined);
  assert.equal(d.next(run,.48),'sea');
  run.falls++;
  d.event('splash',run,5);
  assert.equal(d.next(run,5.4),'tide');
  d.event('flag',run,11);
  assert.equal(d.next(run,11.5),'recovery');
  d.event('dash',run,18);
  assert.equal(d.next(run,22),undefined);
});

test('a coconut hit interrupts pending chatter without counting as a swim',()=>{
  const d=new Dispatch();
  const run=new Run(()=>{});
  d.event('dash',run,0);
  run.hits=run.falls=1;
  d.event('hit',run,.1);
  assert.equal(d.next(run,.5),undefined);
  run.falls++;
  d.event('splash',run,3);
  assert.equal(d.next(run,3.4),'sea');
});

test('idle and reverse remarks need sustained behaviour and play once per run',()=>{
  const d=new Dispatch();
  const run=new Run(()=>{});
  d.next(run,0);
  d.next(run,10.1);
  run.player.vx=1;
  assert.equal(d.next(run,10.4),undefined);
  run.player.vx=0;
  d.next(run,11);
  d.next(run,21.1);
  assert.equal(d.next(run,21.4),'idle');
  assert.equal(d.next(run,38),undefined);
  assert.equal(d.next(run,38.4),undefined);
  run.player.vx=-7;
  d.next(run,42);
  run.player.x=-5;
  d.next(run,42.8);
  assert.equal(d.next(run,43.1),'reverse');
});

test('a quick retry clears pending lines without repeating the opening',()=>{
  const d=new Dispatch();
  const run=new Run(()=>{},hollow);
  d.event('start',run,0);
  assert.equal(d.next(run,.5),'hollow');
  d.event('dash',run,1);
  d.reset();
  d.event('start',run,1);
  assert.equal(d.next(run,1.5),undefined);
  d.event('start',run,15);
  assert.equal(d.next(run,15.5),'hollow');
});

test('finish has priority and waits for the active line',()=>{
  for(const [stage,,name] of courses){
    const d=new Dispatch();
    const run=new Run(()=>{},stage);
    d.active={};
    d.lastEnd=3;
    d.event('kite',run,1);
    run.player.won=true;
    d.event('win',run,1.1);
    assert.equal(d.next(run,3.5),undefined);
    d.active=null;
    assert.equal(d.next(run,3.6),stage===bay?'finishBay':stage===hollow?'finishHollow':name+'Win');
  }
});

// Drive ordinary inputs, varying clip lengths and using the actual bank.
// Check that sparse timing survives both a speed run and a slower playthrough.
for(const [stage,driver,name,seconds] of courses){
  test(stage.name+' commentary leaves gaps and recognises full collections',()=>{
    for(const splash of [false,true]) for(let take=0;take<4;take++){
      const d=new Dispatch();
      const input=driver({splash,listen:splash,twice:splash});
      const lines=[];
      let time=0;
      const run=new Run(name=>d.event(name,run,time),stage);
      d.event('start',run,0);
      for(let frame=0;frame<120*seconds;frame++){
        time=frame/120;
        run.tick(1/120,input(run));
        if(frame%4)continue;
        if(time>=d.lastEnd)d.active=null;
        const cue=d.next(run,time);
        if(!cue)continue;
        assert.ok(time>=d.lastEnd+.39, cue);
        assert.ok(clips[cue]?.length>=2,cue);
        const clip=clips[cue][take%clips[cue].length];
        d.active={cue};
        d.lastEnd=time+.055+clip.frames/rate;
        lines.push(cue);
      }
      assert.equal(lines[0],name);
      assert.equal(lines.at(-1),stage.id>=3?name+'Perfect':splash?'haul':'clean');
      assert.ok(lines.length>=3 && lines.length<=[8,10,10,14,17,17,20,22][stage.id-1],lines);
      if(stage===hollow)assert.ok(lines.includes('chain'),lines);
      if(stage===cake) {
        assert.ok(lines.every(k=>k.startsWith('cake')),lines);
        assert.ok(lines.includes('cakeBoost') && lines.includes('cakeFive'),lines);
      }
      if(stage===jungle) {
        assert.ok(lines.every(k=>k.startsWith('jungle')),lines);
        assert.ok(lines.includes('jungleNut') && lines.includes('jungleQuad'),lines);
      }
      if(stage===desert) {
        assert.ok(lines.every(k=>k.startsWith('desert')),lines);
        assert.ok(lines.includes('desertStorm') && lines.includes('desertTriple'),lines);
      }
      if(stage===cinder) {
        assert.ok(lines.every(k=>k.startsWith('cinder')),lines);
        assert.ok(lines.includes('cinderCrack') && lines.includes('cinderPair'),lines);
      }
      if(stage===frost) {
        assert.ok(lines.every(k=>k.startsWith('frost')),lines);
        assert.ok(lines.includes('frostIce') && lines.includes('frostTriple'),lines);
      }
      if(stage===neon) {
        assert.ok(lines.every(k=>k.startsWith('neon')),lines);
        assert.ok(lines.includes('neonPair') && lines.includes('neonTriple'),lines);
      }
      if(stage===bay && splash)assert.ok(lines.includes('tide'),lines);
    }
  });
}

test('surprise shortens the handoff and a dry reveal gets a longer beat',()=>{
  function timing(random){
    const d=new Dispatch(()=>random);
    d.lastEnd=4;
    d.planReply('chain',clips.chain[1],0);
    const surprise=d.reply.due-d.lastEnd;
    d.planReply('idle',clips.idle[0],0);
    const resting=d.reply.due-d.lastEnd;
    d.planComeback(clips.mushroom[1].replies[0],0);
    const dry=d.reply.due-d.lastEnd;
    d.planComeback(clips.tide[0].replies[0],0);
    const quick=d.reply.due-d.lastEnd;
    return {surprise,resting,dry,quick};
  }
  const early=timing(0), late=timing(1);
  assert.ok(late.surprise+.15<early.resting);
  assert.ok(late.quick+.15<early.dry);
  for(const key in early){
    assert.ok(early[key]>.12 && late[key]<.48);
    assert.ok(Math.abs(late[key]-early[key]-.05)<1e-8);
  }
});

test('Pip answers the selected take once, with a beat, then lets other calls pass',()=>{
  const d=new Dispatch(), run=new Run(()=>{});
  d.lastEnd=3;
  d.active={};
  d.planReply('bay',clips.bay[1],1);
  const due=d.reply.due;
  assert.equal(d.takeReply(run,due),undefined);
  d.active=null;
  assert.equal(d.takeReply(run,due-.001),undefined);
  assert.deepEqual(d.takeReply(run,due).choices,clips.bay[1].replies);
  assert.equal(d.takeReply(run,due+.1),undefined);
  d.lastEnd=10;
  d.planReply('spring',clips.spring[0],0);
  assert.equal(d.reply,null);
  d.lastEnd=16;
  d.planReply('cave',clips.cave[2],0);
  assert.deepEqual(d.takeReply(run,d.reply.due).choices,clips.cave[2].replies);
  d.lastEnd=34;
  d.planReply('flag',clips.flag[0],0);
  assert.equal(d.reply,null,'leave at least one call unanswered');
});

test('a pending answer expires or yields to a change of context',()=>{
  for(const event of ['splash','win','reset','late','approach','spore pair']){
    const d=new Dispatch(), run=new Run(()=>{},hollow);
    d.lastEnd=8;
    d.planReply('mushroom',clips.mushroom[1]);
    assert.ok(d.reply);
    if(event==='splash'||event==='win')d.event(event,run,8.1);
    if(event==='reset')d.reset();
    if(event==='approach')run.player.x=hollow.finish-3;
    if(event==='spore pair')run.player.x=265;
    assert.equal(d.takeReply(run,event==='late'?10:8.5),undefined,event);
    assert.equal(d.reply,null,event);
    assert.equal(d.reply,null,event);
  }
});

test('Dispatch answers the exact Pip take after a beat and leaves the next one alone',()=>{
  const d=new Dispatch(), run=new Run(()=>{});
  const pip=clips.bay[1].replies[1];
  d.lastEnd=5;
  d.planComeback(pip,.37);
  const due=d.reply.due;
  assert.equal(d.takeReply(run,due-.001),undefined);
  d.active={};
  assert.equal(d.takeReply(run,due),undefined);
  d.active=null;
  const close=d.takeReply(run,due);
  assert.equal(close.cue,'comeback');
  assert.equal(close.choices,pip.comebacks);
  assert.equal(d.takeReply(run,6),undefined);
  d.reset();
  for(const end of [20,25]){
    d.lastEnd=end;
    d.planComeback(pip,0);
    assert.equal(d.reply,null);
  }
  d.lastEnd=35;
  d.planComeback(pip,.99);
  assert.equal(d.takeReply(run,d.reply.due).cue,'comeback');
  d.lastEnd=70;
  d.planComeback(pip,0);
  assert.equal(d.reply,null,'even with a long gap, Pip gets the last word next');
});

test('a comeback can be skipped, interrupted or expire without playing later',()=>{
  for(const event of ['skip','splash','win','reset','late','spore pair']){
    const d=new Dispatch(),run=new Run(()=>{},hollow);
    d.lastEnd=6;
    d.planComeback(clips.hollow[0].replies[0],event==='skip' ? .38 : 0);
    assert.equal(Boolean(d.reply),event!=='skip');
    if(event==='splash'||event==='win')d.event(event,run,6.08);
    if(event==='reset')d.reset();
    if(event==='spore pair')run.player.x=273;
    assert.equal(d.takeReply(run,event==='late'?7:6.5),undefined,event);
    assert.equal(d.reply,null,event);
    assert.equal(d.lastComeback,-Infinity);
  }
});

test('all courses leave time for gameplay between exchanges',()=>{
  for(const [stage,driver,,seconds] of courses){
    for(const roll of [0,1])for(let take=0;take<4;take++){
      let time=0, calls=0;
      const d=new Dispatch(()=>roll), responses=[], comebacks=[];
      const input=driver({listen:true,splash:true,twice:true});
      const run=new Run(name=>d.event(name,run,time),stage);
      d.event('start',run,0);
      for(let tick=0;tick<120*seconds;tick++){
        time=tick/120;
        run.tick(1/120,input(run));
        if(tick%4)continue;
        if(time>=d.lastEnd)d.active=null;
        const due=d.reply?.due;
        const reply=d.takeReply(run,time);
        const cue=reply?.cue ?? d.next(run,time);
        if(!cue)continue;
        assert.equal(d.active,null);
        const options=reply?reply.choices:clips[cue];
        const clip=options[take%options.length];
        if(reply){
          assert.ok(time>=due && time-due<=1/30+.001,'first mixer tick after the beat');
          assert.ok(time-d.lastEnd>.12 && time-d.lastEnd<.52);
        }
        if(cue==='comeback'){
          if(comebacks.length)assert.ok(time-comebacks.at(-1)>=24);
          comebacks.push(time);
        }else if(cue==='pip'){
          if(responses.length)assert.ok(time-responses.at(-1)>11.5);
          responses.push(time);
        }else calls++;
        d.active={cue};
        d.lastEnd=time+.055+clip.frames/rate;
        if(!reply)d.planReply(cue,clip,roll);
        else if(cue==='pip')d.planComeback(clip,roll);
      }
      assert.ok(run.player.won && calls>responses.length);
      if(roll===0)assert.ok(comebacks.length>=1 && comebacks.length<=[2,2,2,3,4,5,6,7][stage.id-1],comebacks);
      assert.ok(responses.length>=2 && responses.length<=[3,4,5,6,8,9,11,13][stage.id-1],responses);
    }
  }
});
