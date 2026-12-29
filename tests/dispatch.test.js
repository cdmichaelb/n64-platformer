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
import {clock} from '../game/clock-stage.js';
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
import {acts} from '../game/acts.js';
import {actRoute} from './act-route.js';

const original=JSON.parse(readFileSync('bank/dispatch.json'));
const voyage=JSON.parse(readFileSync('bank/voyage.json'));
const {commentary}=JSON.parse(readFileSync('bank/secrets.json'));
const {clips}=original;
const bankFor=stage=>stage.id>=11?voyage:original;
const actNames=['haunt','orbit','ridge','lantern','reef','clock','dragon','picnic'];
const courses=[
  [bay,route,'bay',54],[hollow,hollowRoute,'hollow',54],[neon,neonRoute,'neon',61],
  [frost,frostRoute,'frost',77],[cinder,cinderRoute,'cinder',100],
  [desert,desertRoute,'desert',125],[jungle,jungleRoute,'jungle',150],[cake,cakeRoute,'cake',175],
  // Pacing limits apply to a playable run. Each act starts fresh at its
  // own opening, including the separate second course on Little-Big Picnic.
  ...acts.flat().map(stage=>[
    stage,options=>actRoute(stage,options),actNames[stage.id-9],stage.finish/8.55+15,
  ]),
];

test('frequency changes the space between calls without replaying expired cues',()=>{
  const run=new Run(()=>{});
  for(const [frequency,heard] of [
    ['off',[]],['low',['spring']],['normal',['kite','spring']],['high',['dash','kite','spring']],
  ]){
    const d=new Dispatch();
    d.setFrequency(frequency);
    d.reset();
    d.lastEnd=1;
    const calls=[];
    for(const [time,event] of [[3,'dash'],[7,'kite'],[14,'spring']]){
      d.event(event,run,time);
      const line=d.next(run,time+.4);
      if(line)calls.push(line);
    }
    assert.deepEqual(calls,heard,frequency);
    d.event('win',run,16);
    assert.equal(d.next(run,18),frequency==='off'?undefined:'finishBay');
  }
});

test('a repeated reaction needs a fresh event, a topic cooldown and a quiet channel',()=>{
  for(const [frequency,cooldown,quiet] of [['high',30,4],['normal',60,20],['low',90,30]]){
    const run=new Run(()=>{},jungle), d=new Dispatch();
    run.player.vx=8.55;
    d.setFrequency(frequency);
    d.event('spring',run,0);
    assert.equal(d.next(run,.3),'jungleSpring');
    d.lastEnd=2;
    d.event('spring',run,cooldown);
    assert.equal(d.next(run,cooldown+.4),undefined,'measure from playback, not the event');
    d.lastEnd=cooldown+2;
    d.event('spring',run,d.lastEnd+quiet-1);
    assert.equal(d.next(run,d.lastEnd+quiet),undefined);
    d.event('spring',run,d.lastEnd+quiet);
    assert.equal(d.next(run,d.lastEnd+quiet+.3),'jungleSpring');
    assert.equal(d.next(run,300),undefined);
  }
});

test('a new topic beats a repeat at equal priority and an expired offer cannot block either',()=>{
  const run=new Run(()=>{},jungle), d=new Dispatch();
  run.player.vx=8.55;
  d.setFrequency('high');
  d.event('spring',run,0);
  assert.equal(d.next(run,.3),'jungleSpring');
  d.event('spring',run,35);
  d.event('impact',run,35.05);
  assert.equal(d.next(run,35.5),'jungleNut');
  d.event('kite',run,46);
  d.event('spring',run,48);
  assert.equal(d.next(run,48.3),'jungleSpring');
  d.event('kite',run,56);
  assert.equal(d.next(run,56.4),'jungleKite','expired calls do not consume a topic');
});

test('High keeps greetings, first-lift jokes and sustained idle remarks to one per run',()=>{
  const run=new Run(()=>{},acts[1][0]), d=new Dispatch();
  d.setFrequency('high');
  d.event('start',run,0);
  assert.equal(d.next(run,.5),'orbit');
  d.next(run,11);
  assert.equal(d.next(run,11.4),'orbitIdle');
  d.event('start',run,50);
  assert.equal(d.next(run,50.5),undefined);
  assert.equal(d.next(run,51),undefined);
  run.player.grounded=false;
  run.spentSpores.add(run.stage.spores[0]);
  for(const t of [60,120]){
    d.event('bloom',run,t);
    assert.equal(d.next(run,t+.4),t===60?'orbitLift':undefined);
  }
  d.reset();
  d.event('bloom',run,121);
  assert.equal(d.next(run,121.4),'orbitLift');
});

test('off cancels queued replies, idle and Gale Mode, and invalid saves use normal pacing',()=>{
  const d=new Dispatch(), run=new Run(()=>{});
  d.event('start',run,0);
  d.lastEnd=2;
  d.planReply('bay',clips.bay[0]);
  d.setFrequency('off');
  assert.equal(d.takeReply(run,2.4),undefined);
  assert.equal(d.pending,null);
  for(const t of [4,15,15.4])assert.equal(d.next(run,t),undefined);
  run.cheats.apply({enabled:new Set(['gale'])});
  d.event('jump',run,16);
  assert.equal(d.next(run,16.1),undefined);
  d.setFrequency('unknown');
  assert.equal(d.frequency,'normal');
  d.event('jump',run,17);
  assert.equal(d.next(run,17.1),'live-jump');
});

test('Gale covers each play, gets winded, and starts fresh with a new run',()=>{
  const run=new Run(()=>{}), d=new Dispatch();
  run.cheats.apply({enabled:new Set(['gale'])});
  const heard=[];
  const events=['start','jump','sail','land-wood','dash','ring','bloom','spring','boost','jump',
    'warning','impact','crack','flag','kite','hit','return','splash','win'];
  for(const [i,event] of events.entries()){
    d.event(event,run,i*3);
    const cue=d.next(run,i*3+.05);
    assert.ok(cue.startsWith('live-') && commentary[cue.slice(5)]?.length>=2,cue);
    heard.push(cue);
  }
  assert.deepEqual(heard.slice(0,5),['live-start','live-jump','live-sail','live-winded','live-dash']);
  assert.ok(heard.includes('live-spent'));
  assert.equal(heard.at(-1),'live-win');
  d.reset();
  assert.equal(d.calls,0);
});

test('Gale skips stale calls, prefers a flag over coins and drops the queue when the cheat changes',()=>{
  const run=new Run(()=>{}),d=new Dispatch();
  d.event('start',run,0);
  run.cheats.apply({enabled:new Set(['gale'])});
  assert.equal(d.next(run,.47),undefined);
  d.event('flag',run,1);
  d.event('ring',run,1);
  assert.equal(d.next(run,1.1),'live-flag');
  d.active={};
  d.lastEnd=3;
  d.event('dash',run,1.3);
  d.active=null;
  assert.equal(d.next(run,3.1),undefined);
  d.event('dash',run,3.2);
  run.cheats.apply({enabled:new Set()});
  assert.equal(d.next(run,3.3),undefined);
  d.event('dash',run,8);
  assert.equal(d.next(run,8.4),'dash');
});

test('flying cupcakes replace ordinary hazard commentary on both voice banks',()=>{
  for(const stage of [jungle,clock]){
    const run=new Run(()=>{},stage), d=new Dispatch();
    run.cheats.apply({enabled:new Set(['cakes'])});
    d.event('start',run,0);
    assert.equal(d.next(run,.5),undefined);
    d.event('impact',run,1);
    assert.equal(d.next(run,1.4),'live-icing');
    assert.ok(commentary.icing.length>=2);
  }
});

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
    const finish=stage===bay?'finishBay':stage===hollow?'finishHollow':name+'Win';
    assert.equal(d.next(run,3.6),finish);
    assert.ok(bankFor(stage).clips[finish]?.length>=2,finish);
  }
});

function liftChains(stage){
  const chains=[];
  for(const lift of stage.spores){
    if(!chains.length || lift.x-chains.at(-1).at(-1).x>7)chains.push([]);
    chains.at(-1).push(lift);
  }
  return chains;
}

for(const [stage,,name] of courses.filter(([stage])=>stage.id>=11)){
  const title=stage.name+' Act '+stage.act;
  test(title+' uses its own impact, terrain and fall calls alongside shared reactions',()=>{
    const run=new Run(()=>{},stage);
    const d=new Dispatch();
    const check=(time,expected)=>{
      assert.equal(d.next(run,time+.45),expected);
      assert.equal(voyage.clips[expected].length,2,expected);
    };
    let time=0;
    for(const [event,cue] of [['impact',name+'Impact'],['flag','voyageFlag'],
      ['boost','voyageBoost'],['spring','voyageSpring'],['kite',name+'Kite']]){
      d.event(event,run,time);
      check(time,cue);
      time++;
    }
    run.player.floor=stage.spans.find(s=>s.mat!==stage.spans[0].mat);
    d.next(run,time);
    check(time,name+'Zone');
    for(const cue of [name+'Fall','voyageAgain']){
      run.falls++;
      d.event('splash',run,++time);
      check(time,cue);
    }
    d.next(run,++time);
    time+=10.1;
    d.next(run,time);
    check(time,'voyageIdle');
    run.player.vx=-7;
    d.next(run,++time);
    run.player.x-=5;
    d.next(run,++time);
    check(time,'voyageBack');
  });

  test(title+' leaves lift chains clear until the last link',()=>{
    const run=new Run(()=>{},stage);
    run.player.grounded=false;
    for(const chain of liftChains(stage)){
      const d=new Dispatch();
      run.spentSpores.clear();
      for(const [i,lift] of chain.entries()){
        run.player.x=lift.x;
        run.spentSpores.add(lift);
        d.event('bloom',run,i);
        const last=i===chain.length-1;
        const cue=name+(chain.length===1?'Lift':chain.length<=3?'Chain':'Long');
        assert.equal(d.next(run,i+.4),last?cue:undefined,'lift at '+lift.x);
        if(last)assert.equal(voyage.clips[cue].length,2,cue);
      }
    }
  });
}

// Drive ordinary inputs, varying clip lengths and using the actual bank.
// Check that sparse timing survives both a speed run and a slower playthrough.
for(const [stage,driver,name,seconds] of courses){
  test(stage.name+(stage.act?' Act '+stage.act:'')+' commentary leaves gaps and recognises full collections',()=>{
    const {clips,rate}=bankFor(stage);
    const takes=stage.id>=11?2:4;
    for(const splash of [false,true]) for(let take=0;take<takes;take++){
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
      const limit=stage.id>=11?16:[8,10,10,14,17,17,20,22,24,26][stage.id-1];
      assert.ok(lines.length>=3 && lines.length<=limit,lines);
      if(stage.id>=11){
        assert.ok(lines.every(k=>k.startsWith(name)||k.startsWith('voyage')),lines);
        assert.ok(lines.includes(name+'Impact'),lines);
        assert.equal(lines.includes(name+'Long'),liftChains(stage).some(chain=>chain.length>=4),lines);
      }
      if(stage.id===9 || stage.id===10){
        assert.ok(lines.every(k=>k.startsWith(name)),lines);
        if(stage.act===2)assert.ok(lines.includes(stage.id===9?'hauntFive':'orbitSix'),lines);
        assert.ok(lines.includes(stage.id===9?'hauntPumpkin':'orbitBoost'),lines);
      }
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

// An opening and a perfect finish can mask a silent second half. Drive
// normal inputs all the way to the bell, counting only in-run dialogue.
for(const [stage,driver] of courses){
  const title=stage.name+(stage.act?' Act '+stage.act:'');
  test(title+' keeps High commentary going between the opening and the bell',()=>{
    const {clips,rate}=bankFor(stage);
    const d=new Dispatch(()=>.5);
    d.setFrequency('high');
    const drive=driver(), variants=new Map();
    let now=0;
    const run=new Run(type=>d.event(type,run,now),stage);
    d.event('start',run,now);
    let last='start',end=0;
    function checkGap(until,cue){
      // Allow room for a quiet stretch without prescribing a line count.
      assert.ok(until-end<25,
        `${(until-end).toFixed(1)}s of silence between ${last} and ${cue}`);
    }
    // Poll on the mixer's clock. Each reply occupies the channel for
    // its real recorded duration, including the lead for ducking.
    while(!run.player.won && now<300){
      run.advance(1/30,drive);
      now+=1/30;
      if(now>=d.lastEnd)d.active=null;
      const reply=d.takeReply(run,now);
      const cue=reply?.cue??d.next(run,now);
      if(!cue)continue;
      assert.equal(d.active,null);
      checkGap(now+.055,cue);
      const choices=reply?.choices??clips[cue];
      assert.ok(choices?.length,'Missing recording for '+cue);
      const index=variants.get(choices)??0;
      const clip=choices[index];
      variants.set(choices,(index+1)%choices.length);
      d.active={cue};
      d.lastEnd=now+.055+clip.frames/rate;
      last=cue;
      end=d.lastEnd;
      if(!reply)d.planReply(cue,clip);
      else if(cue==='pip')d.planComeback(clip);
    }
    assert.ok(run.player.won);
    checkGap(now,'bell');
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
    const {clips,rate}=bankFor(stage);
    const takes=stage.id>=11?2:4;
    for(const roll of [0,1])for(let take=0;take<takes;take++){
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
      const maxClosers=stage.id>=11?4:[2,2,2,3,4,5,6,7,8,10][stage.id-1];
      const maxReplies=stage.id>=11?8:[3,4,5,6,8,9,11,13,16,19][stage.id-1];
      if(roll===0)assert.ok(comebacks.length>=1 && comebacks.length<=maxClosers,comebacks);
      assert.ok(responses.length>=2 && responses.length<=maxReplies,responses);
    }
  }
});
