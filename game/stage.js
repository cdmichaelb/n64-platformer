export const finish = 185;
export const flags = [47, 90, 133, 164];
export const springs = [57.6, 113.4, 146.3];
// Each pair gives the approach point and the fixed landing point.
const strikes = [[12,19],[48,55],[69,80.5],[100,111.5],[117,128.5],[168,179.5]];
export const spans = [
  [-14, 8, 0], [11.1, 22, .4], [22, 34, .4, 'wood'],
  [38.25, 44, 1.3, 'wood'], [44, 60.5, 1.3], [64, 72, 5],
  [75, 83, 2.5, 'wood'], [83, 95, 2.5, 'stone'], [98.6, 105, 1, 'stone'],
  [108.8, 116, 1.4, 'stone'], [120.2, 129, 4.8], [129, 139, 4.8, 'wood'],
  [143, 149, 2.8, 'wood'], [153, 157, 5.9], [161.4, 169, 3.2],
  [175.1, 195, 3.2],
].map(([left,right,top,mat='grass'])=>({left,right,top,mat}));

export const floorAt = x => spans.find(p=>p.left<=x && p.right>=x);
export const rings = [];
function row(x,y,count) {
  for (let i=0;i<count;i++) rings.push({x:x+i*1.53,y});
}
function arc(x,y,end,to,h,count=5) {
  for (let i=0;i<count;i++) {
    const t=i/(count-1);
    rings.push({x:x+t*(end-x),y:y+(to-y)*t+4*h*t*(1-t)});
  }
}
row(2.9,1,3);
arc(7.6,1.45,12.5,1.5,1.67,4);
row(16,1.4,3);
row(24,1.4,5);
arc(33,2,39.9,2.25,2.1);
row(46.9,2.28,5);
arc(58.3,3.7,65.2,6.1,2.92,5);
arc(71,6,77.8,3.55,1.41);
row(84.7,3.5,5);
arc(94.3,3.5,100.3,2.1,1.28,4);
arc(104,2.17,110,2.38,2.14);
arc(114,3.6,121.2,5.8,3.11,5);
row(129.8,5.79,5);
arc(138.5,5.82,144.7,3.86,1.45);
arc(147,5.12,154.2,6.93,3.25);
row(162,4.2,4);
arc(168.5,4.6,175.8,4.5,2.69,5);
row(178.3,4.2,3);
export const items = [
  ...rings.map(r=>({...r,kind:'ring'})),
  ...[[36.3,5.75],[102,6.06],[172,8.35]].map(([x,y])=>({x,y,kind:'kite'}))
];
export const clamp01 = a=>Math.min(1,Math.max(0,a));
export function caveAmount(x) {
  const a=clamp01(Math.min(x-79,121-x)/6);
  return a*a*(3-2*a);
}
// The tunnel shields the listener from the sea and from sources past either portal.
export function obstruction(lx,ly,x,y,z) {
  const listener=caveAmount(lx), source=caveAmount(x);
  const throughPortal=Math.abs(listener-source);
  const outside = z < -2.4 || (y < -2.5 && ly > 0) || (z>0 && y>5);
  return Math.max(throughPortal, outside ? listener : 0);
}

export const bay={
  id:1, name:'Bellwind Bay', hazard:'coconut', spans, flags, springs, strikes, spores:[], finish, floorAt,
  rings, items, caveAmount, obstruction
};
