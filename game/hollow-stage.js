import {clamp01} from './stage.js';

// Each leg introduces a different line through the canopy. Coordinates are
// measured from Pip's start, so the playable distance excludes both end caps.
const finish = 370;
const flags = [74,148,219,296];
const springs = [44.7,121.5,223.5,301.4];
const strikes = [[20,27],[58,69.5],[89,96],[126,133],[155.5,162.5],
  [191,202.5],[236,243],[260,267],[317,324],[343,354.5]];
const spans = [
  // The first two caps are a low staircase leading onto a fallen tree.
  [-14,9,0], [12.8,20.4,.95,'cap'], [24.4,30.7,2,'cap'],
  [34.3,47,1.3,'wood'], [51,58,5,'cap'], [64,81,2.3],
  // First floating spore and the sheltered root tunnel.
  [92.3,100,2.6,'cap'], [103.9,111,1,'cap'], [115.2,124,.4],
  [127.8,137,4.1,'cap'], [141.7,156,3,'wood'],
  // High grove and a second long crossing.
  [160,166,4.25,'cap'], [170,175.6,5.35,'cap'], [180,187.5,3.1,'cap'],
  [199,206.7,3,'wood'], [211,225.5,1.25],
  // A descending run leads to two connected spore lifts.
  [229.6,236,5.4,'cap'], [240,246,4,'cap'], [250.8,257,2.35,'cap'],
  [262,271.7,1.3,'wood'], [288.6,304,.65],
  // Final climb through the canopy.
  [308,316,4.45,'cap'], [321,328.5,2.5], [334.3,340,4,'cap'],
  [350.5,357,5.75,'cap'], [362.3,380,3.2]
].map(([left,right,top,mat='moss'])=>({left,right,top,mat}));
const floorAt = x=>spans.find(p=>p.left<=x && p.right>=x);
const spores = [[86,5.15],[192.7,5.95],[276.7,4.1],[283.1,4.55],[345,6.85]]
  .map(([x,y])=>({x,y}));

function caveAmount(x) {
  const t = clamp01(Math.max(Math.min(x-85,144-x),Math.min(x-216,287-x))/8);
  return t*t*(3-2*t);
}
function obstruction(lx,ly,x,y,z) {
  const listener=caveAmount(lx);
  return Math.max(Math.abs(listener-caveAmount(x)),z < -2.4 || z > 0 && y>5 ? listener : 0);
}

const rings=[];
// Lines of rings describe the intended jump or bounce. Leave breathing room
// around lift spores and above the alternate high lines to the three kites.
function line(x,y,n,spacing=1.68) {
  for(let i=0;i<n;i++) rings.push({x:x+spacing*i,y});
}
function arc(x,end,from,to,height,n=4) {
  for(let i=0;i<n;i++) {
    const t=i/(n-1);
    rings.push({x:x+(end-x)*t,y:from+(to-from)*t+4*height*t*(1-t)});
  }
}
line(2.6,1,3);
arc(8.2,14.35,1.2,2,2);
arc(19.4,25.6,2,3,2);
arc(29.55,36.9,3,2.3,2.87);
line(39.3,2.25,3);
arc(45,52.5,3.95,6.05,3.12,6);
arc(56.9,60.3,6.23,8.95,.45,3);
arc(65,68.6,9.7,3.45,.9,3);
line(70.7,3.3,5,1.92);
arc(81,84.3,4.12,5.7,.7,3);
arc(87.2,93.25,7.47,3.61,1.99);
line(95,3.62,2);
arc(99.2,106.6,3.96,2,2.9);
arc(110,117.1,2.11,1.46,2.72);
arc(121.65,129.25,2.88,5.15,3.1,6);
line(131.3,5.1,2);
arc(136.1,143.6,5.28,4,2.82);
line(145.4,4.03,5);
arc(155.2,161.2,4.2,5.25,1.9);
arc(165.2,171.35,5.4,6.48,1.83);
arc(174.9,182.5,6.75,4.23,3.3);
arc(187.1,191.1,4.5,6.47,.94,3);
arc(197.85,200.15,7.5,4.06,.39,2);
arc(205.5,213.5,4.05,2.24,3.39,6);
line(215,2.26,4);
arc(223.75,231.15,3.67,6.4,2.99,6);
arc(234.9,242.6,6.5,5.05,3.23);
arc(245,252.7,5,3.49,3.16);
arc(256.07,263.5,3.37,2.35,2.87);
line(265.3,2.32,3);
arc(271,275,2.35,4.79,.89,3);
arc(278,281.5,6.51,6.1,.83,3);
arc(284.6,290.5,7.27,2.65,1.87);
line(292.5,1.65,5);
arc(301.6,309.26,3.17,5.47,3.22,6);
arc(315,323,5.5,3.51,3.41);
arc(327.85,337.4,3.61,5.01,3.7,7);
arc(339.5,343.3,5.3,7.49,.7,3);
arc(349.5,351.5,9.22,6.77,.36,2);
arc(355.9,364.12,6.8,4.21,3.69,6);
line(365.7,4.2,2);
const items=[
  ...rings.map(r=>({...r,kind:'ring'})),
  ...[[62.8,11.4],[196,9.56],[348,10.54]].map(([x,y])=>({x,y,kind:'kite'}))
];
export const hollow={
  id:2, name:'Sporelight Hollow', hazard:'spore drop', spans, flags, springs, strikes, spores, finish, floorAt,
  rings, items, caveAmount, obstruction
};
