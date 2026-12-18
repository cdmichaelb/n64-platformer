// Keep each candidate in all the 16-unit sections that can reach it.
// Preserve source order and identity for simultaneous pickups, recovery
// guides and revisiting a section from either direction.
export function nearby(objects,radius) {
  const sections=new Map(),empty=[];
  for(const obj of objects){
    const first=Math.floor(((obj.left??obj.x)-radius)/16);
    const last=Math.floor(((obj.right??obj.x)+radius)/16);
    for(let i=first;i<=last;i++){
      if(!sections.has(i))sections.set(i,[]);
      sections.get(i).push(obj);
    }
  }
  return x=>sections.get(Math.floor(x/16))??empty;
}
