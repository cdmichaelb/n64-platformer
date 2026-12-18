// Run over the rainbow arrows and let the balloons lift Pip automatically.
// The optional missed jump shows the recovery from flag four.
export function route({splash=false,listen=false}={}) {
  const jumps=[
    11.1,45.6,68.1,84.1,
    100.6,110.1,120.1,123.2,142.6,155.1,164.6,175.1,
    194.6,240.1,248.6,271.6,
    289.1,314.3,318.4,337.1,347.1,357.1,360.2,
    383.1,393.1,427.1,450.1,453.2,
    477.1,487.1,504.1,548.1,
    570.1,580.1,591.3,595.4,614.1,
    664.1,715.9,727.1,737.1,
    759.1,805.1,808.2,820.1,830.1,
    852.1,879.1,888.1,913.3,917.4,
    946.1,
    1040.6,1065.3,1069.4,1087.6,1097.6,1114.6,
    1135.1,1145.1,1156.1,1183.8,1207.1,
    1228.1,1301.1,
    1322.6,1333.3,1337.4,
  ];
  const dashes=[323.7,600.7,922.7,1074.7,1342.7];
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
