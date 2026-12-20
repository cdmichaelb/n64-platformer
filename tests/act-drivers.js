import {buildSync} from 'esbuild';

// Load the same checkpoint-aware drivers in Chrome as in the physics tests.
export const drivers=buildSync({
  entryPoints:['tests/act-route.js'],bundle:true,format:'iife',globalName:'actDrivers',write:false,
}).outputFiles[0].text+'\nwindow.actRoute=actDrivers.actRoute;\n';

// Expected full-collection counts by island and act.
export const actCounts={
  9:[[380,8,0,6,10,4],[400,9,0,6,21,6]],
  10:[[506,11,10,6,15,4],[469,11,15,5,25,5]],
  11:[[555,12,5,10,24,3],[545,12,3,10,35,5]],
  12:[[590,13,20,6,17,2],[585,13,21,4,22,5]],
  13:[[636,14,2,11,29,5], [614,14,4,9,46,4]],
  14:[[681,15,6,11,10,17],[669,15,8,11,18,20]],
  15:[[730,16,10,12,27,12],[720,16,12,10,35,14]],
  16:[[750,17,11,9,40,8],[675,15,13,15,40,11]],
};
export function countsFor(id,act){
  const [coins,flags,boost,spring,bloom,dash]=actCounts[id][act-1];
  return {coins,flags,boost,spring,bloom,dash};
}
