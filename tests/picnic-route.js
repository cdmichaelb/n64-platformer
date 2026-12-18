// One row of jump inputs per leg. Skip the first jump after flag four
// to exercise the same checkpoint and guide-coin path as other courses.
export function route({splash=false,listen=false}={}) {
  const jumps=[
    12.15,25.15,53.15,71.15,82.15,
    101.15,150.15,153.7,164.15,
    196.15,206.15,217.15,220.7,239.4,254.15,265.15,268.7,
    290.15,301.25,305.25,352.15,363.15,
    383.15,429.15,440.15,454.15,
    478.15,481.7,493.15,505.15,508.7,520.15,540.25,544.25,
    571.15,588.15,614.15,646.15,
    666.15,735.15,738.7,
    759.15,770.15,784.9,815.15,827.15,830.7,
    853.15,913.25,917.25,
    947.15,995.15,
    1042.15,1053.15,1064.15,1075.15,1078.7,1089.15,1092.7,1105.15,1116.15,
    1135.15,1195.25,1199.25,
    1229.25,1233.25,1253.15,1279.15,1282.7,
    1323.15,1335.15,1338.7,1351.15,
    1417.15,1430.15,1433.7,1450.15,1491.15,
    1512.15,1515.7,1527.25,1531.25,1551.15,1554.7,1564.15,1575.25,1579.25,
    1605.15,
  ];
  const dashes=[310.75,549.75,922.75,1204.75,1238.75,1437.1,1536.75,1584.75];
  let last=-1,j=0,d=0,heldUntil=-1;
  return run=>{
    if(listen && run.clock<1.15)return {axis:0};
    const {x}=run.player;
    if(x<last){
      j=d=0;
      while(jumps[j]<x)j++;
      while(dashes[d]<x)d++;
    }
    last=x;
    const jump=x>=jumps[j] && !(splash && !run.falls && jumps[j]===383.15);
    if(x>=jumps[j])j++;
    if(jump)heldUntil=run.clock+.2;
    const dash=x>=dashes[d];
    if(dash)d++;
    return {axis:1,jump,held:run.clock<heldUntil,dash};
  };
}
