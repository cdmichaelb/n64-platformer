import {nightSplits} from './night-acts.js';
import {voyageSplits} from './voyage-acts.js';

// Positions use the original island coordinates, like the coin trails.
// Each island already has two kites before its middle flag and one after.
const splits={...nightSplits,...voyageSplits};

export function splitCourse(stage){
  // The Manor and Station have shorter final legs. Their nearest flags
  // make safe landings even though the two runs differ in length.
  const {middle=stage.finish/2,extraKites:added,extraHints}=splits[stage.id];
  const kites=stage.items.filter(item=>item.kind==='kite')
    .concat(added.map(([x,y])=>({x,y,kind:'kite'}))).sort((a,b)=>a.x-b.x);
  const hints=(stage.hints??[]).concat(extraHints).sort(([a],[b])=>a-b);

  return [1,2].map(act=>{
    const start=act===1?0:middle;
    const end=act===1?middle:stage.finish;
    const finish=end-start;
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
    return {...stage,act,start,finish,spans,floorAt,rings,items,strikes,hints:localHints,
      flags:positions(stage.flags),springs:positions(stage.springs),
      boosts:positions(stage.boosts??[]),spores:points(stage.spores)};
  });
}
