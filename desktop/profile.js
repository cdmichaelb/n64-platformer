import {decodeProfile,encodeProfile,profileKey} from '../game/profile-store.js';
import {patchList} from '../game/patches.js';

const local=new Set(['graphics','vibration','deadZone','controls','reduced','galeTips',
  'landingShadow','audio','ghostMode','weather']);
const settings='settings';
const select=(data,machine)=>Object.fromEntries(Object.entries(data).filter(([key])=>
  key!=='unlockAll' && key!=='codes' && local.has(key)===machine));

// Steam Auto-Cloud sees only the primary progress file. The two backups
// stay on this PC and contain the full profile, including local options.
export function desktopProfile(files){
  // A profile handle belongs to one account for its whole lifetime. Only
  // expose changed settings after progress commits as well. Otherwise a
  // partial write looks like a different player's save on the next retry.
  let committed,stored;
  function options(){
    if(committed)return committed;
    stored=files.Read(settings)??null;
    let data=decodeProfile(stored);
    if(!data){
      // This machine's backups may still have the missing display and
      // input settings. Never replace newer Cloud progress with those files.
      for(const suffix of ['.backup','.previous']){
        try{data=decodeProfile(files.Read(profileKey+suffix));}catch{continue;}
        if(data)break;
      }
    }
    committed=select(data??{},true);
    return committed;
  }

  return {
    getItem(key){
      const raw=files.Read(key)??null;
      if(key!==profileKey || !raw)return raw;
      const data=decodeProfile(raw);
      if(!data || !Object.keys(data).length)return raw; // Let the store decide whether to recover or block.
      return encodeProfile({...select(data,false),...options()});
    },
    setItem(key,raw){
      if(key!==profileKey)return files.Write(key,raw);
      const data=decodeProfile(raw);
      if(!data)throw new Error('Invalid desktop profile');
      const before=options(),next=select(data,true);
      const localRaw=encodeProfile(next),progress=encodeProfile(select(data,false));
      const changed=stored!==localRaw;
      if(changed)files.Write(settings,localRaw);
      try{
        if(changed && files.Read(settings)!==localRaw)throw new Error('Incomplete settings write');
        files.Write(key,progress);
        if(changed && files.Read(key)!==progress)throw new Error('Incomplete progress write');
      }catch(error){
        if(changed){
          // Keep the previous view even if the disk has no space to roll
          // back. Force a settings rewrite on the next successful save.
          stored=null;
          try{files.Write(settings,encodeProfile(before));}catch{}
        }
        throw error;
      }
      committed=next;
      stored=localRaw;
    },
    removeItem(key){files.Remove(key);},
  };
}

// Queue only earned, known patch IDs. The native client checks existing
// Steam unlocks and owns store callbacks/retries. Reconcile again on boot.
export function achievementSync(submit){
  const sent=new Set();
  return earned=>{
    if(!Array.isArray(earned))return;
    const pending=patchList.filter(({id})=>earned.includes(id) && !sent.has(id)).map(p=>p.id);
    if(!pending.length)return;
    try{
      if(submit(pending)===false)return;
      for(const id of pending)sent.add(id);
    }catch{} // Steam availability must never determine whether a save succeeded.
  };
}
