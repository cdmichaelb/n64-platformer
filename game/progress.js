import {difficulties} from './difficulty.js';

export const recordKeys=['best','hollowBest','neonBest','frostBest','cinderBest','desertBest','jungleBest',
  'cakeBest','hauntBest','orbitBest','ridgeBest','lanternBest','reefBest','clockBest','dragonBest','picnicBest'];

// The original Picnic is still played in full as Act 1. Keep its records
// comparable. Times for the old, unsplit islands 9-15 stay in their own slots.
const actKey=(id,act)=>act && !(id===16 && act===1) ? id+'-'+act : null;
const positive=value=>Number.isFinite(value) && value>0;
export function bestFor(records,{id,act}){
  const key=actKey(id,act);
  if(key)return records?.acts?.[key]??{};
  return {time:records?.[recordKeys[id-1]],score:records?.highScores?.[id]};
}

export function recordWin(prefs,run){
  const group=run.difficulty.records;
  const records=group ? (prefs[group]??={}) : prefs;
  const {id,act}=run.stage;
  const best=bestFor(records,run.stage);
  const record=!positive(best.time) || run.elapsed<best.time;
  const high=!positive(best.score) || run.score>best.score;
  const time=record?run.elapsed:best.time;
  const score=high?run.score:best.score;
  const key=actKey(id,act);
  if(key)(records.acts??={})[key]={time,score};
  else {
    records[recordKeys[id-1]]=time;
    (records.highScores??={})[id]=score;
  }
  return {record,high,time,score};
}

const recordGroups=Object.values(difficulties).map(mode=>mode.records).filter(Boolean);
export function clearedIn(records,id,act){
  const won=({time,score})=>positive(time) || positive(score);
  // Legacy full crossings count for both halves, but their scores and
  // times belong to the original route.
  const legacy=act && id>=9 && id<=15;
  return won(bestFor(records,{id,act})) || (legacy && won(bestFor(records,{id})));
}

export function cleared(prefs,id,act){
  return [prefs,...recordGroups.map(key=>prefs[key])].some(records=>clearedIn(records,id,act));
}

export function canPlayActTwo(prefs,id){
  return prefs.unlockAll===true || cleared(prefs,id,1);
}

// Older saves can contain isolated late-stage records. Keep those records,
// but require a win on every earlier island before opening the next one.
export function unlockedThrough(prefs){
  if(prefs.unlockAll===true)return recordKeys.length;
  let id=1;
  while(id<recordKeys.length && (id<9 ? cleared(prefs,id) :
    cleared(prefs,id,1) && cleared(prefs,id,2)))id++;
  return id;
}

export function clearProgress(prefs){
  for(const key of recordKeys)delete prefs[key];
  delete prefs.acts;
  delete prefs.highScores;
  for(const key of recordGroups)delete prefs[key];
  delete prefs.unlockAll;
  delete prefs.explored;
  delete prefs.collectedKites;
  delete prefs.equippedKite;
  delete prefs.wardrobe;
  delete prefs.radio;
  delete prefs.patches;
}
