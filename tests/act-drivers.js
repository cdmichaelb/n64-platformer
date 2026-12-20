import {buildSync} from 'esbuild';

// Load the same checkpoint-aware drivers in Chrome as in the physics tests.
export const drivers=buildSync({
  entryPoints:['tests/act-route.js'],bundle:true,format:'iife',globalName:'actDrivers',write:false,
}).outputFiles[0].text+'\nwindow.actRoute=actDrivers.actRoute;\n';

// Expected full-collection counts by island and act.
export const actCounts={
  13:[[636,14,2,11,29,5], [614,14,4,9,46,4]],
  14:[[681,15,6,11,10,17],[669,15,8,11,18,20]],
  15:[[730,16,10,12,27,12],[720,16,12,10,35,14]],
  16:[[750,17,11,9,40,8],[675,15,13,15,40,11]],
};
export function countsFor(id,act){
  const [coins,flags,boost,spring,bloom,dash]=actCounts[id][act-1];
  return {coins,flags,boost,spring,bloom,dash};
}
