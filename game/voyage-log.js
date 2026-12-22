import {bestFor,recordKeys} from './progress.js';
import {difficulties} from './difficulty.js';

const valid=n=>Number.isFinite(n) && n>0 && n<Number.MAX_SAFE_INTEGER;
const modes=Object.values(difficulties);

// Only combine comparable records. An old unsplit crossing counts toward
// progress but its time and score don't belong to either of today's acts.
export function courseRecords(prefs,courses){
  return modes.map(({label,records})=>{
    const group=records?prefs[records]:prefs;
    const rows=courses.map(stage=>{
      const {time,score}=bestFor(group,stage);
      return {stage,time:valid(time)?time:0,score:valid(score)?score:0};
    });
    const count=rows.filter(row=>row.time || row.score).length;
    const time=rows.reduce((sum,row)=>sum+row.time,0);
    const score=rows.reduce((sum,row)=>sum+row.score,0);
    return {label,rows,count,time,score};
  });
}

// Before the play clock existed each saved time proved at least one run.
// Preserve this lower bound (including retired routes) and label it as such.
export function trackPlaytime(prefs,courses){
  if(!valid(prefs.playSeconds) && prefs.playSeconds!==0){
    const records=courseRecords(prefs,courses);
    let elapsed=records.reduce((sum,row)=>sum+row.time,0);
    const partial=records.some(row=>row.count>0) || Boolean(prefs.assistedClears?.length);
    for(const {records:key} of modes){
      const group=key?prefs[key]:prefs;
      for(const old of recordKeys.slice(8,15)){
        if(valid(group?.[old]))elapsed+=group[old];
      }
    }
    if(partial || elapsed)prefs.partialPlaytime=true;
    prefs.playSeconds=elapsed;
  }
  // The race clock already excludes menus, pre-start idling, difficulty
  // scaling and the celebration. Sample deltas so a save at a pickup or
  // pause, then another at the bell, can never count those seconds twice.
  let previous,last=0;
  const delta=run=>run?Math.max(0,run.elapsed-(previous===run?last:0)):0;
  return {
    due:run=>delta(run)>=15,
    sample(run){
      const seconds=delta(run);
      if(seconds>0)prefs.playSeconds=(prefs.playSeconds??0)+seconds;
      previous=run;
      last=run?.elapsed??0;
    },
  };
}

export function duration(seconds){
  const s=Math.floor((seconds??0)+1e-8);
  const two=n=>String(n).padStart(2,'0');
  return Math.floor(s/3600)+':'+two(Math.floor(s/60)%60)+':'+two(s%60);
}

export function clock(t){
  const ticks=Math.round(t*100);
  return Math.floor(ticks/6000)+':'+((ticks%6000)/100).toFixed(2).padStart(5,'0');
}
