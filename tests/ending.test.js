import test from 'node:test';
import assert from 'node:assert/strict';
import {acts} from '../game/acts.js';
import {Run} from '../game/run.js';
import {difficulties} from '../game/difficulty.js';
import {finalAct,completed,recordWin,clearProgress} from '../game/progress.js';
import {clock,duration,trackPlaytime,courseRecords} from '../game/voyage-log.js';
import {creditsAt,festivalAt,curtain,dialogue,hornTimes} from '../game/ending-music.js';
import {route} from './route.js';

const courses=[...Array.from({length:8},(_,i)=>({id:i+1})),...acts.flat()];
const last=courses.at(-1);

test('only the last bell counts for homecoming, across difficulties and older saves',()=>{
  const prefs={unlockAll:true,collectedKites:Array.from({length:72},(_,i)=>i+1)};
  for(const stage of courses.slice(0,-1)){
    assert.ok(!finalAct(stage));
    recordWin(prefs,{stage,difficulty:difficulties.normal,elapsed:89,score:27000});
    assert.equal(completed(prefs),false);
  }
  assert.ok(finalAct(last));
  for(const difficulty of Object.values(difficulties)){
    const copy=structuredClone(prefs);
    recordWin(copy,{stage:last,difficulty,elapsed:147,score:69000});
    assert.ok(completed(copy));
    clearProgress(copy);
    assert.ok(!completed(copy));
  }
  assert.ok(completed({hardBests:{acts:{'16-2':{score:27000}}}}));
  assert.ok(completed({assistedClears:['16-2']}));
  for(const time of [0,-3,'10',null,Infinity,NaN])
    assert.equal(completed({acts:{'16-2':{time}}}),false);
});

test('record totals use 24 distinct courses and keep each difficulty separate',()=>{
  const prefs={hauntBest:50,highScores:{9:20000},picnicBest:56};
  for(const [i,stage] of courses.entries()){
    recordWin(prefs,{stage,difficulty:difficulties.normal,elapsed:100,score:10000+i});
  }
  recordWin(prefs,{stage:last,difficulty:difficulties.hard,elapsed:78.45,score:18200});
  recordWin(prefs,{stage:last,difficulty:difficulties.hard,elapsed:79,score:18300});
  const [normal,hard,veryHard]=courseRecords(prefs,courses);
  assert.equal(normal.rows.length,24);
  assert.equal(normal.count,24);
  assert.equal(normal.time,2356);
  assert.equal(normal.score,240276);
  assert.equal(normal.rows[8].time,100);
  assert.equal(normal.rows.at(-2).time,56);
  assert.equal(hard.count,1);
  assert.equal(hard.time,78.45);
  assert.equal(hard.score,18300);
  assert.equal(veryHard.count,0);
  assert.equal(veryHard.time,0);
  assert.equal(veryHard.score,0);
  assert.equal(courseRecords({acts:{'16-2':{time:Infinity,score:'3'}}},courses)[0].count,0);
});

test('an older save starts at its known minimum just once, including retired crossings',()=>{
  const prefs={best:23,hauntBest:112,clockBest:170,acts:{'9-1':{time:50}},
    hardBests:{best:19,acts:{'16-2':{time:102}}},veryHardBests:{picnicBest:120}};
  const track=trackPlaytime(prefs,courses);
  assert.equal(prefs.playSeconds,596);
  assert.ok(prefs.partialPlaytime);
  track.sample({elapsed:4.5});
  const saved=structuredClone(prefs);
  trackPlaytime(saved,courses);
  assert.equal(saved.playSeconds,600.5);
  assert.equal(duration(saved.playSeconds),'0:10:00');
  assert.equal(duration(362412.51),'100:40:12');
  assert.equal(clock(59.999),'1:00.00');
  saved.encoreSeen=true;
  clearProgress(saved);
  assert.deepEqual(saved,{});
});

test('playtime adds interrupted attempts once and stops at the bell at every speed',()=>{
  const prefs={},track=trackPlaytime(prefs,courses);
  let total=0;
  for(const difficulty of Object.keys(difficulties)){
    const first=new Run(()=>{},undefined,difficulty);
    first.advance(7,()=>({axis:0}));
    track.sample(first);
    assert.equal(prefs.playSeconds,total);
    first.advance(16,()=>({axis:-1}));
    assert.equal(track.due(first),true);
    track.sample(first);
    assert.equal(track.due(first),false);
    track.sample(first);
    total+=16;
    assert.ok(Math.abs(prefs.playSeconds-total)<1e-7);
    const retry=new Run(()=>{},undefined,difficulty);
    retry.advance(45,route());
    assert.ok(retry.player.won);
    total+=retry.elapsed;
    track.sample(retry);
    retry.advance(30,route());
    track.sample(retry);
    assert.ok(Math.abs(prefs.playSeconds-total)<1e-7);
    total=prefs.playSeconds;
  }
  assert.ok(!prefs.partialPlaytime);
});

test('the two ferry signals and their answer fit between complete spoken lines',()=>{
  assert.equal(festivalAt-creditsAt,8*4);
  assert.equal(dialogue.length,11);
  const turns=dialogue.filter(line=>line.start<creditsAt);
  const bonus=dialogue.filter(line=>line.start>festivalAt);
  assert.deepEqual(turns.map(line=>line.clip.speaker),['Gale','Pip','Gale','Pip','Gale','Pip','Gale']);
  assert.deepEqual(bonus.map(line=>line.clip.speaker),['Pip','Gale','Pip','Gale']);
  assert.ok(turns.at(-1).end<creditsAt && bonus.at(-1).end<curtain);
  assert.equal(hornTimes.length,3);
  const sounds=[...dialogue,...hornTimes.map(start=>({start,end:start+.49}))].sort((a,b)=>a.start-b.start);
  for(const [i,{start,end}] of sounds.entries()){
    assert.ok(start<end);
    if(i)assert.ok(start>=sounds[i-1].end);
  }
});
