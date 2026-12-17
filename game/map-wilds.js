import {Batch} from './scenery.js';

const {sin,cos,PI}=Math;

// The two shores share a profile, with a luminous layer under the moss or snow.
function shore(b,ice) {
  const shape=Array.from({length:24},(_,i)=>.97+.044*sin(i*2.35)+.033*cos(i*1.31));
  b.lathe(0,0,0,24,[
    [-.03,4.89,ice?0x2070cb:0x24215b],[.23,5,ice?0x3cb8ee:0x3b3072],
    [.41,5.04,ice?0x88ebff:0x23c8b8],[.51,5.02,ice?0xc5eaff:0x126876],
    [.62,5.07,ice?0xeefaff:0x289599],[.76,4.82,ice?0xe0f4ff:0x194362],
  ],{stretch:.73,shape});
  for(let i=1;i<12;i++){
    const a=i*PI/12,r=shape[i]*5.03;
    const x=cos(a)*r,z=sin(a)*r*.73;
    b.lathe(x,.56,z,5,[[-.24-.19*sin(i*4),.019,ice?0x9eeaff:0x237880],[0,.155,0]]);
  }
}

function shadow(b,x,z,r,color) {
  b.lathe(x+r*.17,.766,z,9,[[-.01,r,color],[0,r,color]],{stretch:.54});
}

// A steep tilt on the large caps reveals the luminous pleats even from above.
function mushroom(b,x,y,z,r,lean,kind) {
  const [rim,top,tip,gills,spot]=[
    [0x442496,0x8951df,0xce8fff,0x49efec,0xdafff7],
    [0x381675,0xa13cc3,0xff79e3,0xc792ff,0xffe6fb],
    [0x252086,0x4352d0,0x738ffe,0x24cfff,0x92ffff],
    [0xca1747,0xff2a4d,0xff5656,0xffcf7c,0xfff4cb],
  ][kind];
  const red=kind===3,h=y-.73;
  b.lathe(x,.73,z,9,[
    [0,r*.34,red?0x8a4862:0x322658,-lean],[h*.4,r*.18,red?0xffc88d:0x615499,-lean*.7],
    [h*.78,r*.135,red?0xffeea6:0x71c6df,-lean*.2],[h,r*.26,0],
  ]);
  const tilt=red?.13:.59;
  const p=(a,d,v)=>[x+r*d*cos(a),y+r*(v+d*(tilt*sin(a)+.09*cos(a))),z+r*d*sin(a)];
  for(let i=0;i<16;i++){
    const a=i*PI/8,c=a+PI/8,k=.84-.26*cos(a);
    b.tri(p(a,1,0),p(c,1,0),p(0,0,-.43),gills,i%2?.65:1.33);
    for(const [d,v,e,w,color] of [[1,0,1,.075,spot],[1,.075,.92,.28,rim],[.92,.28,.53,.58,top]]){
      b.quad(p(a,d,v),p(c,d,v),p(c,e,w),p(a,e,w),color,k);
    }
    b.tri(p(a,.53,.58),p(c,.53,.58),p(0,0,.71),tip,k);
    if(i%2===0 && i<=8){
      const size=red?.137:.084;
      const dot=t=>p(a+t*size,.748,.439);
      b.quad(dot(-1),p(a,.74-size,.439+size*.78),dot(1),p(a,.74+size,.439-size*.78),spot);
    }
  }
  if(!red) for(const a of [.54,1.28,2.3,2.79]){
    const [u,v,w]=p(a,.97,-.04),l=r*(.43+.13*sin(a*9));
    b.lathe(u,v-l,w,5,[[-.13,.008,spot],[0,.077,gills],[.12,.019,gills],[l,.014,0]]);
  }
}

export function sporelight(b) {
  shore(b,false);
  for(const [x,z,r] of [[-3.42,.4,1.29],[2.89,.6,1.45],[.85,-1.2,1.46],[-1.94,1.65,1.03],[1.98,1.84,.78]]){
    b.lathe(x,.74,z,8,[[0,r,0x11676f],[.27,r*.73,0x158987],[.38,r*.42,0x3db692]],{stretch:.68});
  }
  mushroom(b,-.98,4.15,-1.39,1.89,-.53,0);
  mushroom(b,2.52,3.38,-1.17,1.58,.46,2);
  mushroom(b,-3.29,3,.24,1.23,-.44,1);
  // The arched root and strand of lanterns frame the spring cap.
  for(let i=0;i<14;i++){
    const point=(j,d,h=0)=>[.41+(2.68+d)*cos(j*PI/14),.69+(2.37+d)*sin(j*PI/14)+h,.02-d];
    for(const [a,c,color] of [[-.2,.03,0x271d50],[.03,.07,0x61fff7],[.07,.25,0x473374]]){
      b.quad(point(i,a),point(i+1,a),point(i+1,c),point(i,c),color);
    }
    const cord=(j,h=0)=>[-2.52+j*.4,3.43+.57*j/14-.85*sin(j*PI/14)+h,.6];
    b.quad(cord(i),cord(i+1),cord(i+1,.05),cord(i,.05),0x291a53);
    if(i%2) b.lathe(...cord(i),5,[[-.28,.01,0xffbb43],[-.13,.095,0xffffa2],[0,.014,0]]);
  }
  shadow(b,.06,1.45,.86,0x10294d);
  shadow(b,-2.58,1.76,.51,0x10294d);
  mushroom(b,.06,2.12,1.45,1.24,.16,3);
  mushroom(b,3.45,1.88,1.01,.78,.17,0);
  mushroom(b,-2.58,1.68,1.76,.58,-.08,3);
  for(let i=0;i<28;i++){
    const a=i*2.38,x=(4.03+.5*sin(i*5))*cos(a),z=(2.54+.38*cos(i*2))*sin(a);
    if(Math.abs(x)<1.1) continue;
    const h=.36+.15*cos(i*4);
    b.lathe(x,.74,z,6,[[0,.05,0x6170bb],[h,.04,0xc1ffed],[h+.064,.21,i%2?0xff57c6:0x37ddd9],[h+.23,.052,0xffefdc]]);
  }
  for(let i=0;i<29;i++){
    const x=4.06*cos(i*1.76),y=1.9+.68*sin(i*2.23),z=1.13+.42*cos(i);
    b.lathe(x,y,z,4,[[-.062,.002,0x7bf5ff],[0,.039,0xffffc6],[.062,.002,0]]);
  }
}

function peak(b,x,z,h,r,lean) {
  const summit=[x+lean,h,z];
  // Staggered snow line over alternating spurs and gullies.
  const p=(i,d=1)=>{
    const a=i*PI/7,w=r*d*(i%2?.76:1);
    return [x+lean*(1-d)+w*cos(a),h-(h-.71)*d,z+.72*w*sin(a)];
  };
  const snow=i=>p(i,.46+.135*cos(i*PI)+.07*sin(i*PI*5/7));
  for(let i=0;i<14;i++){
    const bright=i%2===0;
    b.tri(summit,snow(i),snow(i+1),bright?0xabcff4:0xfaffff);
    b.tri(snow(i),p(i),p(i+1),bright?0x3a6dc0:0x85bced);
    b.tri(snow(i),snow(i+1),p(i+1),bright?0x5689d5:0xb1dafc);
  }
}

function chalet(b,x,z) {
  const p=(u,v,w=0)=>[x+u,.76+v,z+w];
  shadow(b,x,z,1,0xa5cff8);
  b.quad(p(-.73,0),p(.73,0),p(.73,1),p(-.73,1),0x984c48);
  b.tri(p(-.73,1),p(.73,1),p(0,1.71),0x752f44);
  b.quad(p(-.17,0,.01),p(.17,0,.01),p(.17,.74,.01),p(-.17,.74,.01),0x4d2e49);
  for(const s of [-1,1]){
    b.quad(p(0,1.82,.14),p(s*.98,.94,.14),p(s*.98,.94,-1.25),p(0,1.82,-1.25),s<0?0xfffcf4:0xaad1fa);
    b.quad(p(0,1.82,.14),p(s*.98,.94,.14),p(s*.98,.78,.14),p(0,1.66,.14),0x5d3451);
    b.quad(p(.29*s,.28,.01),p(.53*s,.28,.01),p(.53*s,.72,.01),p(.29*s,.72,.01),0xffdc6f);
    b.quad(p(.24*s,.24,.03),p(.58*s,.24,.03),p(.58*s,.32,.03),p(.24*s,.32,.03),0xd2edff);
  }
  b.lathe(x,1.93,z+.016,6,[[-.15,.014,0xffc459],[0,.16,0xfff294],[.15,.014,0]],{stretch:.29});
  b.lathe(x+.45,1.89,z-.69,4,[[0,.16,0x6b404e],[.68,.16,0xecfcff],[.78,.21,0xffffff]]);
}

export function frostbell(b,group,material) {
  shore(b,true);
  peak(b,-2.55,-1.26,4.24,2.12,.17);
  peak(b,2.1,-1.02,4.66,2.48,.49);
  peak(b,-.18,-1.23,5.67,2.69,-.29);
  chalet(b,1.64,2.11);
  for(const [x,z,h] of [[-4,.33,1.83],[-3.2,1.04,2.36],[-2.53,1.64,1.52],[-1.92,2.2,1.01],[-1.4,1.51,1.51],
    [4.13,-.1,1.68],[3.57,1,2.19],[2.96,1.66,1.45],[.68,1.54,1.26],[2.72,2.21,.88],[-3.76,-.96,2.21]]){
    shadow(b,x,z,.36*h,0x94c3ee);
    b.lathe(x,.76,z,7,[[0,h*.047,0x46325a],[h*.33,h*.042,0]]);
    for(const [d,w] of [[.14,.28],[.36,.224],[.59,.16]]){
      b.lathe(x,.76+h*d,z,8,[[0,h*w,0x175784],[.095*h,h*w*.9,0xe2f3ff],[.412*h,.005,0]]);
    }
  }
  for(const [x,z] of [[-2.59,2.29],[2.13,2.81],[-.68,.86],[3.91,1.14]]){
    for(const i of [-1,0,1]){
      const h=i===0?.5:i>0?.21:.32;
      b.lathe(x+i*.13,.76,z,5,[[0,.098,0x61c6fa],[h*.63,.11,0xacebff,i*.066],[h,.002,0,i*.12]]);
    }
  }
  const cable=(u,d=0)=>[-3.36+u*6.62,3.39+u*.96-.32*sin(u*PI)+d,.61];
  for(let i=0;i<16;i++) b.quad(cable(i/16),cable((i+1)/16),cable((i+1)/16,.057),cable(i/16,.057),0x233c62);
  for(const u of [0,1]){
    const [x,y,z]=cable(u);
    b.lathe(x,.76,z,6,[[0,.109,0x355080],[y-.77,.073,0x254267],[y-.71,.19,0xb4e6ff]]);
  }
  const car=new Batch();
  car.lathe(0,0,0,6,[[-1.19,.41,0xbf2845],[-1.11,.53,0xff4339],[-.85,.53,0xffbd42],[-.79,.53,0x9e2745],
    [-.4,.53,0xf03b39],[-.31,.57,0xfffeef],[-.22,.53,0xf1faff]],{stretch:.78});
  car.lathe(0,-.23,0,5,[[0,.04,0x213458],[.27,.04,0]]);
  for(const s of [-1,1]){
    const p=(x,y)=>[x*s,y,x>.26?.68-x:.368];
    for(const [l,r] of [[.025,.24],[.28,.48]]) car.quad(p(l,-.741),p(r,-.741),p(r,-.435),p(l,-.435),0x213c5d);
  }
  const cabin=car.mesh(group,material);
  return t=>cabin.position.set(...cable(.5+.39*sin(t*.54)));
}
