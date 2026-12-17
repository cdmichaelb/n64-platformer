// Replay a run through physical controls, including a short coast on each lake.
export function route({splash=false,listen=false}={}) {
  const jumps=[10.1,30.1,45.8,56.1,76.1,94.6,108.1,121,146.1,157.1,170,
    188.1,200.6,221.1,240.1,251.2,278.1,294.1,324.1,327.1,342.1,366.1,
    382.1,414.1,438.1,458.1,470.2,494.1,509.1,521.2,568.1];
  let last=-1,heldUntil=-1,brakeUntil=-1;
  return run=>{
    const {x}=run.player;
    if(listen && run.clock<1.2) return {axis:0};
    const crossed=at=>last<at && x>=at;
    if(listen && crossed(20.5)) brakeUntil=run.clock+.29;
    const jumpAt=jumps.find(crossed);
    const jump=jumpAt!==undefined && !(splash && !run.falls && jumpAt===294.1);
    if(jump)heldUntil=run.clock+.2;
    const dash=crossed(65.2)||crossed(135)||crossed(210.5)||crossed(352)||crossed(423);
    const coast=[18,84,229,374,447].some(at=>x>at && x<at+1.8);
    last=x;
    return {axis:run.clock<brakeUntil?-1:coast?0:1,jump,held:run.clock<heldUntil,dash};
  };
}
