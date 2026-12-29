import {recordKeys} from './progress.js';

// Keep progress at its original key and shape so existing installs migrate
// in place. Ghosts have their own, much larger, disposable replay records.
export const profileKey='kitewake.1';
const mirror=profileKey+'.backup',previous=profileKey+'.previous';
const version=1;
const object=value=>value!==null && typeof value==='object' && !Array.isArray(value);

// FNV-1a over the serialized profile detects accidental corruption, including
// damage that still parses as JSON. It is not an anti-cheat mechanism.
function checksum(text){
  let hash=2166136261;
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
  return (hash>>>0).toString(16).padStart(8,'0');
}

export function encodeProfile(prefs){
  // Desktop reads rejoin an account's progress with machine-local settings.
  // Keep the bytes identical regardless of which group was read first.
  const keys=Object.keys(prefs).filter(key=>key!=='_save').sort();
  const data=Object.fromEntries(keys.map(key=>[key,prefs[key]]));
  data._save={version,checksum:checksum(JSON.stringify(data))};
  return JSON.stringify(data);
}

// The collection, wardrobe, patches, bindings and radio loaders already
// validate their own entries. Validate containers that the game mutates
// directly and audio values that would otherwise reach Web Audio as NaN.
function usable(data){
  const numeric=n=>n==null || Number.isFinite(n);
  for(const records of [data,data.hardBests,data.veryHardBests]){
    if(records===undefined)continue;
    if(!object(records) || !recordKeys.every(key=>numeric(records[key])))return false;
    if(records.highScores!==undefined && (!object(records.highScores) ||
        !Object.values(records.highScores).every(numeric)))return false;
    if(records.acts!==undefined && (!object(records.acts) ||
        !Object.values(records.acts).every(row=>object(row) && numeric(row.score) && numeric(row.time))))return false;
  }
  for(const key of ['audio','patches','radio','wardrobe','controls','continueAt']){
    if(data[key]!==undefined && !object(data[key]))return false;
  }
  if(data.collectedKites!==undefined && !Array.isArray(data.collectedKites))return false;
  for(const key of ['master','effects','voice','score','ambience']){
    const level=data.audio?.[key];
    if(level!==undefined && !(Number.isFinite(level) && level>=0 && level<=1))return false;
  }
  return !Object.hasOwn(data.audio??{},'__proto__');
}

function parse(raw){
  try{
    const data=JSON.parse(raw);
    if(!object(data))return {};
    const meta=data._save;
    if(meta!==undefined){
      if(meta?.version>version)return {newer:true};
      delete data._save;
      if(meta?.version!==version || meta.checksum!==checksum(JSON.stringify(data)))return {};
    }
    return usable(data)?{data,empty:meta===undefined && !Object.keys(data).length}:{};
  }catch{return {};}
}
export const decodeProfile=raw=>parse(raw).data??null;

function write(store,key,raw){
  store.setItem(key,raw);
  if(store.getItem(key)!==raw)throw new Error('Incomplete profile write');
}

export function createProfileStore(storage=()=>localStorage){
  let expected,status='ok',blocked,recovering;

  function load(){
    expected=blocked=recovering=undefined;
    status='ok';
    let data={};
    try{
      const store=storage();
      const slots=[profileKey,mirror,previous].map(key=>{
        try{
          const raw=store.getItem(key)??null;
          return {raw,...parse(raw)};
        }catch{return {unreadable:true};}
      });
      expected=slots[0].raw;
      if(slots.some(slot=>slot.newer)){
        blocked=status='newer';
        return slots[0].data??data;
      }
      const good=slots.find(slot=>slot.data && !slot.empty)??slots.find(slot=>slot.data);
      const unreadable=slots.some(slot=>slot.unreadable);
      if(unreadable && good!==slots[0]){
        // A locked file may hold newer progress. Offer a readable snapshot
        // for the session, but never replace an inaccessible original.
        blocked=status='unavailable';
        return good?.data??data;
      }
      if(!good){
        if(slots.some(slot=>slot.raw!==null))blocked=status='damaged';
        return data;
      }
      data=good.data;
      // Repair the primary before touching the only usable backup. A failed
      // repair still returns the recovered profile for this session.
      if(good!==slots[0]){
        recovering=good.raw;
        write(store,profileKey,good.raw);
        recovering=undefined;
        expected=good.raw;
        status='recovered';
      }
      if(unreadable)status='no-backup';
      else if(slots[1].raw!==expected){
        try{write(store,mirror,expected);}
        catch{status='no-backup';}
      }
    }catch{status='unavailable';}
    return data;
  }

  function save(prefs,{reset=false}={}){
    if(blocked && !(blocked==='damaged' && reset))return false;
    try{
      const store=storage(),current=store.getItem(profileKey)??null;
      // Never overwrite another tab's progress, or an unread profile after
      // access was blocked during startup.
      if(expected===undefined){
        if(current!==null || store.getItem(mirror)!=null || store.getItem(previous)!=null){
          blocked=status='conflict';
          return false;
        }
        expected=null;
      }
      if(expected!==current){
        blocked=status='conflict';
        return false;
      }
      const raw=encodeProfile(prefs);
      if(!decodeProfile(raw))throw new Error('Invalid profile');
      if(reset){
        // Remove pre-reset snapshots so a later recovery cannot undo a
        // confirmed reset. Keep the primary until the atomic replacement.
        if(recovering){
          write(store,profileKey,recovering);
          expected=recovering;
          recovering=undefined;
        }
        store.removeItem(previous);
        store.removeItem(mirror);
      }
      if(raw!==expected){
        try{write(store,profileKey,raw);}
        catch(error){
          // An optional historical copy must not crowd out new progress.
          // Only sacrifice it when two identical healthy copies remain.
          if(error.name!=='QuotaExceededError' || reset || !decodeProfile(current) ||
              store.getItem(mirror)!==current || !store.getItem(previous))throw error;
          store.removeItem(previous);
          write(store,profileKey,raw);
        }
        expected=raw;
      }
      blocked=recovering=undefined;
      try{
        if(store.getItem(mirror)!==raw)write(store,mirror,raw);
        if(!reset && current!==raw && decodeProfile(current))write(store,previous,current);
        status='ok';
      }catch{status='no-backup';}
      return true;
    }catch{status='unavailable';return false;}
  }

  return {load,save,get status(){return status;}};
}
