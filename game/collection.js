// Keep the save independent of coins, difficulty, and the order of pickup.
// Islands 1–12 have one trio each, then two trios per island in act order.
export const kiteCount=60;
export function islandKites(id){
  const first=id<=12 ? 1+3*(id-1) : 37+6*(id-13);
  return Array.from({length:id<=12?3:6},(_,i)=>first+i);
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
  const equipped=collected.has(prefs.equippedKite)?prefs.equippedKite:null;
  return {collected,equipped};
}
