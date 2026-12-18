import {test} from 'node:test';
import assert from 'node:assert/strict';
import {savedDifficulty} from '../game/difficulty.js';
import {clearProgress,recordKeys,unlockedThrough,exploredThrough} from '../game/progress.js';

test('only Bellwind Bay is playable before the first win',()=>{
  assert.equal(unlockedThrough({}),1);
  assert.equal(unlockedThrough({hard:true,explored:[1,2,3],unlockAll:'true'}),1);
  for(const value of [0,-1,null,NaN,Infinity,'25',true]){
    assert.equal(unlockedThrough({best:value,hardBests:{highScores:{1:value}}}),1);
  }
});

test('difficulty selection honors legacy Hard saves and defaults safely to Normal',()=>{
  assert.equal(savedDifficulty({}),'normal');
  assert.equal(savedDifficulty({hard:true}),'hard');
  assert.equal(savedDifficulty({hard:true,difficulty:'normal'}),'normal');
  assert.equal(savedDifficulty({difficulty:'veryHard'}),'veryHard');
  assert.equal(savedDifficulty({difficulty:'constructor'}),'normal');
});

test('wins on all three difficulties count once, including time-only and score-only saves',()=>{
  const prefs={best:25,hardBests:{best:21,hollowBest:43}};
  assert.equal(unlockedThrough(prefs),3);
  prefs.best=22;
  prefs.hard=true;
  assert.equal(unlockedThrough(prefs),3);
  prefs.highScores={3:15000};
  prefs.hardBests.highScores={4:19000};
  assert.equal(unlockedThrough(prefs),5);
  prefs.veryHardBests={best:16,cinderBest:58,highScores:{6:36000}};
  assert.equal(unlockedThrough(prefs),7);
  assert.equal(exploredThrough(prefs,7),6);
});

test('legacy records after a gap count once all preceding stages have wins',()=>{
  const prefs={neonBest:56,highScores:{4:27000}};
  assert.equal(unlockedThrough(prefs),1);
  prefs.best=30;
  assert.equal(unlockedThrough(prefs),2);
  prefs.hardBests={hollowBest:50};
  assert.equal(unlockedThrough(prefs),5);
});

test('each first win opens one more island up to the last stage',()=>{
  const prefs={};
  for(const [i,key] of recordKeys.entries()){
    assert.equal(unlockedThrough(prefs),i+1);
    prefs[key]=15+i;
  }
  assert.equal(unlockedThrough(prefs),16);
  assert.equal(exploredThrough(prefs,16),16);
});

test('the newest island stays misty until the first visit, then stays clear',()=>{
  const prefs={};
  const visible=()=>exploredThrough(prefs,unlockedThrough(prefs));
  assert.equal(visible(),1);
  prefs.best=30;
  assert.equal(visible(),1);
  prefs.explored=2;
  assert.equal(visible(),2);
  prefs.hardBests={hollowBest:43};
  assert.equal(visible(),2);
  prefs.unlockAll=true;
  assert.equal(visible(),16);
  clearProgress(prefs);
  assert.equal(visible(),1);
});

test('debug unlock leaves records untouched and reset preserves player settings',()=>{
  const settings={audio:{muted:true,captions:false},difficulty:'veryHard',reduced:true,introSeen:true,other:42};
  const prefs={...settings,unlockAll:true};
  assert.equal(unlockedThrough(prefs),recordKeys.length);
  assert.deepEqual(prefs,{...settings,unlockAll:true});
  Object.assign(prefs,{best:24,picnicBest:199,highScores:{1:8200,16:92000},
    hardBests:{hollowBest:37,highScores:{2:17500}},veryHardBests:{neonBest:40,highScores:{3:24000}},
    explored:[1,2,16]});
  clearProgress(prefs);
  assert.deepEqual(prefs,settings);
  assert.equal(unlockedThrough(prefs),1);
});
