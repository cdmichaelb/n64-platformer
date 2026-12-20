import {test} from 'node:test';
import assert from 'node:assert/strict';
import {patchList,patchById} from '../game/patches.js';
import {patchArt} from '../game/patch-art.js';
import {loadPatches} from '../game/patch-progress.js';
import {loadWardrobe,slots,wearPiece,patchRewards} from '../game/wardrobe.js';
import {loadCollection} from '../game/collection.js';
import {loadRadio,stations} from '../game/radio.js';
import {clearProgress,recordWin} from '../game/progress.js';
import {difficulties} from '../game/difficulty.js';
import {acts} from '../game/acts.js';

const courses=[...Array.from({length:8},(_,i)=>({id:i+1,name:'Island '+(i+1)})),...acts.flat()];
const kites=Array.from({length:72},(_,i)=>i+1);
function load(prefs={}){
  const book=loadPatches(prefs,courses);
  const {data}=book;
  const collection=loadCollection(prefs),radio=loadRadio(prefs,collection.collected);
  const outfit=loadWardrobe(prefs,collection.collected,data.earned.length);
  const sync=()=>book.sync(collection,outfit,radio);
  function win(stage,mode='normal',options={}){
    const run={stage,difficulty:difficulties[mode],elapsed:18,score:500,falls:0,hits:0,...options};
    recordWin(prefs,run);
    book.finish(run);
    sync();
  }
  sync();
  return {data,book,win,sync,radio,outfit,collection};
}

test('all patches have distinct artwork, stable IDs, ten clues and a common concealed face',()=>{
  assert.equal(patchList.length,49);
  assert.equal(patchById.size,49);
  assert.equal(new Set(patchList.map(p=>patchArt(p))).size,49);
  assert.equal(patchList.filter(p=>p.clue).length,10);
  assert.equal(new Set(patchList.map(p=>patchArt(p,true))).size,1);
  assert.equal(Math.max(...patchRewards.map(p=>p.patches)),patchList.length);
});

test('bad or duplicate patch data cannot equip unearned pins or unlock the final reward',()=>{
  const prefs={patches:{earned:['flight','flight','oops','legend'],pinned:[3,'oops','legend','world','flight','flight'],
    streak:-1,weather:[0,1,1,17],clear:['16','3','0',4],dragon:[1,1,3],retries:{'16-1':1.5,foo:400},horn:Infinity}};
  const {book,data,outfit}=load(prefs);
  assert.deepEqual(data.earned,['flight']);
  assert.equal(outfit.patchCount,1);
  assert.deepEqual(data.pinned,['flight']);
  assert.deepEqual(data.weather,[1]);
  assert.deepEqual(data.clear,['3']);
  assert.deepEqual(data.dragon,[1]);
  assert.deepEqual(data.retries,{});
  assert.equal(data.streak+data.horn,0);
  assert.ok(!book.pin('net'));
  for(const id of ['net','perfect','world'])book.award(id);
  assert.ok(book.pin('net') && book.pin('perfect'));
  assert.ok(!book.pin('world'));
  assert.ok(book.pin('net') && book.pin('world'));
  const restored=load(JSON.parse(JSON.stringify({patches:data})));
  assert.deepEqual(restored.data.pinned,['flight','perfect','world']);
  clearProgress(prefs);
  assert.deepEqual(prefs,{});
});

test('old records, kites, shop pieces and calls give credit, debug and isolated scores cannot invent stunts',()=>{
  assert.deepEqual(load({unlockAll:true,highScores:{1:30000}}).data.earned,[]);
  const old={collectedKites:kites,veryHardBests:{best:15.9},hardBests:{hauntBest:200},
    radio:Object.fromEntries(stations.flatMap(s=>s.calls).map(id=>[id,'heard'])),
    wardrobe:{owned:slots.flatMap(s=>s.pieces.filter(p=>p.price).map(p=>p.id))}};
  const {data,book,collection,outfit,radio}=load(old);
  assert.deepEqual(data.earned,['flight','sky','radio','fashion','blink']);
  assert.equal(outfit.patchCount,5);
  assert.ok(wearPiece(outfit,collection.collected,'scarf','patchwork'));
  const progress=book.totals(collection,outfit,radio);
  assert.deepEqual(progress.world,[3,24]);
  assert.deepEqual(progress.storm,[2,24]);
  assert.deepEqual(progress.faster,[1,24]);
  assert.deepEqual(progress.flawless,[0,24]);
  assert.equal(book.nextStop('faster'),'Island 2');
  assert.equal(book.nextStop('flawless'),'Island 1');
});

test('course records, repeat clears, retry counters, dragon eggs and difficulty stay independent',()=>{
  const {data,win,book,sync}=load();
  const first=courses[0];
  for(let i=0;i<4;i++)win(first);
  assert.deepEqual(data.clear,['1']);
  assert.ok(!data.earned.includes('untouchable'));
  win(first,'hard',{falls:1});
  assert.equal(data.streak,0);
  for(let i=0;i<9;i++)book.restart(first);
  book.restart(courses[1]);
  sync();
  assert.ok(!data.earned.includes('retry'));
  book.restart(first);
  sync();
  assert.ok(data.earned.includes('retry'));
  win(first);
  assert.equal(data.retries['1'],undefined);
  win(courses[20],'hard');
  win(courses[21],'veryHard',{falls:1,hits:1});
  assert.deepEqual(data.dragon,[]);
  win(courses[20],'veryHard',{falls:1});
  assert.deepEqual(data.dragon,[1]);
  assert.equal(book.nextStop('dragon'),'Dragon Crown · Act 2');
  for(const stage of courses)win(stage,'hard');
  for(const id of ['hopper','world','untouchable','storm','flawless'])assert.ok(data.earned.includes(id),id);
  for(const id of ['circle','dragon','faster'])assert.ok(!data.earned.includes(id),id);
  for(const stage of courses)win(stage,'veryHard',{equippedKite:1});
  for(const id of ['circle','dragon','faster'])assert.ok(data.earned.includes(id),id);
  assert.equal(data.clear.length,24);
  assert.equal(book.nextStop('flawless'),'');
});

test('spore bounces and ferry calls persist across visits, then pay only once',()=>{
  const saved=load();
  saved.data.spores=5;
  saved.data.horn=4;
  const {data,sync,book,collection,outfit,radio}=load({patches:structuredClone(saved.data)});
  assert.deepEqual(book.totals(collection,outfit,radio).mushroom,[5,10]);
  data.spores+=5;
  data.horn++;
  sync();
  sync();
  assert.deepEqual(data.earned,['mushroom','hello']);
});

test('legend follows the 48th distinct patch and cannot require its own rewards',()=>{
  const {book,data,sync,outfit,collection}=load();
  for(const patch of patchList)if(patch.id!=='weather')book.award(patch.id);
  sync();
  assert.equal(outfit.patchCount,47);
  assert.equal(wearPiece(outfit,collection.collected,'outfit','legend'),false);
  data.weather=Array.from({length:16},(_,i)=>i+1);
  sync();
  sync();
  assert.deepEqual(data.earned.slice(-2),['weather','legend']);
  assert.equal(outfit.patchCount,49);
  assert.ok(wearPiece(outfit,collection.collected,'outfit','legend'));
  assert.deepEqual(outfit.equipped,{outfit:'legend',hat:'crown'});
  assert.equal(load({patches:data}).outfit.patchCount,49);
});
