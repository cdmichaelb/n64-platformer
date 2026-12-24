import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MeshBasicMaterial,Scene,Vector2} from 'three';
import {difficulties,savedDifficulty} from '../game/difficulty.js';
import {bestFor,recordWin,cleared,canPlayActTwo,clearProgress,continueTarget,recordKeys,unlockedThrough} from '../game/progress.js';
import {mapStorm} from '../game/map-storm.js';
import {chainLayout,pageOf,pageSize} from '../game/map-layout.js';
import {islandProgress} from '../game/world-map.js';
import {route,routeHop} from '../game/map-sea.js';
import {kiteDesign,kiteDesigns} from '../game/kite-art.js';
import {butterflyId,islandKites,kiteId,loadCollection} from '../game/collection.js';
import {bankCoins,discoveryFor,loadWardrobe,patchRewards,slots,wearPiece} from '../game/wardrobe.js';
import {patchList} from '../game/patches.js';
import {bay} from '../game/stage.js';
import {acts} from '../game/acts.js';

test('72 distinct kites have separate act trios and preserve all original save IDs',()=>{
  const ids=Array.from({length:72},(_,i)=>i+1);
  assert.deepEqual(kiteDesigns.map(k=>k.id),ids);
  assert.equal(new Set(kiteDesigns.map(k=>k.name)).size,72);
  const order=recordKeys.flatMap((_,i)=>islandKites(i+1));
  assert.deepEqual(order.filter(id=>id<=60),ids.slice(0,60));
  assert.deepEqual(order.filter(id=>id>60),ids.slice(60));
  assert.deepEqual(islandKites(10),[28,64,29,65,30,66]);
  for(const stage of [bay,...acts.flat()]){
    const reversed={...stage,items:stage.items.slice().reverse()};
    const kites=reversed.items.filter(item=>item.kind==='kite').sort((a,b)=>a.x-b.x);
    const offset=stage.act===2?3:0;
    assert.deepEqual(kites.map(item=>kiteId(reversed,item)),islandKites(stage.id).slice(offset,offset+3));
  }
});

test('collection ignores duplicates, invalid IDs, unearned equipment and legacy scores',()=>{
  const prefs={best:20,unlockAll:true,highScores:{1:27000},equippedKite:17};
  for(const invalid of [undefined,null,'all',true,{1:true},[0,-1,73,5.7,null,'1',true]]){
    assert.deepEqual(loadCollection({...prefs,collectedKites:invalid}),{collected:new Set(),equipped:null});
  }
  prefs.collectedKites=[60,1,'17',60,1,0];
  assert.deepEqual(loadCollection(prefs),{collected:new Set([1,60]),equipped:null});
  prefs.equippedKite=60;
  assert.equal(loadCollection(JSON.parse(JSON.stringify(prefs))).equipped,60);
  clearProgress(prefs);
  assert.deepEqual(prefs,{});
});

test('wallet starts at zero and only valid, earned pieces survive a reload',()=>{
  const prefs={best:20,unlockAll:true,highScores:{1:22000},collectedKites:[4],equippedKite:4};
  const {collected}=loadCollection(prefs);
  const empty={coins:0,owned:[],equipped:{}};
  assert.deepEqual(loadWardrobe(prefs,collected),empty);
  for(const coins of [NaN,Infinity,Number.MAX_SAFE_INTEGER+1,-1,12.25,'150',true,null]){
    prefs.wardrobe={coins,owned:'gull',equipped:{scarf:'gull',hat:'cupcake'}};
    assert.deepEqual(loadWardrobe(prefs,collected),empty);
  }
  prefs.wardrobe={coins:7,owned:['gull','gull','comet','mushroom','unknown',9],
    equipped:{scarf:'gull',hat:'mushroom',boots:'gull',outfit:'astronaut',trail:'comet',other:'gull'}};
  assert.deepEqual(loadWardrobe(prefs,collected),{
    coins:7,owned:['gull'],equipped:{scarf:'gull',hat:'mushroom'},
  });
  clearProgress(prefs);
  assert.deepEqual(prefs,{});
});

test('the festival kite requires every distinct design and never counts as a pickup',()=>{
  const collectedKites=kiteDesigns.map(k=>k.id);
  const prefs={collectedKites:[...collectedKites,butterflyId],equippedKite:butterflyId};
  assert.equal(kiteDesign(butterflyId).name,'Prismatic Butterfly');
  assert.deepEqual(loadCollection(prefs),{collected:new Set(collectedKites),equipped:butterflyId});
  prefs.collectedKites[30]=1;
  assert.equal(loadCollection(prefs).equipped,null);
});

test('milestone pieces depend only on earned patches and do not spend coins',()=>{
  const full=new Set(kiteDesigns.map(k=>k.id));
  assert.deepEqual(patchRewards.map(p=>p.patches),[5,10,20,30,40,patchList.length,patchList.length]);
  for(const {slot,id,patches} of patchRewards){
    const prefs={wardrobe:{coins:5000,owned:[id],equipped:{[slot]:id},patchCount:999}};
    const wardrobe=loadWardrobe(prefs,full,patches-1);
    assert.deepEqual(wardrobe.equipped,{});
    assert.equal(wearPiece(wardrobe,full,slot,id),false);
    wardrobe.patchCount=patches;
    assert.equal(wearPiece(wardrobe,full,slot,id),true);
    const saved=JSON.parse(JSON.stringify({wardrobe}));
    assert.equal(saved.wardrobe.patchCount,undefined);
    assert.deepEqual(saved.wardrobe.owned,[]);
    assert.equal(saved.wardrobe.coins,5000);
    assert.equal(loadWardrobe(saved,full,patches).equipped[slot],id);
    assert.deepEqual(loadWardrobe(saved,full).equipped,{});
    if(id==='legend'){
      assert.equal(wardrobe.equipped.hat,'crown');
      assert.ok(wearPiece(wardrobe,full,'hat','aviator'));
      assert.deepEqual(wardrobe.equipped,{outfit:'legend',hat:'aviator'});
    }
  }
});

test('only the bell banks gold, once per run, including replays',()=>{
  const wardrobe=loadWardrobe({},new Set());
  const run={player:{won:false},rings:25,kites:2,score:7500};
  bankCoins(wardrobe,run);
  assert.equal(wardrobe.coins,0);
  run.player.won=true;
  bankCoins(wardrobe,run);
  bankCoins(wardrobe,run);
  assert.equal(wardrobe.coins,25);
  bankCoins(wardrobe,{...run});
  assert.equal(wardrobe.coins,50);
  assert.equal(run.score,7500);
});

test('purchases are permanent, slot-specific, and free to take off and put back on',()=>{
  const kites=new Set(),wardrobe=loadWardrobe({},kites);
  const wear=(slot,id)=>wearPiece(wardrobe,kites,slot,id);
  wardrobe.coins=25;
  assert.equal(wear('hat','gull'),false);
  assert.equal(wear('scarf','missing'),false);
  assert.equal(wear('hat','cupcake'),false);
  assert.equal(wear('scarf','gull'),true);
  assert.equal(wardrobe.coins,0);
  assert.equal(wear('scarf','gull'),false);
  assert.equal(wear('scarf','original'),true);
  assert.equal(wear('scarf','gull'),true);
  wardrobe.coins=225;
  assert.equal(wear('hat','cupcake'),true);
  assert.equal(wear('trail','bubble'),true);
  assert.deepEqual(wardrobe,{coins:0,owned:['gull','cupcake','bubble'],
    equipped:{scarf:'gull',hat:'cupcake',trail:'bubble'}});
  assert.deepEqual(loadWardrobe(JSON.parse(JSON.stringify({wardrobe})),kites),wardrobe);
});

test('island pieces need their own kite and can never be bought with coins',()=>{
  const kites=new Set(),wardrobe=loadWardrobe({wardrobe:{coins:12043}},kites);
  for(const [slot,id,kite,name] of [['hat','mushroom',4,'Spot Cap'],['outfit','astronaut',29,'Saturn'],
    ['trail','comet',15,'Meteor Dash']]){
    assert.equal(kiteDesigns[kite-1].name,name);
    assert.equal(discoveryFor(kite).id,id);
    assert.equal(wearPiece(wardrobe,kites,slot,id),false);
    kites.add(kite);
    assert.ok(wearPiece(wardrobe,kites,slot,id));
    assert.equal(wardrobe.coins,12043);
    assert.equal(loadWardrobe({wardrobe},kites).equipped[slot],id);
  }
  for(const {slot,pieces} of slots){
    for(const {id} of pieces){
      if(wardrobe.equipped[slot]!==id && !(id==='original' && !wardrobe.equipped[slot]))
        assert.ok(wearPiece(wardrobe,kites,slot,id));
    }
  }
  assert.equal(new Set(wardrobe.owned).size,7);
});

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

test('legacy full-stage wins still open the next island up to the last stage',()=>{
  const prefs={};
  for(const [i,key] of recordKeys.entries()){
    assert.equal(unlockedThrough(prefs),i+1);
    prefs[key]=15+i;
  }
  assert.equal(unlockedThrough(prefs),16);
});

const throughMarket=()=>Object.fromEntries(recordKeys.slice(0,12).map(key=>[key,50]));
const finish=(prefs,id,act,mode='normal',elapsed=120,score=50000)=>
  recordWin(prefs,{stage:{id,act},difficulty:difficulties[mode],elapsed,score});

test('Continue respects saved course and act locks, legacy clears and resets',()=>{
  const courses=[...Array.from({length:8},(_,i)=>({id:i+1})),...acts.flat()];
  const target=prefs=>continueTarget(prefs,courses);
  assert.equal(target({introSeen:true,unlockAll:true,playSeconds:0}),null);
  assert.equal(target({collectedKites:[2]}),courses[0]);
  assert.equal(target({continueAt:{id:16,act:2}}),null);
  assert.equal(target({best:30,continueAt:{id:1}}),courses[0]);
  assert.equal(target({hardBests:{best:20},continueAt:{id:15,act:2}}),courses[1]);
  const prefs={...throughMarket(),continueAt:{id:13,act:2},graphics:{shadows:false}};
  const [first,second]=acts[4];
  assert.equal(target(prefs),first);
  finish(prefs,13,1,'veryHard');
  assert.equal(target(prefs),second);
  delete prefs.continueAt;
  assert.equal(target(prefs),second);
  prefs.assistedClears=['13-2'];
  assert.equal(target(prefs),acts[5][0]);
  prefs.clockBest=prefs.dragonBest=prefs.picnicBest=30;
  finish(prefs,16,2);
  assert.equal(target(prefs),courses.at(-1));
  prefs.continueAt={id:1};
  clearProgress(prefs);
  assert.equal(target(prefs),null);
  assert.deepEqual(prefs,{graphics:{shadows:false}});
});

test('both acts gate the next island and a saved first act can be finished on another difficulty',()=>{
  let prefs=Object.fromEntries(recordKeys.slice(0,8).map(key=>[key,50]));
  for(let id=9;id<=16;id++){
    assert.equal(unlockedThrough(prefs),id);
    assert.equal(canPlayActTwo(prefs,id),false);
    finish(prefs,id,1,'hard');
    prefs=JSON.parse(JSON.stringify(prefs));
    assert.equal(canPlayActTwo(prefs,id),true);
    assert.equal(unlockedThrough(prefs),id);
    assert.equal(cleared(prefs,id,2),false);
    finish(prefs,id,2,'veryHard');
    assert.equal(cleared(prefs,id,2),true);
    assert.equal(unlockedThrough(prefs),Math.min(id+1,16));
  }
});

test('legacy full clears retain their own records and Picnic times remain comparable',()=>{
  const prefs={...throughMarket(),reefBest:350,hardBests:{highScores:{14:125000}},
    veryHardBests:{dragonBest:255},picnicBest:199,highScores:{16:81000}};
  assert.equal(unlockedThrough(prefs),16);
  for(let id=9;id<=15;id++){
    assert.ok(cleared(prefs,id,1) && cleared(prefs,id,2));
    assert.equal(bestFor(prefs,{id,act:1}).time,undefined);
    assert.equal(bestFor(prefs.hardBests,{id,act:2}).score,undefined);
    finish(prefs,id,1);
  }
  assert.equal(prefs.hauntBest,50);
  assert.equal(prefs.lanternBest,50);
  assert.equal(prefs.reefBest,350);
  assert.equal(prefs.hardBests.highScores[14],125000);
  assert.equal(prefs.veryHardBests.dragonBest,255);
  assert.ok(canPlayActTwo(prefs,16));
  assert.equal(cleared(prefs,16,2),false);
  assert.deepEqual(finish(prefs,16,1,'normal',205,83000),{record:false,high:true,time:199,score:83000});
  assert.deepEqual(finish(prefs,16,2,'normal',210,65000),{record:true,high:true,time:210,score:65000});
});

test('island badges count actual bells across difficulties and only that island’s kites',()=>{
  const prefs={unlockAll:true,hauntBest:220,picnicBest:100};
  const collected=new Set([1,2,4,25,61,64,66,60]);
  const badge=stage=>islandProgress(prefs,stage,collected);
  assert.deepEqual(badge(bay),{bells:0,goals:1,kites:2,total:3});
  finish(prefs,1,undefined,'hard');
  assert.equal(badge(bay).bells,1);
  const [[manor],[station]]=acts;
  assert.deepEqual(badge(manor),{bells:2,goals:2,kites:2,total:6});
  assert.deepEqual(badge(station),{bells:0,goals:2,kites:2,total:6});
  finish(prefs,10,1,'hard');
  finish(prefs,10,1,'normal');
  assert.equal(badge(station).bells,1);
  finish(prefs,10,2,'veryHard');
  assert.equal(badge(station).bells,2);
  const [picnic]=acts.at(-1);
  assert.deepEqual(badge(picnic),{bells:1,goals:2,kites:1,total:6});
  prefs.assistedClears=['16-2'];
  assert.equal(badge(picnic).bells,2);
  clearProgress(prefs);
  collected.clear();
  assert.deepEqual(badge(picnic),{bells:0,goals:2,kites:0,total:6});
});

test('act records are independent by time, score, island and speed, and reset with progress',()=>{
  const prefs={...throughMarket(),unlockAll:true};
  assert.equal(canPlayActTwo(prefs,13),true);
  assert.equal(cleared(prefs,13,1),false);
  finish(prefs,13,2);
  delete prefs.unlockAll;
  assert.equal(unlockedThrough(prefs),13);
  assert.equal(canPlayActTwo(prefs,13),false);
  finish(prefs,13,1,'normal',140,60000);
  finish(prefs,13,1,'hard',110,45000);
  assert.deepEqual(finish(prefs,13,1,'normal',100,59000),{record:true,high:false,time:100,score:60000});
  assert.deepEqual(bestFor(prefs.hardBests,{id:13,act:1}),{time:110,score:45000});
  assert.deepEqual(bestFor(prefs,{id:13,act:2}),{time:120,score:50000});
  assert.equal(cleared(prefs,14,1),false);
  clearProgress(prefs);
  assert.deepEqual(prefs,{});
});

test('the three zigzag routes keep every island accessible in both orientations',()=>{
  assert.equal(pageSize,6);
  assert.deepEqual(recordKeys.map((_,i)=>pageOf(i+1)),[0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2]);
  for(const [w,h] of [[320,568],[390,844],[768,1024],[568,320],[1024,768],[900,900],[1366,768],[2560,1080]]){
    const {unit,anchors}=chainLayout(w,h);
    assert.equal(anchors.length,16);
    assert.notDeepEqual(anchors.slice(0,6),anchors.slice(6,12));
    for(const [i,{x,y}] of anchors.entries()){
      assert.ok(x>5.25*unit && x<w-5.25*unit);
      assert.ok(y>5.36*unit && y+3.15*unit<h*.865);
      for(let j=pageOf(i+1)*pageSize;j<i;j++){
        const dx=Math.abs(x-anchors[j].x),dy=Math.abs(y-anchors[j].y);
        assert.ok(dx>=10.5*unit || dy>=8.5*unit,'Clear hit targets for '+(j+1)+' and '+(i+1)+' at '+w+'×'+h);
      }
    }
  }
});

test('saved islands start clear and new unlocks animate until the last cloud lifts',t=>{
  // The lightning canvas stays idle during this short sequence.
  globalThis.document={createElement:()=>({getContext:()=>({})})};
  t.after(()=>{delete globalThis.document;});
  const scene=new Scene(),centers=Array.from({length:4},()=>new Vector2());
  const draw=mapStorm(scene,centers,new Vector2(),{value:0},2);
  const [storm]=scene.children;
  const {clear:{value:clear},unfinished}=storm.material.uniforms;
  assert.deepEqual([...clear],[1,1,0,0]);
  assert.equal(unfinished.value,1,'Only the first island has a wider clearing on load');
  assert.equal(draw(.1,false,3),false);
  assert.equal(unfinished.value,2,'The second clearing expands while the third island opens');
  assert.ok(clear[2]>0 && clear[2]<1);
  assert.equal(clear[3],0);
  assert.equal(draw(.8,false,3),true);
  assert.deepEqual([...clear],[1,1,1,0]);
  assert.equal(draw(.1,false,4),false);
  assert.ok(storm.visible && clear[3]>0 && clear[3]<1);
  assert.equal(draw(.8,false,4),true);
  assert.equal(storm.visible,true,'Unlocking the final island leaves the surrounding storm');
  assert.equal(draw(.3,false,4,0,true),false);
  assert.ok(storm.visible && storm.material.uniforms.sweep.value>0);
  assert.equal(draw(.8,false,4,0,true),true);
  assert.equal(storm.visible,false);
  draw(0,true,1);
  assert.deepEqual([...clear],[1,0,0,0]);
  assert.equal(unfinished.value,0,'Reset leaves only the original starting clearing');
  assert.equal(draw(0,true,3),true);
  assert.deepEqual([...clear],[1,1,1,0]);
  assert.equal(unfinished.value,2);
});

test('completed pages stay clear while later pages retain their own storms',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({})})};
  t.after(()=>{delete globalThis.document;});
  const scene=new Scene(),centers=recordKeys.map(()=>new Vector2());
  const draw=mapStorm(scene,centers,new Vector2(60,34),{value:0},7,false);
  const storm=scene.getObjectByName('Storm');
  const {unfinished}=storm.material.uniforms;
  draw(0,false,7,0);
  assert.equal(storm.visible,false);
  draw(0,false,7,1);
  assert.equal(storm.visible,true);
  assert.equal(unfinished.value,6);
  draw(.5,false,13,1);
  assert.ok(storm.visible && storm.material.uniforms.sweep.value>0);
  assert.equal(unfinished.value,11,'The outgoing page keeps its clearings during the sweep');
  assert.equal(draw(0,true,13,1),true);
  assert.equal(storm.visible,false);
  draw(0,true,13,2);
  assert.equal(unfinished.value,12,'The new page starts with no completed islands');
  draw(0,true,16,2);
  assert.equal(storm.visible,true);
  draw(0,true,16,2,true);
  assert.equal(storm.visible,false);
  draw(0,true,1,0);
  assert.equal(storm.visible,true);
  draw(.1,false,8,1);
  assert.equal(unfinished.value,7,'Continuing straight through Stage 7 clears its water on return');
});

test('Pip takes three hops along the dotted curves, including turns and leftward crossings',()=>{
  const centers=[[-9,10],[9,10],[9,-10],[-9,-10]].map(p=>new Vector2(...p));
  const {legs}=route(new Scene(),new MeshBasicMaterial(),centers,false,new Vector2(36,22));
  assert.equal(legs.length,3);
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
