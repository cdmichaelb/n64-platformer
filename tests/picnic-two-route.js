// One row per leg. The optional kite inputs come at the second spring,
// the third bee and the crest of a double jump, respectively.
export function route({splash=false,listen=false,skipKites=false}={}) {
  const jumps=[
    13.15,63.15,76.15,
    101.15,161.25,165.25,
    195.15,206.15,218.15,228.15,255.4,267.15,
    289.15,340.15,351.15,354.7,364.15,
    383.15,386.7,396.15,448.25,452.25,
    477.15,488.25,492.25,509.15,551.15,
    571.15,632.15,
    665.15,675.15,688.15,709.3,720.15,731.25,735.25,
    759.15,809.15,820.15,834.15,
    853.15,856.7,868.25,872.25,
    947.15,1011.25,1015.25,
    1041.15,1053.15,1056.7,1073.15,1076.7,1103.25,1107.25,
    1135.15,1146.15,1163.15,1176.15,1200.25,1204.25,
    1229.15,
    1323.15,1336.25,1340.25,1372.25,1376.25,1394.15,
    1417.15,
  ];
  const dashes=[170.75,457.75,497.75,740.75,877.75,1020.75,1060.1,1112.75,1209.75,1345.75,1381.75];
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
    const jump=x>=jumps[j] && !(skipKites && (jumps[j]===255.4 || jumps[j]===709.3));
    if(x>=jumps[j])j++;
    if(jump)heldUntil=run.clock+.2;
    const dash=x>=dashes[d] && !(skipKites && dashes[d]===1060.1);
    if(x>=dashes[d])d++;
    if(splash && !run.falls && run.checkpoint===run.stage.flags[3])return {axis:1};
    return {axis:1,jump,held:run.clock<heldUntil,dash};
  };
}
