import {butterflyId} from './collection.js';

// Append new sails here. Existing saves identify designs by their position
// in this catalogue. The gallery gets its route order from collection.js.
const ink='#192344', cream='#fff9db', gold='#ffcc21', red='#ff3945', blue='#1686eb';
const mint='#56f3ce',leaf='#75db3c',orange='#ff8216',pink='#ff6cac',aqua='#43e6ff';
const diamond='M0 -90 L101 -11 0 90 -101 -11Z';
const delta='M0 -90 L116 43 54 34 0 90 -54 34 -116 43Z';
const hex='M0 -90 L78 -48 78 38 0 90 -78 38 -78 -48Z';
const wing='M0 -90 L38 -42 111 -62 89 4 48 17 64 56 27 50 0 90 -27 50 -64 56 -48 17 -89 4 -111 -62 -38 -42Z';
const shield='M0 -90 L96 -33 Q84 46 0 90 Q-84 46 -96 -33Z';

export const kiteDesigns=[
  // Bellwind Bay. The first sail matches the one in the opening film.
  ['Wind Star',diamond,'#ff3928','#ffbd0a'],
  ['Whitecap',delta,'#0084f3','#00dbc4'],
  ['Bay Beacon',hex,'#204896','#ff5252'],
  // Sporelight Hollow
  ['Spot Cap',shield,'#108259','#b0e427'],
  ['Luna Moth',wing,'#6f2bb1','#e056ea'],
  ['Glow Sprout',diamond,'#024b74','#2ac6a4'],
  // Neon Overdrive
  ['Live Wire',delta,'#732ad1','#ff2694'],
  ['Pixel Heart',hex,'#06a4df','#4effcf'],
  ['Afterglow',shield,'#32258d','#fa3ca9'],
  // Frostbell Pass
  ['First Snow',diamond,'#1577dc','#54ddff'],
  ['Peak Express',hex,'#43cde7','#f4fcff'],
  ['Ice Skipper',shield,'#543bd1','#11c2fa'],
  // Cinderfall Caldera
  ['Fire Dancer',wing,'#9e1447','#ff4820'],
  ['Eclipse',diamond,'#351855','#fb3b55'],
  ['Meteor Dash',delta,'#462446','#ff7825'],
  // Sunscar Sands
  ['Scarab',wing,'#ff9e18','#ffe448'],
  ['Sandglass',hex,'#006b88','#2ed7c1'],
  ['Mirage',diamond,'#ea4738','#ffa35f'],
  // Canopy Falls
  ['Toucan',shield,'#dcf334','#10b569'],
  ['Monstera',delta,'#14aab1','#ffe936'],
  ['Raindrop',diamond,'#027b8f','#4ad755'],
  // Confetti Cake
  ['Cherry Pop',diamond,'#ff83b8','#fff0d7'],
  ['Wish Cake',shield,'#8253e7','#f257be'],
  ['Sugar Twist',wing,'#20ced7','#fff9da'],
  // Moonlit Manor
  ['Night Flight',wing,'#bb5afc','#f75a78'],
  ['Boo!',diamond,'#343090','#af3fdd'],
  ['Jack O’Light',hex,'#332059','#9a50d4'],
  // Starbound Station
  ['Liftoff',delta,'#3259dc','#0ce1ff'],
  ['Saturn',diamond,'#581b8c','#cc38cd'],
  ['Saucer',shield,'#0b3783','#755bff'],
  // Windmill Ridge
  ['Sunflower',hex,'#37bc85','#caec39'],
  ['Windmill',diamond,'#038dce','#9ee452'],
  ['Bluebird',wing,'#fc8668','#ffdc45'],
  // Lantern Market
  ['Silk Lantern',hex,'#af174f','#ffbf2d'],
  ['Lucky Cat',shield,'#18b39a','#fb364f'],
  ['Jade Teapot',diamond,'#e84f52','#ffe652'],
  // Coral Cathedral
  ['Pearl Fan',shield,'#0699c3','#64f1e1'],
  ['Sea Jelly',diamond,'#4a38b8','#0099df'],
  ['Starfish',hex,'#00aeac','#30d8ea'],
  ['Anchor',delta,'#004ba2','#ff6241'],
  ['Manta',wing,'#5357f9','#65e6f9'],
  ['Puffer',shield,'#087896','#19d7d3'],
  // Clockwork Spire
  ['High Noon',diamond,'#852448','#efa010'],
  ['Brass Cog',hex,'#006576','#64ccac'],
  ['Tower Key',delta,'#34195a','#ba4b6c'],
  ['Moonrise',shield,'#532ca4','#068db8'],
  ['Night Owl',wing,'#31255c','#9753ca'],
  ['Last Chime',diamond,'#3346c7','#ef4093'],
  // Dragon Crown
  ['Dragon Egg',hex,'#f7462c','#ffa92c'],
  ['Ice Prism',diamond,'#4730bf','#ed61e6'],
  ['Royal Gold',shield,'#127c6e','#35ecb3'],
  ['Talon',delta,'#b31e58','#ee5032'],
  ['Aurora',diamond,'#244798','#34eaad'],
  ['Ember',wing,'#6a143d','#ffbc1c'],
  // Little-Big Picnic
  ['Jam Berry',shield,'#f35484','#fff1c7'],
  ['Honey Bee',wing,'#24bbdd','#90faea'],
  ['Melon Slice',delta,'#66cc41','#f8ec54'],
  ['Oak Acorn',diamond,'#1a8871','#afdf42'],
  ['Firefly',hex,'#392370','#4279d5'],
  ['Pip',diamond,'#e4254d','#ffcc21'],
  // Moonlit Manor
  ['Crooked Spire',shield,'#6344ba','#ff925c'],
  ['Candlelight',diamond,'#372678','#c54294'],
  ['Silk Spinner',wing,'#5d398c','#47d2bd'],
  // Starbound Station
  ['Satellite',wing,'#192d80','#e85cc1'],
  ['Moon Rock',hex,'#49208e','#4a8dff'],
  ['Spacewalk',shield,'#0d669e','#22d7e2'],
  // Windmill Ridge
  ['Red Tulip',diamond,'#0aa293','#a4e82c'],
  ['Ladybug',hex,'#6db825','#fff070'],
  ['Tailwind',delta,'#258ddd','#6df1ec'],
  // Lantern Market
  ['Sakura',shield,'#583d9d','#099b97'],
  ['Paper Fan',diamond,'#be2351','#ff9a38'],
  ['Red Gate',hex,'#245787','#2ce2c2'],
].map(([name,shape,cloth,trim],i)=>({id:i+1,name,shape,cloth,trim}));

// Unlike the 72 numbered designs this one is the festival prize.
const butterfly={
  id:butterflyId,name:'Prismatic Butterfly',cloth:'#582aa1',trim:'#35fbd2',
  shape:'M0 -32 C39 -71 87 -100 113 -78 Q119 -27 79 4 Q98 56 49 75 L27 52 0 89 -27 52 -49 75 Q-98 56 -79 4 Q-119 -27 -113 -78 C-87 -100 -39 -71 0 -32Z',
};
export const kiteDesign=id=>id===butterflyId?butterfly:kiteDesigns[id-1];

const canvases=new Map();
export function kiteCanvas(id){
  if(!canvases.has(id)){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    illustrate(canvas.getContext('2d'),kiteDesign(id));
    canvases.set(id,canvas);
  }
  return canvases.get(id);
}

function illustrate(ctx,{id,shape,cloth,trim}){
  ctx.translate(128,98);
  ctx.lineJoin=ctx.lineCap='round';
  function paint(d,color=cream,w=5,stroke=ink){
    const path=typeof d==='string'?new Path2D(d):d;
    if(color){
      ctx.fillStyle=color;
      ctx.fill(path);
    }
    if(w){
      ctx.lineWidth=w;
      ctx.strokeStyle=stroke;
      ctx.stroke(path);
    }
  }
  const line=(d,c=ink,w=5)=>paint(d,null,w,c);
  function oval(x,y,rx,ry,c,w=0){
    const p=new Path2D();
    p.ellipse(x,y,rx,ry,0,0,2*Math.PI);
    paint(p,c,w);
  }
  function star(n,r1,r2,c,w=5){
    const p=new Path2D();
    for(let i=0;i<2*n;i++){
      const a=i*Math.PI/n,r=i%2?r2:r1;
      p.lineTo(Math.sin(a)*r,-Math.cos(a)*r);
    }
    p.closePath();
    paint(p,c,w);
  }
  function around(n,draw){
    ctx.save();
    for(let i=0;i<n;i++){
      draw(i);
      ctx.rotate(2*Math.PI/n);
    }
    ctx.restore();
  }
  function pair(draw){
    ctx.save();
    draw();
    ctx.scale(-1,1);
    draw();
    ctx.restore();
  }

  // Streamers and ribbon bows attach at the bottom tip of each sail.
  ctx.save();
  if(id%2)ctx.scale(-1,1);
  if(shape===delta || shape===wing){
    pair(()=>{
      paint('M-8 78 Q-3 113 30 124 Q39 129 35 145 L56 141 Q56 120 37 111 Q14 100 10 78Z',trim,4);
      line('M35 120 Q48 126 46 142',cloth,8);
    });
  }else{
    const thread='M0 78 C-2 117 44 103 44 148';
    line(thread,ink,9);
    line(thread,cream,3);
    for(const [x,y,c] of [[9,104,trim],[39,134,cloth]]){
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-.51);
      paint('M0 0 L-18 -12 Q-23 0 -18 12 L0 0 18 12 Q23 0 18 -12Z',c,4);
      oval(0,0,5,5,gold,3);
      ctx.restore();
    }
  }
  ctx.restore();

  // Patterned fabric, folded along the spars and bound with ivory tape.
  const sail=new Path2D(shape);
  paint(sail,cloth,12);
  ctx.save();
  ctx.clip(sail);
  const panels=[
    'M0 -9 V-96 H128 V-9 H-128 V92 H0Z',
    'M-120 -76 L0 44 120 -76 V-36 L0 84 -120 -36Z',
    'M0 -6 L-120 -68 V62Z M0 -6 L120 -68 V62Z',
    'M0 -6 L-55 -98 H55Z M0 -6 L-55 94 H55Z',
    'M-120 -60 L120 16 V55 L-120 -21Z M-120 -3 L120 73 V83 L-120 7Z',
  ];
  paint(panels[(id-1)%5],trim,0);
  paint('M-116 -85 H0 V88 H-116Z','#ffffff1a',0);
  paint('M0 -91 L20 80 H0Z M0 -9 L118 4 V-9Z','#2a103536',0);
  line('M0 -92 V92 M-120 -9 H120',cream,3);
  line(sail,cream,10);
  ctx.scale(.88,.88);
  line(sail,'#fff8a3cf',2);
  ctx.restore();

  // Painted emblems. Keep their broadest features clear at map scale.
  ctx.translate(0,-5);
  switch(id){
    case butterflyId:
      pair(()=>{
        paint('M4 -21 Q79 -86 105 -67 Q104 -22 73 0 L8 9Z',pink,5);
        paint('M7 -18 L99 -60 76 -17Z',orange,3);
        paint('M7 -18 L76 -17 70 0 6 10Z',gold,3);
        paint('M7 10 L73 0 Q89 40 50 67 L7 42Z',blue,5);
        paint('M7 10 L73 0 57 27 8 44Z',mint,3);
        paint('M7 17 L57 27 50 67 7 42Z','#905aff',3);
        paint('M73 -51 L77 -39 89 -35 77 -31 73 -19 69 -31 57 -35 69 -39Z',cream,3);
        oval(45,43,8,8,aqua,4);
        line('M3 -12 Q3 -39 25 -51',ink,6);
        oval(25,-51,5,5,gold,3);
      });
      paint('M0 -27 L16 3 0 61 -16 3Z',gold);
      star(4,23,9,cream,4);
      break;
    case 1:
      star(8,55,22,cream);
      star(8,37,12,gold,0);
      oval(0,0,12,12,'#00bbce',5);
      break;
    case 2:
      paint('M-54 26 Q-42 21 -30 -7 Q-5 -55 35 -26 Q45 -14 31 -5 Q19 -1 17 -11 Q-5 -2 12 14 Q26 26 55 21 Q11 61 -54 26Z',cream);
      paint('M-39 25 Q-22 13 -20 -3 Q-10 5 -10 -7 Q-6 24 34 29 Q-9 37 -39 25Z',blue,0);
      oval(35,9,5,5,cream,3);
      break;
    case 3:
      paint('M-24 42 L-15 -21 H15 L24 42Z',cream);
      paint('M-17 -8 L19 2 22 20 -20 9Z',red,0);
      paint('M-19 -21 V-37 L0 -52 19 -37 V-21Z',red);
      line('M-24 -20 H24 M-30 42 H30',ink,8);
      line('M-10 -29 H10',gold,9);
      pair(()=>paint('M30 -30 L51 -40 V-20Z',gold,3));
      break;
    case 4:
      paint('M-17 -5 Q-46 43 0 43 Q46 43 17 -5Z');
      paint('M-47 2 C-38 -67 38 -67 47 2 Q45 18 22 12 Q0 7 -22 12 Q-45 18 -47 2Z',red);
      oval(-9,-23,12,12,cream);
      oval(25,-12,8,9,cream);
      oval(-32,-5,6,7,cream);
      pair(()=>oval(10,23,3,6,ink));
      break;
    case 5:
      pair(()=>{
        paint('M0 6 Q65 -9 32 39 Q11 37 0 6Z',aqua);
        paint('M0 7 Q12 -36 66 -34 Q61 15 0 7Z');
        oval(35,-15,8,8,pink,4);
        line('M0 0 Q0 -25 17 -31');
      });
      oval(0,3,7,23,gold,5);
      break;
    case 6:
      line('M0 43 Q12 14 -6 -19',ink,12);
      line('M0 43 Q12 14 -6 -19',mint);
      paint('M-2 -13 Q0 -46 34 -44 Q33 -5 -2 -13Z',leaf);
      paint('M4 12 Q2 -24 -41 -19 Q-35 17 4 12Z',mint);
      paint('M5 24 Q8 -7 42 -4 Q38 26 5 24Z',leaf);
      break;
    case 7:
      paint('M-13 -39 H30 L6 -3 38 -4 -23 61 -8 14 -40 17Z',gold,7);
      line('M-21 5 L-5 -30 H8',cream);
      break;
    case 8:
      paint('M-48 -23 H-36 V-35 H-12 V-23 H12 V-35 H36 V-23 H48 V2 H36 V14 H24 V26 H12 V38 H-12 V26 H-24 V14 H-36 V2 H-48Z',red,7);
      paint('M-36 -12 H-25 V-24 H-13 V-12 H-24 V0 H-36Z',cream,0);
      break;
    case 9:
      oval(0,-2,46,46,gold,5);
      line('M-34 -22 H34 M-39 -10 H39',orange,6);
      paint('M-45 0 H-35 V-18 H-20 V8 H-8 V-7 H9 V-25 H24 V2 H44 L27 24 0 41 -33 25Z',ink,0);
      line('M-29 -9 H-27 M-29 1 H-27 M15 -14 H18 M15 -4 H18 M-1 3 H2',aqua);
      line('M-23 17 H24 M-12 26 H12',pink,4);
      break;
    case 10:
      around(6,()=>line('M0 0 V-51 M-12 -32 L0 -22 12 -32',ink,13));
      around(6,()=>line('M0 0 V-51 M-12 -32 L0 -22 12 -32',cream,6));
      oval(0,0,11,11,aqua,5);
      break;
    case 11:
      line('M-50 -29 L46 -54 M0 -43 V-20',ink,7);
      paint('M-25 -22 H25 Q40 -22 40 17 Q40 39 24 39 H-24 Q-40 39 -40 17 Q-40 -22 -25 -22Z',red);
      paint('M-25 -10 H25 L28 11 H-28Z',aqua,4);
      line('M0 -10 V11');
      pair(()=>oval(21,26,5,5,cream));
      break;
    case 12:
      paint('M-34 42 C-55 -68 55 -68 34 42 L0 62Z',ink);
      paint('M-24 20 Q-35 -28 0 -14 Q35 -28 24 20 L0 42Z',cream,0);
      pair(()=>oval(13,0,5,6,ink));
      paint('M-12 14 L0 10 12 14 0 25Z',orange,3);
      break;
    case 13:
      paint('M-7 48 Q-57 36 -33 -21 Q-32 -6 -22 -1 Q-12 -9 -15 -56 Q18 -44 15 -9 Q25 -9 29 -27 Q60 40 -7 48Z',orange);
      paint('M-4 40 Q-29 36 -15 11 L-7 20 Q1 11 3 -9 Q35 35 -4 40Z',gold,0);
      break;
    case 14:
      star(12,54,33,gold,4);
      oval(0,0,34,34,cream);
      oval(0,0,27,27,ink);
      break;
    case 15:
      paint('M-44 16 Q-44 0 -24 -13 L31 -44 14 -20 51 -31 31 0 45 -1 -7 42 Q-40 49 -44 16Z',orange);
      paint('M-21 7 L23 -9 -9 23Z',gold,0);
      oval(-18,18,23,23,'#713652',5);
      oval(-25,9,6,6,ink);
      oval(-9,24,7,7,ink);
      break;
    case 16:
      oval(0,-21,18,17,mint,5);
      oval(0,8,23,31,'#03a291',5);
      pair(()=>{
        paint('M14 -9 Q22 12 58 -18 L67 -38 Q42 -14 14 -9Z',blue);
        line('M23 -31 L15 -44 M24 5 L37 15 41 30');
      });
      line('M0 1 V38 M-19 -5 L0 4 19 -5');
      oval(0,-12,9,9,gold,4);
      break;
    case 17:
      paint('M-31 -41 Q-30 -15 -7 0 Q-30 15 -31 41 H31 Q30 15 7 0 Q30 -15 31 -41Z',aqua);
      paint('M-21 -28 H21 L0 1Z M-22 34 L0 10 22 34Z',gold,0);
      line('M-36 -44 H36 M-36 44 H36',ink,12);
      line('M-36 -44 H36 M-36 44 H36',orange);
      break;
    case 18:
      oval(19,-21,18,18,cream,4);
      paint('M-55 21 L-17 -31 23 21Z',gold);
      paint('M-17 -31 L-15 20 H23Z',orange,4);
      paint('M5 22 L28 -10 50 22Z',gold);
      line('M-28 34 H27',cream,6);
      break;
    case 19:
      paint('M-40 31 Q-43 -53 -2 -40 Q22 -35 19 28 L-14 50Z',ink);
      oval(-3,-9,17,24,cream);
      oval(-3,-17,6,6,ink);
      paint('M9 -30 Q56 -37 57 5 L10 1Z',gold);
      paint('M42 -21 Q53 -14 54 2 H38Z',orange,0);
      break;
    case 20:
      paint('M0 43 C-76 26 -50 -29 -11 -12 Q0 -56 30 -27 Q65 -7 35 24Z',leaf);
      line('M-11 55 L22 -13 M-4 -12 L-1 8 M-36 2 L-12 27 M24 12 L3 22 M41 -5 L13 4','#006c52',7);
      break;
    case 21:
      paint('M0 -51 C7 -30 37 -12 36 7 C34 53 -34 53 -36 7 Q-35 -13 0 -51Z',aqua);
      line('M-23 2 Q-24 17 -11 23',cream,8);
      break;
    case 22:
      line('M-22 11 Q0 -6 -1 -36 Q26 -22 22 11');
      paint('M0 -33 Q10 -54 37 -32 Q21 -18 0 -33Z',leaf);
      pair(()=>{
        oval(22,14,19,19,red,5);
        oval(16,9,5,5,cream);
      });
      break;
    case 23:
      paint('M-34 -8 H34 V35 H-34Z',pink);
      line('M-33 22 H33',cream,7);
      paint('M-37 7 V-10 Q-37 -18 -29 -18 H29 Q37 -18 37 -10 V6 Q32 14 22 6 Q10 15 0 6 Q-10 15 -22 6 Q-32 14 -37 7Z',cream,4);
      line('M0 -19 V-30',ink,12);
      line('M0 -19 V-30',red,4);
      paint('M0 -33 Q-17 -37 -1 -57 Q17 -36 0 -33Z',gold,4);
      break;
    case 24:
      pair(()=>paint('M21 0 L58 -26 55 -7 65 6 48 20Z',pink,5));
      oval(0,0,30,30,pink,6);
      around(4,()=>paint('M0 0 Q19 -19 0 -27 Q-14 -27 -17 -21 Q1 -23 0 0Z',cream,0));
      break;
    case 25:
      paint('M-11 -5 L-15 -26 0 -15 15 -26 11 -5 Q34 -37 66 -36 Q53 -29 49 -6 Q28 -10 25 13 Q7 11 0 35 Q-7 11 -25 13 Q-28 -10 -49 -6 Q-53 -29 -66 -36 Q-34 -37 -11 -5Z',ink,4);
      pair(()=>oval(6,-2,3,4,gold));
      break;
    case 26:
      paint('M-34 32 V-5 C-34 -60 34 -60 34 -5 V32 L16 22 0 35 -16 22Z');
      pair(()=>{
        oval(12,-6,5,8,ink);
        oval(21,6,5,3,pink);
      });
      oval(0,9,5,7,ink);
      break;
    case 27:
      line('M0 -24 Q-5 -46 10 -48',ink,13);
      line('M0 -24 Q-5 -46 10 -48',leaf,6);
      paint('M0 -27 C62 -42 60 52 0 39 C-60 52 -62 -42 0 -27Z',orange);
      pair(()=>paint('M6 2 L23 -12 27 3Z',ink,3));
      paint('M-25 12 H-12 V17 H-6 V12 H25 Q0 43 -25 12Z',ink,0);
      break;
    case 28:
      ctx.translate(0,-3);
      ctx.scale(.87,.87);
      ctx.rotate(.59);
      paint('M-13 7 Q-38 20 -34 48 L0 31 34 48 Q38 20 13 7Z',red);
      paint('M-14 33 Q-3 77 0 70 Q9 65 14 33Z',orange,4);
      paint('M-18 34 Q-28 -17 0 -43 Q28 -17 18 34Z');
      oval(0,3,11,11,blue,5);
      break;
    case 29:
      ctx.rotate(-.48);
      oval(0,0,37,37,orange,5);
      line('M-28 -15 Q-2 -5 32 -19',gold,8);
      paint('M-41 -11 C-117 9 103 46 41 -11 L36 -2 C51 12 -49 12 -36 -2Z',aqua,4);
      break;
    case 30:
      oval(0,-8,31,33,mint,5);
      oval(-10,-20,7,9,cream);
      oval(0,9,54,19,pink,6);
      for(const x of [-30,0,30])oval(x,11,6,6,gold,3);
      line('M-13 36 L-16 41 M13 36 L16 41 M0 38 V48',gold);
      break;
    case 31:
      around(10,()=>oval(0,-30,11,21,gold,4));
      oval(0,0,25,25,'#833b28',5);
      around(6,()=>oval(0,-14,3,3,orange));
      break;
    case 32:
      paint('M-19 40 L-9 -8 9 -8 19 40Z',cream);
      ctx.translate(0,-8);
      ctx.rotate(.72);
      around(4,()=>paint('M0 0 L-18 -44 H0Z',red,4));
      oval(0,0,9,9,gold,4);
      break;
    case 33:
      paint('M-11 0 L-57 -27 Q-53 10 -21 19 L-38 37 -12 35 Q29 35 35 -12 Q11 -44 -11 0Z',blue);
      paint('M25 -20 L48 -11 26 -6Z',gold,4);
      oval(13,-12,5,5,ink);
      line('M-28 -1 Q-15 14 1 12',cream,7);
      break;
    case 34:
      line('M0 -55 V47 M-8 44 V54 M8 44 V54',ink,6);
      oval(0,-2,37,38,red,5);
      oval(0,-2,19,38,orange,4);
      paint('M-19 -31 V-44 H19 V-31Z M-19 27 V40 H19 V27Z',gold,4);
      paint('M0 -18 L15 -2 0 14 -15 -2Z',cream,3);
      break;
    case 35:
      paint('M-36 -4 L-36 -39 -14 -26 Q0 -31 14 -26 L36 -39 V-4 C61 47 -61 47 -36 -4Z');
      pair(()=>{
        line('M10 4 Q16 -5 22 4');
        line('M27 14 H34',pink,4);
      });
      paint('M-5 11 H5 L0 17Z',red,3);
      oval(0,39,11,11,gold,4);
      break;
    case 36:
      oval(32,2,20,18,trim,5);
      paint('M-24 18 Q-43 16 -57 -15 L-42 -13 -24 -4 Q-18 -21 22 -17 C64 29 -11 54 -24 18Z',mint);
      line('M-23 -15 H24 M0 -21 V-33',ink,8);
      oval(0,-34,8,6,red,4);
      oval(4,7,10,10,gold,4);
      break;
    case 37:
      paint('M0 46 Q-72 -9 -38 -22 Q-31 -36 -16 -30 Q0 -54 16 -30 Q31 -36 38 -22 Q72 -9 0 46Z',pink);
      pair(()=>line('M0 32 L14 -23 M0 32 L35 -13','#bf295a',5));
      oval(0,15,19,19,cream,5);
      oval(6,10,6,6,'#fff');
      break;
    case 38:
      for(const x of [-22,0,22]){
        ctx.save();
        ctx.translate(x,0);
        line('M0 5 C20 25 -14 29 0 42',ink,12);
        line('M0 5 C20 25 -14 29 0 42',pink);
        ctx.restore();
      }
      paint('M-41 2 C-32 -58 32 -58 41 2 Q31 18 21 6 Q10 18 0 6 Q-10 18 -21 6 Q-31 18 -41 2Z',pink);
      pair(()=>oval(13,-9,5,6,ink));
      break;
    case 39:
      star(5,54,24,orange,5);
      around(5,()=>{
        oval(0,-29,4,4,cream);
        oval(0,-16,5,5,red);
      });
      break;
    case 40:
      line('M0 -17 V43 M-26 -1 H26 M-37 21 Q0 67 37 21',ink,18);
      line('M0 -17 V43 M-26 -1 H26 M-37 21 Q0 67 37 21',cream,8);
      oval(0,-26,11,11,cream,5);
      pair(()=>paint('M-46 9 L-45 36 -23 17Z',gold,4));
      break;
    case 41:
      line('M0 12 Q-8 29 12 50',ink,7);
      paint('M0 -23 L64 -29 Q37 -14 28 3 Q23 19 0 23 Q-23 19 -28 3 Q-37 -14 -64 -29Z','#31497f');
      pair(()=>{
        oval(12,-9,5,5,cream);
        oval(25,-13,3,3,mint);
      });
      line('M-7 7 Q0 14 7 7',aqua,4);
      break;
    case 42:
      star(12,52,33,gold,4);
      oval(0,0,35,35,gold);
      pair(()=>oval(14,-6,5,7,ink));
      oval(0,12,9,6,orange,5);
      break;
    case 43:
      oval(0,0,44,44,gold,6);
      oval(0,0,36,36,cream,4);
      around(12,i=>line('M0 -30 V-27',ink,i%3?3:6));
      line('M0 -18 V0 L16 9',ink,7);
      oval(0,0,5,5,red,3);
      break;
    case 44:
      around(8,()=>paint('M-10 -50 H10 L15 -20 H-15Z',orange,5));
      oval(0,0,34,34,gold,5);
      oval(0,0,17,17,trim,5);
      break;
    case 45:
      ctx.translate(0,10);
      ctx.rotate(.74);
      paint('M-6 -13 V48 H18 V31 H7 V19 H19 V5 H7 V-13Z',gold);
      oval(0,-26,22,22,gold,5);
      oval(0,-26,10,10,cloth,4);
      break;
    case 46:
      paint('M-3 -45 C-64 -27 -42 57 16 41 Q37 37 44 13 Q-8 32 -3 -45Z',gold);
      ctx.translate(25,-13);
      star(4,22,9,cream,4);
      break;
    case 47:
      paint('M0 -20 Q12 -13 40 -35 L35 7 Q34 39 0 44 Q-34 39 -35 7 L-40 -35 Q-12 -13 0 -20Z','#b05e43');
      pair(()=>{
        oval(16,0,17,18,cream,4);
        oval(13,0,8,9,ink);
        oval(16,-3,3,3,cream);
      });
      paint('M-8 16 L0 9 8 16 0 26Z',gold,4);
      break;
    case 48:
      oval(0,-34,10,11,gold,5);
      oval(0,30,12,13,orange,5);
      paint('M-39 27 Q-24 14 -24 -3 C-24 -42 24 -42 24 -3 Q24 14 39 27Z',gold);
      line('M-13 -1 Q-13 -11 -9 -13',cream,6);
      line('M-23 17 H23',orange,5);
      break;
    case 49:
      paint('M0 -47 C21 -47 69 45 0 45 C-69 45 -21 -47 0 -47Z',mint,6);
      oval(-8,-18,10,10,cloth);
      oval(19,6,9,11,cloth);
      oval(-12,17,13,11,cloth);
      break;
    case 50:
      paint('M0 -54 L35 -14 23 26 0 54 -23 26 -35 -14Z',aqua);
      paint('M0 -54 L12 -14 0 54 -12 -14Z',cream,4);
      paint('M-31 -13 L-14 -12 -5 43 -21 24Z',blue,0);
      line('M-33 -14 H33');
      break;
    case 51:
      paint('M-32 30 L-49 -23 -21 -4 0 -39 21 -4 49 -23 32 30Z',gold);
      pair(()=>oval(48,-23,7,7,gold,4));
      oval(0,-39,7,7,gold,4);
      paint('M0 -8 L10 4 0 15 -10 4Z',red,4);
      line('M-29 21 H29',orange);
      break;
    case 52:
      paint('M-33 35 Q-49 -4 -13 -29 Q-29 1 4 29Z',cream);
      paint('M5 55 Q-24 9 17 -36 Q5 14 36 33Z',gold);
      paint('M34 24 Q20 -3 38 -19 Q37 6 54 18Z',cream);
      break;
    case 53:
      line('M-42 -16 Q-23 -2 -14 -22 T18 -17 T41 -25',mint,10);
      line('M-27 -27 Q-6 -21 -1 -43',cream,4);
      paint('M-48 19 L-29 -4 -17 9 3 -13 38 29 0 54Z',blue);
      paint('M-17 13 L3 -10 23 16 8 10 -3 19 -7 11Z',cream,0);
      break;
    case 54:
      pair(()=>paint('M-16 -8 Q-33 -22 -26 -45 Q-18 -32 -6 -27Z',gold));
      paint('M-33 5 L-45 -24 -16 -15 Q0 -27 16 -15 L45 -24 33 5 Q20 37 0 38 Q-20 37 -33 5Z',red);
      pair(()=>paint('M8 -1 L27 -10 Q21 12 8 -1Z',cream,4));
      oval(0,24,20,13,orange,4);
      pair(()=>oval(9,23,3,4,ink));
      break;
    case 55:
      paint('M0 52 C-51 23 -59 -36 0 -23 C59 -36 51 23 0 52Z',red);
      paint('M0 -26 L-20 -41 -17 -28 -39 -19 -13 -16 -9 -5 0 -14 16 -8 15 -17 36 -21 12 -27 10 -44Z',leaf,4);
      pair(()=>{
        oval(24,1,3,5,cream);
        oval(11,16,3,5,gold);
      });
      oval(0,32,3,5,cream);
      break;
    case 56:
      pair(()=>paint('M0 10 C-91 17 -57 -58 -12 -14Z'));
      oval(0,4,23,36,gold,5);
      line('M-17 4 H17 M-13 24 H13',ink,10);
      pair(()=>oval(9,-12,4,5,ink));
      break;
    case 57:
      paint('M0 -34 L65 23 Q0 86 -65 23Z',leaf,6);
      paint('M0 -34 L55 15 Q0 67 -55 15Z',red,5,cream);
      pair(()=>{
        oval(10,1,3,5,ink);
        oval(28,15,3,5,ink);
      });
      oval(0,20,3,5,ink);
      break;
    case 58:
      ctx.rotate(.38);
      paint('M-31 -8 Q-34 35 0 44 Q34 35 31 -8Z',orange);
      line('M0 -31 Q-4 -42 7 -49',ink,9);
      paint('M-39 -6 Q-40 -35 0 -35 Q40 -35 39 -6Z','#9f5231');
      line('M-16 7 Q-15 16 -8 20',cream,6);
      break;
    case 59:
      oval(0,15,40,40,'#ffe43c55');
      oval(0,15,28,28,gold,5);
      oval(0,18,17,17,cream);
      pair(()=>{
        paint('M4 -11 C47 -32 57 29 23 12Z',mint,4);
        line('M7 -18 Q4 -32 19 -42');
        oval(21,-42,5,5,gold,3);
      });
      oval(0,-14,14,15,ink,3);
      pair(()=>oval(6,-15,3,4,cream));
      break;
    case 60:
      paint('M-34 -4 L-33 -42 -10 -21 Q0 -24 10 -21 L33 -42 34 -4 48 14 0 43 -48 14Z',orange,6);
      paint('M-40 13 Q-20 -1 0 20 Q20 -1 40 13 L0 38Z',cream,0);
      pair(()=>{
        oval(15,1,5,7,ink);
        paint('M22 -21 L29 -31 29 -16Z',ink,0);
      });
      oval(0,19,7,5,ink);
      break;
    case 61:
      paint('M-31 35 L-37 -2 -19 -7 -22 -18 13 -22 17 4 34 -5 32 35Z',ink);
      paint('M-32 -13 Q-11 -32 -17 -54 L23 -19Z','#b47bff');
      oval(-3,-2,13,13,gold,4);
      line('M-3 -10 V-2 L3 1',ink,4);
      line('M-21 15 V24 M-3 19 V26 M21 12 V23',gold,7);
      break;
    case 62:
      paint('M-18 -6 H18 V36 H-18Z',gold);
      paint('M-19 -8 H19 V4 Q12 16 7 6 V16 Q1 26 -6 16 V6 Q-18 13 -19 3Z',cream,4);
      paint('M-35 32 H35 Q29 49 0 49 Q-29 49 -35 32Z',orange);
      paint('M0 -9 C-28 -14 0 -41 -2 -55 C11 -44 29 -18 0 -9Z',orange);
      oval(0,-21,7,9,cream);
      break;
    case 63:
      line('M0 -49 V-19',cream,4);
      pair(()=>line('M16 -8 L37 -21 39 -31 M20 -3 L48 -11 56 0 M19 7 L44 10 45 22 M15 17 L31 28 27 39',ink,7));
      oval(0,1,28,28,ink);
      pair(()=>{
        oval(11,0,9,11,cream);
        oval(9,3,5,6,ink);
      });
      line('M-5 17 Q0 21 5 17',pink,4);
      break;
    case 64:
      ctx.rotate(-.19);
      line('M-42 0 H42 M0 -11 V-34',ink,8);
      pair(()=>{
        paint('M23 -17 H60 V17 H23Z',blue);
        line('M26 0 H57 M41 -14 V14',aqua,4);
      });
      paint('M-15 -17 H15 V17 H-15Z',gold);
      paint('M-22 17 Q0 49 22 17Z',cream);
      oval(0,-34,7,7,red,4);
      break;
    case 65:
      oval(-4,3,40,40,cream,6);
      oval(-19,-9,12,11,'#a197df',4);
      oval(10,16,10,9,'#a197df',4);
      oval(-18,18,5,5,'#a197df');
      ctx.translate(30,-28);
      star(4,23,8,gold,4);
      break;
    case 66:
      line('M-24 39 H24',ink,15);
      line('M-24 39 H24',orange,6);
      oval(0,-2,40,41,cream,5);
      pair(()=>paint('M36 -11 H47 V13 H36Z',gold,4));
      oval(0,2,30,24,ink);
      line('M-19 1 Q-16 -10 -5 -11',aqua,6);
      ctx.translate(13,6);
      star(4,12,4,cream,0);
      break;
    case 67:
      line('M0 -8 V46',ink,8);
      pair(()=>paint('M0 41 Q-4 17 35 11 Q30 35 0 41Z',leaf));
      paint('M-27 -35 L-13 -25 0 -47 13 -25 27 -35 C35 24 -35 24 -27 -35Z',red);
      line('M-16 -14 Q-15 -7 -9 -6',cream,5);
      break;
    case 68:
      ctx.rotate(.45);
      pair(()=>line('M10 -26 L20 -43 M26 -8 L42 -18 M28 7 H45 M22 19 L36 33',ink,7));
      oval(0,-22,21,19,ink);
      oval(0,8,34,34,red,6);
      line('M0 -25 V40');
      pair(()=>{
        oval(8,-32,4,4,cream);
        oval(18,1,8,8,ink);
        oval(13,23,6,6,ink);
      });
      break;
    case 69:
      ctx.translate(0,9);
      for(const [c,w] of [[ink,16],[cream,7]])
        line('M-30 -12 H-4 C14 -12 11 -36 -5 -33 M-50 9 H32 C60 9 53 -23 32 -14 M-21 30 H6 C23 30 20 54 3 51',c,w);
      break;
    case 70:
      around(5,()=>paint('M0 2 Q-30 -22 -10 -46 L0 -38 10 -46 Q30 -22 0 2Z',pink,4));
      around(5,()=>line('M0 -10 V-23',cream,5));
      oval(0,0,13,13,gold,5);
      break;
    case 71:
      paint('M0 40 L-52 -9 Q0 -70 52 -9Z',cream);
      paint('M-30 11 Q0 -27 30 11 L0 40Z',red,4);
      line('M-28 -18 L0 40 28 -18 M0 -29 V40',ink,4);
      oval(0,38,8,8,gold,4);
      break;
    case 72:
      pair(()=>paint('M22 -25 H34 L39 38 H24Z',red));
      paint('M-46 -11 H46 V0 H-46Z',red,4);
      paint('M-55 -38 Q0 -21 55 -38 L48 -23 Q0 -10 -48 -23Z',red,6);
      paint('M0 -20 L10 -9 0 3 -10 -9Z',gold,4);
      pair(()=>line('M27 30 H35',gold,5));
      break;
  }
}
