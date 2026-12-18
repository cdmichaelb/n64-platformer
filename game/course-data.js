// The longer courses use one row of platforms per checkpoint leg.
// A fourth value on a platform selects the second surface material.
export function createCourse({id,name,hazard,materials,legs,springs,boosts,
  platforms,lifts,strikes,trails,kites,dashEdges,hints}) {
  const finish=legs*94;
  const flags=Array.from({length:legs-1},(_,i)=>(i+1)*94);
  const spans=platforms.map(([left,right,top,m=0])=>({left,right,top,mat:materials[m]}));
  const floorAt=x=>spans.find(s=>s.left<=x && x<=s.right);

  // Each lift leads to the next at a running jump's downward crossing.
  const spores=[];
  for(const [x,y,count=1] of lifts) {
    for(let i=0;i<count;i++)spores.push({x:x+6.4*i,y:y+.72*i});
  }
  // Coin arcs start at x and give a height every two units until the
  // next gap in the trail, leaving room for flags, kites and launchers.
  const rings=[];
  for(const [x,...heights] of trails)heights.forEach((y,i)=>rings.push({x:x+2*i,y}));
  const items=[...rings.map(r=>({...r,kind:'ring'})),...kites.map(([x,y])=>({x,y,kind:'kite'}))];
  const tips=dashEdges.map(x=>[x-10.5,x,'<b>Jump twice</b>, then <b>dash</b> as you descend']);
  tips.push(...hints);
  tips.sort(([a],[b])=>a-b);
  return {id,name,hazard,spans,flags,springs,boosts,strikes,spores,finish,
    floorAt,rings,items,hints:tips,caveAmount:()=>0,obstruction:()=>0};
}
