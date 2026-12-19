import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MeshBasicMaterial,Scene,Vector2} from 'three';
import {savedDifficulty} from '../game/difficulty.js';
import {clearProgress,recordKeys,unlockedThrough} from '../game/progress.js';
import {mapStorm} from '../game/map-storm.js';
import {route,routeHop} from '../game/map-sea.js';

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
});

test('saved islands start clear and new unlocks animate until the last cloud lifts',t=>{
  // The lightning canvas stays idle during this short sequence.
  globalThis.document={createElement:()=>({getContext:()=>({})})};
  t.after(()=>{delete globalThis.document;});
  const scene=new Scene(),centers=Array.from({length:4},()=>new Vector2());
  const draw=mapStorm(scene,centers,new Vector2(),{value:0},2);
  const [storm]=scene.children;
  const clear=storm.material.uniforms.clear.value;
  assert.deepEqual([...clear],[1,1,0,0]);
  assert.equal(draw(.1,false,3),false);
  assert.ok(clear[2]>0 && clear[2]<1);
  assert.equal(clear[3],0);
  assert.equal(draw(.8,false,3),true);
  assert.deepEqual([...clear],[1,1,1,0]);
  assert.equal(draw(.1,false,4),false);
  assert.ok(storm.visible && clear[3]>0 && clear[3]<1);
  assert.equal(draw(.8,false,4),true);
  assert.equal(storm.visible,false);
  draw(0,true,1);
  assert.deepEqual([...clear],[1,0,0,0]);
  assert.equal(draw(0,true,3),true);
  assert.deepEqual([...clear],[1,1,1,0]);
});

test('Pip takes three hops along the dotted curves, including turns and leftward crossings',()=>{
  const centers=[[-9,10],[9,10],[9,-10],[-9,-10]].map(p=>new Vector2(...p));
  const {legs}=route(new Scene(),new MeshBasicMaterial(),centers,false,new Vector2(36,22));
  assert.equal(legs.length,3); // The fading trail beyond the last island is decorative.
  for(const [i,{curve,steps}] of legs.entries()){
    const at=t=>routeHop(legs,i,i+1,t);
    assert.ok(at(0).point.equals(curve.v0));
    assert.equal(at(0).lift,0);
    for(let hop=0;hop<3;hop++){
      const start=hop*.37;
      assert.ok(at(start+.08).vy>0 && at(start+.24).vy<0);
      assert.ok(at(start+.16).lift>1);
      const landing=at(start+.34);
      assert.equal(landing.lift,0);
      const dot=Math.round(steps*(hop+1)/3);
      assert.ok(landing.point.distanceTo(curve.getPointAt(dot/steps))<1e-6);
    }
    assert.equal(at(1.2),null);
  }
  assert.ok(routeHop(legs,1,2,.53).point.x>centers[1].x);
  assert.ok(routeHop(legs,2,3,.53).heading<0);
  // A legacy save can unlock the whole row and its turn at once.
  assert.ok(routeHop(legs,0,3,.53).point.x>centers[1].x);
  assert.equal(routeHop(legs,0,3,2.4),null);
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
