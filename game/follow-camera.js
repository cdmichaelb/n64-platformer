// All offsets are in course units. The view owns the camera and passes in
// simulation seconds so framing stays consistent on the faster difficulties.
const ease=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

export function createFollowCamera(){
  let x,y,lead,elevation,pullback;

  function snap(px,py){
    lead=3;
    x=px+lead;
    elevation=py;
    y=py+2;
    pullback=0;
  }
  snap(0,0);

  function update(dt,{player:p,stage,idleSeconds,wait=0},aspect,reduced,bigHead){
    const follow=Math.min(1,aspect/1.44);
    if(p.grounded)elevation=p.y;
    if(reduced){
      // Keep the original fixed-distance framing, including its dead zone.
      const desired=p.won?0:p.vx<-1?-1.84:p.vx>1?3.3:lead;
      lead=ease(lead,desired,4,dt);
      x=ease(x,p.x+lead*follow,12,dt);
      y=ease(y,Math.max(elevation+2,p.y-.78),5.7,dt);
      pullback=0;
    }else if(wait<=0){
      // Hold the framing through a brief stop. Ease towards the new direction
      // with speed rather than flipping the camera as soon as Pip turns.
      const speed=Math.abs(p.vx);
      const resting=idleSeconds>.65;
      let desired=lead;
      if(resting || p.won)desired=0;
      else if(speed>1)desired=Math.sign(p.vx)*(Math.min(speed*.48,4.2)+Math.max(0,speed-9)*.18);
      lead=ease(lead,desired,resting?1.1:4.5,dt);
      x=ease(x,p.x+lead*follow,9,dt);
      // Keep room on both sides during a sudden reverse dash, even in portrait.
      x=clamp(x,p.x-4.4*follow,p.x+4.4*follow);
      pullback=ease(pullback,p.dash>0?1:0,p.dash>0?8:3.8,dt);

      // Ordinary jumps stay within a quiet band. A spring or second jump
      // leads the ascent, then falling velocity reveals the landing sooner.
      const look=clamp(p.vy*.12,-2.2,1.8);
      const base=Math.min(elevation,p.y)+2;
      y=ease(y,Math.max(base,p.y-.7+look),7,dt);
    }
    // Preserve the head and feet on drops, tall jumps and Big Head runs.
    y=clamp(y,p.y-(bigHead ? .7 : 3.23),p.y+4.29);
    const distance=(stage.id===16?23.5:18)*(1+.055*pullback);
    return {x,y,distance};
  }
  return {snap,update};
}
