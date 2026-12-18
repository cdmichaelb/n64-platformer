import {difficulties} from './difficulty.js';

export const recordKeys=['best','hollowBest','neonBest','frostBest','cinderBest','desertBest','jungleBest',
  'cakeBest','hauntBest','orbitBest','ridgeBest','lanternBest','reefBest','clockBest','dragonBest','picnicBest'];

const positive=value=>Number.isFinite(value) && value>0;
const won=(records,id)=>positive(records?.[recordKeys[id-1]]) || positive(records?.highScores?.[id]);
const recordGroups=Object.values(difficulties).map(mode=>mode.records).filter(Boolean);
const completed=(prefs,id)=>won(prefs,id) || recordGroups.some(key=>won(prefs[key],id));

// Older saves can contain isolated late-stage records. Keep those records,
// but require a win on every earlier island before opening the next one.
export function unlockedThrough(prefs){
  if(prefs.unlockAll===true)return recordKeys.length;
  let id=1;
  while(id<recordKeys.length && completed(prefs,id))id++;
  return id;
}

// All preceding islands have been visited. The newest can still be misty
// until Pip arrives, unless this is a completed route or a debug unlock.
export function exploredThrough(prefs,unlocked){
  if(prefs.unlockAll===true || prefs.explored===unlocked || completed(prefs,unlocked))return unlocked;
  return Math.max(1,unlocked-1);
}

export function clearProgress(prefs){
  for(const key of recordKeys)delete prefs[key];
  delete prefs.highScores;
  for(const key of recordGroups)delete prefs[key];
  delete prefs.unlockAll;
  delete prefs.explored;
}
