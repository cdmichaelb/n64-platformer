// Physical inputs only. Run straight over the express strips and gold pads.
export function route({splash=false,listen=false}={}) {
  const jumps=[9.15,20.05,37.8,47,81.4,92.65,103.8,120.2,142.15,153,155.9,176,
    223.1,235.1,246.1,257.2,291.1,301.1,327.05,330,389,409.2,453.1];
  let last=-1,heldUntil=-1;
  return run=>{
    const {x}=run.player;
    if(listen && run.clock<1.15)return {axis:0};
    const crossed=at=>last<at && x>=at;
    const jumpAt=jumps.find(crossed);
    const jump=jumpAt!==undefined && !(splash && !run.falls && jumpAt===235.1);
    if(jump)heldUntil=run.clock+.2;
    const dash=crossed(27)||crossed(136)||crossed(279);
    last=x;
    return {axis:1,jump,held:run.clock<heldUntil,dash};
  };
}
