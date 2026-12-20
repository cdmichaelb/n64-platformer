import {patchById,patchList} from './patches.js';
import {cleared,clearedIn} from './progress.js';
import {slots,priceFor} from './wardrobe.js';
import {stations} from './radio.js';
import {kiteCount} from './collection.js';
import {difficulties} from './difficulty.js';

const array=value=>Array.isArray(value)?value:[];
const unique=(value,valid)=>[...new Set(array(value).filter(valid))];
const count=(n,max)=>Number.isInteger(n) && n>0?Math.min(n,max):0;
const courseKey=s=>s.act?s.id+'-'+s.act:String(s.id);
const gear=slots.flatMap(s=>s.pieces.filter(p=>p.price || p.kite));
const calls=stations.flatMap(s=>s.calls);

// Only facts the old save proves can earn a patch retroactively. A debug
// unlock, preview festival or a high score alone proves no stunt or catch.
export function loadPatches(prefs,courses){
  const raw=prefs.patches??{};
  const earned=unique(raw.earned,id=>patchById.has(id) && id!=='legend');
  if(earned.length===patchList.length-1)earned.push('legend');
  const keys=courses.map(courseKey);
  const data={
    earned,pinned:unique(raw.pinned,id=>earned.includes(id)).slice(0,3),
    weather:unique(raw.weather,n=>Number.isInteger(n) && n>0 && n<=16),
    clear:unique(raw.clear,key=>keys.includes(key)),
    dragon:unique(raw.dragon,act=>act===1 || act===2),
    streak:count(raw.streak,5),horn:count(raw.horn,5),spores:count(raw.spores,10),
    seen:count(raw.seen,earned.length),
    retries:Object.fromEntries(keys.filter(key=>count(raw.retries?.[key],10))
      .map(key=>[key,count(raw.retries[key],10)])),
  };
  function award(id){
    if(!patchById.has(id) || earned.includes(id) || id==='legend')return;
    earned.push(id);
    if(earned.length===patchList.length-1)earned.push('legend');
  }
  function pin(id){
    const i=data.pinned.indexOf(id);
    if(i!==-1)data.pinned.splice(i,1);
    else if(earned.includes(id) && data.pinned.length<3)data.pinned.push(id);
    else return false;
    return true;
  }
  // Find one useful destination without turning the book into another map.
  function nextStop(id){
    const pending={
      world:s=>!cleared(prefs,s.id,s.act),
      storm:s=>!clearedIn(prefs.hardBests,s.id,s.act),
      faster:s=>!clearedIn(prefs.veryHardBests,s.id,s.act),
      weather:s=>!data.weather.includes(s.id),
      flawless:s=>!data.clear.includes(courseKey(s)),
      dragon:s=>s.id===15 && !data.dragon.includes(s.act),
    };
    if(!Object.hasOwn(pending,id))return '';
    const s=courses.find(pending[id]);
    if(!s)return '';
    return s.name+(s.act && id!=='weather'?' · Act '+s.act:'');
  }
  function totals(collection,wardrobe,log){
    const kites=collection.collected;
    const won=s=>cleared(prefs,s.id,s.act);
    const wins=records=>courses.filter(s=>clearedIn(records,s.id,s.act)).length;
    return {
      flight:[Math.min(kites.size,1),1],hopper:[courses.slice(0,6).filter(won).length,6],
      world:[courses.filter(won).length,courses.length],sky:[kites.size,kiteCount],
      radio:[calls.filter(id=>log[id]==='heard').length,calls.length],
      weather:[data.weather.length,16],untouchable:[data.streak,5],dragon:[data.dragon.length,2],
      mushroom:[data.spores,10],
      hello:[data.horn,5],retry:[Math.max(0,...Object.values(data.retries)),10],
      fashion:[gear.filter(p=>priceFor(wardrobe,kites,p)===0).length,gear.length],
      storm:[wins(prefs.hardBests),courses.length],faster:[wins(prefs.veryHardBests),courses.length],
      flawless:[data.clear.length,courses.length],legend:[Math.min(earned.length,patchList.length-1),patchList.length-1],
    };
  }
  function sync(collection,wardrobe,log){
    for(const [id,[n,max]] of Object.entries(totals(collection,wardrobe,log)))if(n===max)award(id);
    const bay=prefs.veryHardBests?.best;
    if(Number.isFinite(bay) && bay>0 && bay<16)award('blink');
    wardrobe.patchCount=earned.length;
  }
  function finish(run){
    const s=run.stage,key=courseKey(s);
    delete data.retries[key];
    if(!run.falls){
      data.streak=Math.min(5,data.streak+1);
      if(!data.clear.includes(key))data.clear.push(key);
    }else data.streak=0;
    if(s.id===15 && run.difficulty===difficulties.veryHard && !run.hits && !data.dragon.includes(s.act))
      data.dragon.push(s.act);
    if(s.id===16 && s.act===2 && run.equippedKite===1)award('circle');
  }
  function restart(stage){
    const key=courseKey(stage);
    data.retries[key]=Math.min(10,(data.retries[key]??0)+1);
  }
  return {data,award,pin,totals,sync,finish,restart,nextStop};
}
