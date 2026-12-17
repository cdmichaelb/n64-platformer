import {clamp01} from './stage.js';

const finish=462.5;
const flags=[56,114,171,231,286,345,403];
const springs=[34.6,209,315.6,441.2];
const boosts=[63.5,192,352.5,371.6];
const strikes=[[10,17],[38,45],[83,90],[127,138.5],[158,165],[180,187],
  [236,243],[270,281.5],[303,310],[332,339],[391,398],[444,451]];

// Eight legs, with a level receiving deck opposite each horizontal launcher.
const spans=[
  [-14,10,0], [13.8,21,1,1], [25.3,36,2], [40.8,48,5,1], [52.5,65,2],
  [73,82.4,2,1], [86.6,93.6,3.3], [98.2,104.8,4,1], [109.4,121,2.2],
  [132.6,143,2.8,1], [147.55,154,4], [161,177,2.4,1],
  [181.3,193.5,1], [201,212,1,1], [216.5,224,5], [228,236,3,1],
  [240,247,1.5], [251.5,258,.6,1], [275.2,292,1],
  [296.2,302,2.2,1], [306.2,317,3.4], [322.5,328,6.1,1], [335.2,354,4],
  [362,373,4,1], [381.5,390,4], [394.6,410,2.2,1],
  [433,443.5,3], [447.8,454,6,1], [458,475,4],
].map(([left,right,top,grid])=>({left,right,top,mat:grid?'grid':'alloy'}));
const floorAt=x=>spans.find(p=>p.left<=x && p.right>=x);
const spores=[[126,5.05],[263,3.45],[269.4,4.1],[415,5.1],[421.4,5.75],[427.8,6.4]]
  .map(([x,y])=>({x,y}));
const tunnels=[[75,121],[213,263],[354,394]];
function caveAmount(x) {
  let depth=0;
  for(const [a,b] of tunnels)depth=Math.max(depth,Math.min(x-a,b-x));
  const u=clamp01(depth/7);
  return u*u*(3-2*u);
}
function obstruction(lx,ly,x,y,z) {
  const room=caveAmount(lx);
  return Math.max(Math.abs(room-caveAmount(x)),z < -2.4 || z > 0 && y>5 ? room : 0);
}
// Follow the full-speed jump arcs, with room for each gate and beacon.
const rings=[];
function trail(x,...heights) {
  heights.forEach((y,i)=>rings.push({x:x+2*i,y}));
}
trail(3,1,1,1,1,3,3.7,2.4,2,2,3.2,4.6,4.2);
trail(27,3,3,3,3);
trail(37,7.8,9.8);
trail(43,10.1,7.3,6,8.1,8.6,7.2);
trail(59,3,3);
trail(65,3,3,3,3,3,3,3,3,3,4.8,5.7,4.6);
trail(89,4.3,4.3,4.8,6.7,6.8,5.1,5,5,6.5,7.6,7,4.5);
trail(117,3.2,3.2,4.2,5.7);
trail(129,8,6.9,3.9,3.8,3.8,3.8,3.8,4.9,6.4,6.1,5,5);
trail(153,5,7.1,8.9);
trail(161,9.3,6.6,3.4,3.4,3.4);
trail(173,3.4,3.4,4.7,6,5.6,3.2,2,2,2);
trail(195,2,2,2,2,2,2,2);
trail(211,6.4,7.9,7.6,6,6,6,6,8,8.6,7.3);
trail(233,4,4,6.1,6.6,5.3,2.5,2.5,3.6,5.1,4.8,2.6,1.6);
trail(257,1.6,3.6,4.3);
trail(265,6.2,6.1);
trail(271,6.9,7.1,5.4,2,2,2,2);
trail(289,2,2,4,4.7,3.4,3.2,3.2,5.3,5.8,4.5,4.4,4.4);
trail(313,4.4);
trail(317,7.9,10,10.3,8.8,7.1,7.1,9.2,10.9);
trail(335,11.5,9,5,5,5);
trail(347,5,5,5);
trail(355,5,5,5,5,5,5,5,5);
trail(373,5,5,5,5,5,5,5,5,5,7.1,7.6,6.2);
trail(397,3.2,3.2,3.2);
trail(405,3.2,3.2,3.2,5.2,5.9);
trail(417,7.9,7.7);
trail(423,8.5,8.6);
trail(431,9.5,8.2,4.9,4,4);
trail(443,8.2,9.8,9.7,7.7,7,7,9.1,9.6,8.3,5.1);
const kites=[[41,10.9],[159.2,10],[333.2,12.1]];
const items=[...rings.map(r=>({...r,kind:'ring'})), ...kites.map(([x,y])=>({x,y,kind:'kite'}))];
export const neon={id:3,name:'Neon Overdrive',hazard:'pulse bomb',spans,flags,springs,boosts,strikes,spores,finish,floorAt,
                   tunnels,rings,items,caveAmount,obstruction};
