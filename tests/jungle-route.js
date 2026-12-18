// Follow the gold coin trail at full speed. Optionally miss the first
// jump after the fourth flag to exercise the same route after respawn.
export function route({splash=false,listen=false}={}) {
  const jumps=[
    11.1,23.1,33.1,65.1,68.2,81.1,
    100.6,109.9,119.1,128.1,141.1,156,167.6,177.1,
    195.1,220.3,224.4,242.6,252.1,269.6,
    288.1,314.1,323.6,333.1,344.1,
    383.1,392.1,429.1,432.2,445.1,455.1,
    477.6,487.1,497.3,501.4,526.6,539.1,549.6,
    570.6,581.1,605.1,615.1,640.1,
    664.6,674.1,683.6,686.7,698.1,710.3,714.4,733.1,742.1,
    759.1,769.1,786.1,832.1,
    851.1,860.1,881.1,891.1,912.3,924.6,
    946.1,956.1,965.1,974.1,977.2,987.1,1009.1,
    1040.6,1050.3,1054.4,1115.6,
  ];
  const dashes=[229.7,506.7,719.7,1059.7];
  let last=-1,heldUntil=-1;
  return run=>{
    const {x}=run.player;
    if(listen && run.clock<1.15)return {axis:0};
    const crossed=at=>last<at && x>=at;
    const at=jumps.find(crossed);
    const jump=at!==undefined && !(splash && !run.falls && at===383.1);
    if(jump)heldUntil=run.clock+.2;
    const dash=dashes.some(crossed);
    last=x;
    return {axis:1,jump,held:run.clock<heldUntil,dash};
  };
}
