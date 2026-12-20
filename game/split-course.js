// Positions use the original island coordinates, like the coin trails.
// Each island already has two kites before its middle flag and one after.
const extraKites={
  13:[[1023,11.4],[1835,9.1],[2621,12.8]],
  14:[[961,10.2],[1869,10.9],[2857,12.9]],
  15:[[1163,10.5],[2029,9.6],[3053,11.6]],
};

const extraHints={
  13:[
    [1001,1017,'After the jellyfish, <b>double jump</b> for the kite'],
    [1419,1430,'<b>Double jump</b> across the next gap'],
    [1821,1832,'<b>Jump</b> for the kite between the two groups'],
    [2603,2615,'<b>Double jump</b> from the high shell for the kite'],
  ],
  14:[
    [942,955,'<b>Double jump</b> for the kite before the strips'],
    [1849,1863,'<b>Double jump</b> from the narrow ledge for the kite'],
  ],
  15:[
    [1607,1624,'Jump into the <b>blue crystal</b> above the gap'],
    [2004,2024,'Ride the <b>three crystals</b> for the kite'],
  ],
};

export function splitCourse(stage){
  const finish=stage.finish/2;
  const added=extraKites[stage.id];
  const kites=stage.items.filter(item=>item.kind==='kite')
    .concat(added.map(([x,y])=>({x,y,kind:'kite'}))).sort((a,b)=>a.x-b.x);
  const hints=stage.hints.concat(extraHints[stage.id]).sort(([a],[b])=>a-b);

  return [1,2].map(act=>{
    const start=act===1?0:finish;
    const end=start+finish;
    const inside=x=>x>start && x<end;
    const local=x=>x-start;
    const positions=xs=>xs.filter(inside).map(local);
    const points=xs=>xs.filter(p=>inside(p.x)).map(p=>({...p,x:local(p.x)}));

    // Both acts share the middle landing. Extend the unused side to match
    // the original spawn and bell platforms without changing the jumps.
    const spans=stage.spans.filter(s=>s.right>start && s.left<end)
      .map(s=>({...s,left:local(s.left),right:local(s.right)}));
    spans[0].left=-14;
    spans.at(-1).right=finish+14;
    const floorAt=x=>spans.find(s=>s.left<=x && x<=s.right);

    const rings=points(stage.rings);
    // Open a little room between the two coins flanking each new kite.
    for(const [x] of added){
      for(const coin of rings){
        const dx=coin.x-local(x);
        if(Math.abs(dx)===1)coin.x+=dx*.5;
      }
    }
    const items=[...rings.map(r=>({...r,kind:'ring'})),...points(kites)];
    // A projectile needs both its warning and its landing in the same act.
    const strikes=stage.strikes.filter(([trigger,x])=>inside(trigger) && inside(x))
      .map(([trigger,x])=>[local(trigger),local(x)]);
    const localHints=hints.filter(([a,b])=>inside(a) && inside(b))
      .map(([a,b,text])=>[local(a),local(b),text]);
    return {...stage,act,finish,spans,floorAt,rings,items,strikes,hints:localHints,
      flags:positions(stage.flags),springs:positions(stage.springs),
      boosts:positions(stage.boosts),spores:points(stage.spores)};
  });
}
