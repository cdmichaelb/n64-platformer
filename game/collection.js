// Keep the original 60 save IDs, including equipped sails and gear rewards.
// On islands 9–12 each new kite falls between or after the old ones.
export const kiteCount=72;
// A festival reward can fly alongside Pip but has no course pickup or slot.
export const butterflyId=73;
export function ownsKite(collected,id){
  return id===butterflyId?collected.size===kiteCount:collected.has(id);
}
export function islandKites(id){
  const first=id<=12 ? 1+3*(id-1) : 37+6*(id-13);
  if(id>=9 && id<=12){
    const added=61+3*(id-9);
    return [first,added,first+1,added+1,first+2,added+2];
  }
  return Array.from({length:id<9?3:6},(_,i)=>first+i);
}

const identities=new WeakMap();
export function courseKites(stage){
  if(!identities.has(stage)){
    const ids=islandKites(stage.id);
    const kites=stage.items.filter(p=>p.kind==='kite').sort((a,b)=>a.x-b.x);
    const offset=stage.act===2?3:0;
    identities.set(stage,kites.map((item,i)=>({
      item,id:ids[offset+i],flag:stage.flags.filter(x=>x<item.x).length,
    })));
  }
  return identities.get(stage);
}
export function kiteId(stage,item){
  return courseKites(stage).find(k=>k.item===item).id;
}

export function loadCollection(prefs){
  const ids=Array.isArray(prefs.collectedKites)?prefs.collectedKites:[];
  const collected=new Set(ids.filter(id=>Number.isInteger(id) && id>=1 && id<=kiteCount));
  const equipped=ownsKite(collected,prefs.equippedKite)?prefs.equippedKite:null;
  return {collected,equipped};
}
