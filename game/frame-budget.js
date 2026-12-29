// Only use steady gameplay frames. A loading hitch, focus change or shader
// compilation should never be enough to drop the resolution by itself.
export function frameBudget(handheld=false){
  let level=0,frames=0,late=0,elapsed=0,stable=0,squares=0,slowWindows=0;
  function clear(){
    elapsed=frames=late=squares=0;
  }
  function sample(dt){
    if(!(dt>0 && dt<.1)){
      clear();
      stable=slowWindows=0;
      return false;
    }
    frames++;
    elapsed+=dt;
    squares+=dt*dt;
    if(dt>.019)late++;
    if(elapsed<1.5)return false;
    // A steady Gamescope limit or lower screen refresh is not GPU overload.
    // Irregular frames and sustained rates below 30 still reduce resolution.
    const fps=frames/elapsed;
    const even=handheld && fps>=29.7 && fps<58 &&
      squares/frames-(elapsed/frames)**2 < .0015**2;
    const struggling=!even && (late>frames*.12 || fps<55);
    const smooth=even || (late<=frames*.03 && fps>=58);
    stable=smooth?stable+elapsed:0;
    slowWindows=struggling?slowWindows+1:0;
    clear();
    // Ignore one mixed sample when changing the Deck's frame limit.
    if(handheld && fps>=29.7 && slowWindows===1)return false;
    if(struggling && level<3)level++;
    else if(stable>=15 && level>0)level--;
    else return false;
    stable=0;
    return true;
  }
  return {sample,scale:()=>[1,5/6,2/3,1/2][level]};
}
