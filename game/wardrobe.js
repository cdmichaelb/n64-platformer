// IDs are save keys. A missing slot always means Pip's original gear.
export const slots=[
  {slot:'scarf',label:'Scarves',pieces:[
    {id:'original',name:'Red scarf'},
    {id:'gull',name:'Gull scarf',price:25},
    {id:'sunset',name:'Sunset scarf',price:200},
  ]},
  {slot:'hat',label:'Hats',pieces:[
    {id:'original',name:'No hat'},
    {id:'cupcake',name:'Cupcake hat',price:75},
    {id:'mushroom',name:'Mushroom cap',kite:4,island:'Sporelight Hollow'},
  ]},
  {slot:'boots',label:'Boots',pieces:[
    {id:'original',name:'Red boots'},
    {id:'rain',name:'Rain boots',price:60},
    {id:'wing',name:'Wing boots',price:300},
  ]},
  {slot:'outfit',label:'Outfits',pieces:[
    {id:'original',name:'Pilot jacket'},
    {id:'sailor',name:'Sailor suit',price:120},
    {id:'astronaut',name:'Astronaut suit',kite:29,island:'Starbound Station in Act 1'},
  ]},
  {slot:'trail',label:'Trails',pieces:[
    {id:'original',name:'Classic dash'},
    {id:'bubble',name:'Bubble trail',price:150},
    {id:'comet',name:'Comet trail',kite:15,island:'Cinderfall Caldera'},
  ]},
];
const pieces=slots.flatMap(group=>group.pieces);
export const discoveryFor=kite=>pieces.find(piece=>piece.kite===kite);

// A discovery is always tied to the collection, even on older saves.
// Only purchases are stored separately. A null price means still locked.
export function priceFor(wardrobe,collected,piece){
  if(piece.kite)return collected.has(piece.kite)?0:null;
  return piece.price && !wardrobe.owned.includes(piece.id)?piece.price:0;
}

export function loadWardrobe(prefs,collected){
  const data=prefs.wardrobe;
  const coins=Number.isSafeInteger(data?.coins) && data.coins>0?data.coins:0;
  const ids=Array.isArray(data?.owned)?data.owned:[];
  const owned=pieces.filter(p=>p.price && ids.includes(p.id)).map(p=>p.id);
  const wardrobe={coins,owned,equipped:{}};
  for(const {slot,pieces} of slots){
    const item=pieces.find(p=>p.id===data?.equipped?.[slot]);
    if(item && item.id!=='original' && priceFor(wardrobe,collected,item)===0)
      wardrobe.equipped[slot]=item.id;
  }
  return wardrobe;
}

// One payment per Run, even if the results are shown more than once.
const banked=new WeakSet();
export function bankCoins(wardrobe,run){
  if(!run.player.won || banked.has(run))return;
  banked.add(run);
  wardrobe.coins=Math.min(Number.MAX_SAFE_INTEGER,wardrobe.coins+run.rings);
}

export function wearPiece(wardrobe,collected,slot,id){
  const item=slots.find(group=>group.slot===slot)?.pieces.find(p=>p.id===id);
  if(!item || id===(wardrobe.equipped[slot]??'original'))return false;
  const price=priceFor(wardrobe,collected,item);
  if(price===null || price>wardrobe.coins)return false;
  if(price){
    wardrobe.coins-=price;
    wardrobe.owned.push(id);
  }
  if(id==='original')delete wardrobe.equipped[slot];
  else wardrobe.equipped[slot]=id;
  return true;
}
