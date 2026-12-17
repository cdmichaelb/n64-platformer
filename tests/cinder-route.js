// Physical controls only. The optional fall waits for the first shelf
// beyond checkpoint four to give way under Pip.
export function route({splash=false,listen=false}={}) {
  const jumps=[11.1,25.1,35.9,51.6,64.1,75.6,96.1,107.1,118.1,132.2,
    165.1,186.1,197.1,220.1,231.1,242.1,256.1,276.1,287.1,318.1,321.2,
    332.1,343.1,366.1,377.1,388.1,400.7,441.2,456.1,467.1,478.1,489.1,
    508.7,518.6,530.1,546.1,557.1,568.1,592.1,604.2,636.1,647.1,658.1,
    669.2,709.4];
  let last=-1,heldUntil=-1;
  return run=>{
    const {x}=run.player;
    if(listen && run.clock<1.15) return {axis:0};
    if(splash && !run.falls && x>=373.5) return {axis:0};
    const crossed=at=>last<at && x>=at;
    const jump=jumps.some(crossed);
    if(jump)heldUntil=run.clock+.2;
    const dash=[4,84,173,264,353,498,625].some(crossed);
    last=x;
    return {axis:1,jump,held:run.clock<heldUntil,dash};
  };
}
