// Full-speed inputs for Sunscar Sands. Optional missed jump at flag four.
export function route({splash=false,listen=false}={}) {
  const jumps=[10.1,24.1,51.7,61.1,77.6,
    97.1,106.1,115.9,127.1,140.15,143.3,156.1,167.1,
    186.1,213.6,239.1,255.1,
    277.1,290.1,301.3,305.4,339.1,349.1,
    369.1,378.6,388.1,397.1,427.1,437.1,
    456.1,474.65,488.1,502.1,516.1,
    547.1,556.1,568.6,572.7,605.1,
    636.6,647.1,657.1,683.1,686.1,700.1,708.6,
    727.6,739.1,748.1,759.1,780.2,793.1,
    816.1,826.9,837.3,841.4,874.1];
  // Delay the dash until after the second apex to carry all three canyons.
  const dashes=[310.7,578,846.7];
  let last=-1, heldUntil=-1;
  return run=>{
    const {x}=run.player;
    if(listen && run.clock<1.15) return {axis:0};
    const crossed=at=>last<at && x>=at;
    const at=jumps.find(crossed);
    const jump=at!==undefined && !(splash && !run.falls && at===369.1);
    if(jump)heldUntil=run.clock+.2;
    const dash=dashes.some(crossed);
    last=x;
    return {axis:1,jump,held:run.clock<heldUntil,dash};
  };
}
