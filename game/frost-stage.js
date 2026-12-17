import {clamp01} from './stage.js';

const finish=578.125;
const flags=[71,141,216,289,361,433,504];
const springs=[42.6,166.7,310.8,396.2,555.2];
const strikes=[[17,24],[47,54],[84,91],[106,118],[147,154],[177,184],[198,210],
  [228,235],[268,275],[298,305],[332,339],[369,376],[416,423],[445,452],
  [511,518],[539,551]];
const tunnels=[[88,133],[237,281],[379,430]];

// Every flag is on a snow bank, with a run-up before the next takeoff.
// Blue ice sections are long enough for a full-speed coast and countersteer.
const spans=[
  [-14,11,0], [14.7,31,.6,1], [35,44,1.7], [49,57,5,1], [61,77,2.4],
  [81.1,95.5,1,1], [99.5,109,2.2], [113.2,121.8,3.2,1], [133.4,147,3.4],
  [151.3,158,2.2,1], [162.3,168,1], [174,189,4.8,1], [193,201.5,6],
  [206,222,3.4], [226.6,241,1.3,1], [245.2,252,2.3],
  [269.4,279,1.6,1], [283.5,295,2.5],
  [299.5,312,3.7], [317.5,325,6.7,1], [332.4,343,4.8,1], [347.5,367,2.6],
  [371.3,383,.8,1], [387.2,397.5,2], [403.2,415,5.4,1], [419.3,439,2.8],
  [443.3,459,1,1], [463.2,471,2.3], [488.4,495,3.6,1], [499.2,510,2.4],
  [514.5,522,3.5,1], [545,556.5,2.5], [562,569,5.8,1], [573,592,4],
].map(([left,right,top,ice])=>({left,right,top,mat:ice?'ice':'snow'}));
const floorAt=x=>spans.find(p=>p.left<=x && p.right>=x);

// Airborne snowflakes use the same lift and recharge rules as earlier courses.
const spores=[[126.8,6.1],[257,5.1],[263.4,5.75],[476,5.1],[482.4,5.75],
              [527,6.25],[533.4,6.9],[539.8,7.55]].map(([x,y])=>({x,y}));
function caveAmount(x) {
  let depth=0;
  for(const [a,b] of tunnels) depth=Math.max(depth,Math.min(x-a,b-x));
  const u=clamp01(depth/7);
  return u*u*(3-2*u);
}
function obstruction(lx,ly,x,y,z) {
  const room=caveAmount(lx);
  return Math.max(Math.abs(room-caveAmount(x)),z < -2.4 || z > 0 && y>5 ? room : 0);
}
// Follow the full-speed jump arcs, with room for each flake and flag.
const rings=[];
function trail(x,...heights) {
  heights.forEach((y,i)=>rings.push({x:x+2*i,y}));
}
trail(2,1,1,1,1,1,3.1,3.6,2.3,1.6,1.6,1.6,1.6);
trail(26,1.6,1.6,1.6,3.6,4.3,3,2.7,2.7);
trail(44,6.2,8.5);
trail(52,8.7,6,6,8.1,8.6,7.3,4.1,3.4,3.4);
trail(74,3.4,3.4,5.5,6,4.7,2,2,2,2,2,2,3.6);
trail(98,4.7,3.8,3.2,3.2,3.2,3.2,5.3,5.8,4.5,4.2,4.2,4.2);
trail(122,5.4,6.8);
trail(130,9.1,7.7,4.4,4.4,4.4);
trail(144,4.4,4.4,6.5,7,5.7,3.2,3.2,4.2,5.7,5.5,3.3);
trail(170,7.5);
trail(176,8.3,5.8,5.8,5.8,5.8,5.8,5.8,7.8,8.5,7.2,7,7);
trail(200,7,8.7,9.7,8.8,6.1,4.4,4.4,4.4);
trail(218,4.4,4.4,5.6,7,6.6,4.3,2.3,2.3,2.3,2.3,2.3,2.3);
trail(242,4.3,5,3.7,3.3,3.3,4.3,5.8);
trail(260,8.1);
trail(266,8.9,8.1,5.4,2.6,2.6,2.6,2.6,4.6,5.3,4,3.5);
trail(292,3.5,3.5,5.5,6.2,4.8,4.7,4.7,4.7,4.7);
trail(314,10.2,10.6,9.2,7.7,7.7,7.7,9.7,11.4);
trail(332,12.2,9.8,5.8,5.8,5.8,5.8,7.8,8.5,7.2,4,3.6,3.6);
trail(356,3.6,3.6);
trail(364,3.6,3.6,5.7,6.2,4.9,1.8,1.8,1.8,1.8,1.8,3.8,4.5);
trail(388,3.1,3,3,3);
trail(398,7.1,8.8,8.7,6.8,6.4,6.4,6.4,6.4,6.4,8.4,9.1,7.8);
trail(422,4.6,3.8,3.8,3.8,3.8);
trail(436,3.8,3.8,5.8,6.5,5.2,2,2,2,2,2,2,2);
trail(460,4,4.7,3.4,3.3,3.3,3.3,5.3,6);
trail(478,8,7.8);
trail(484,8.6,8.7,7,4.6,4.6,4.6,6.6,7.3,6,3.4);
trail(506,3.4,3.4,4.5,6,5.7,4.5,4.5,4.5,5.4,7);
trail(530,9.4);
trail(536,10.1,9.4);
trail(542,10.8,10.4,8.1,3.9,3.5,3.5);
trail(558,8.7,9.5,8.4,6.8,6.8,6.8,8.8,9.5,8.2,5);
const kites=[[49.1,10.8],[173.4,10.2],[330.2,12.9]];
const items=[...rings.map(r=>({...r,kind:'ring'})), ...kites.map(([x,y])=>({x,y,kind:'kite'}))];
export const frost={id:4,name:'Frostbell Pass',hazard:'snowball',spans,flags,springs,strikes,spores,finish,floorAt,
                    tunnels,rings,items,caveAmount,obstruction};
