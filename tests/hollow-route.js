// A complete traversal using the same direction, jump and dash edges as live play.
export function route({splash=false,listen=false}={}) {
  const steps=[8.1,19.45,29.55,56.65,59.5,80.25,98.9,109.95,136,155.1,165.1,174.5,
    186.8,205.5,234.9,245,256,270.95,315,327.75,330.15,339.3,355.85];
  let last=-1, heldUntil=-1, rest=listen?1.15:0;
  return (run)=>{
    const {x}=run.player;
    if(run.clock<rest) return {axis:0};
    const crossed=at=>last<at && x>=at;
    const at=steps.find(crossed);
    const jump=at!==undefined && !(at===155.1 && splash && run.falls===0);
    if (jump) heldUntil=run.clock+.2;
    const dash=crossed(37) || crossed(144) || crossed(291);
    last=x;
    return {axis:1, held:run.clock<heldUntil, jump, dash};
  };
}
