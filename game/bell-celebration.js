import * as T from 'three';
import {Batch} from './scenery.js';
import {paper} from './voyage-models.js';
import {clamp01} from './stage.js';
import {finalAct} from './progress.js';

const {PI,sin,cos,abs,exp}=Math;
const gold=0xffbc17,lemon=0xffef70,ivory=0xfffbe1,ink=0x20204c,mint=0x43ffec;
const spread=t=>1-exp(-4*t);

// Little folded ornaments. Bake the different facets into vertex colours
// so the lanterns, sparks and other small details read even at night.
function rosette(b,n,r,inside,color,x=0,y=0,z=0){
  const tip=i=>{
    const a=i*PI/n,d=i%2?inside:r;
    return [x+d*sin(a),y+d*cos(a),z];
  };
  for(let i=0;i<2*n;i++)b.tri([x,y,z+.17*r],tip(i),tip(i+1),color,i%2?.74:1.2);
}
function band(b,inner,outer,color,start=0,end=2*PI,z=0){
  const edge=(i,r)=>[r*cos(i),r*sin(i),z];
  for(let i=0;i<16;i++){
    const a=start+(end-start)*i/16,c=start+(end-start)*(i+1)/16;
    b.quad(edge(a,inner),edge(a,outer),edge(c,outer),edge(c,inner),color,.97-.18*cos(a));
  }
}

// Pairs perform on opposite sides of the arch. Positions are relative to
// the foot of the bell, with one local clock per pair for staggered launches.
const islands={
  1:{ // Bellwind Bay — a flight of little Wind Stars
    pairs:4,spark:0xff483d,
    build(b){
      for(const s of [-1,1]){
        const edge=[s*.47,.06,0];
        b.tri([0,.48,0],edge,[0,0,.14],s<0?gold:0xff4137);
        b.tri([0,-.5,0],edge,[0,0,.14],s<0?0xf02532:gold);
        b.tri([0,-.53,0],[s*.15,-.65,0],[s*.16,-.45,0],0x03d5dd);
      }
      rosette(b,4,.23,.09,ivory,0,0,.15);
    },
    fly(place,t,i){
      const u=spread(t);
      place(1.72+u*(2.34+i*.94)+.29*sin(6*t+i),3.2+u*(2.25-i*1.18)+t,
        -.41+.33*sin(6*t+i),1-.07*i);
    },
  },
  2:{ // Sporelight Hollow — spotted caps bob up in two spirals
    pairs:5,spark:mint,
    build(b){
      b.lathe(0,0,0,8,[[-.38,.17,ivory],[.01,.11,mint],[.05,.43,0xfb48b0],[.24,.35,0xff73d4],[.4,.12,ivory]]);
      for(const s of [-1,0,1])rosette(b,4,.073,.06,ivory,s*.24,.19+.055*cos(s*3),.39-.09*abs(s));
    },
    fly(place,t,i){
      const a=5*t+i*1.72;
      place(2.67+spread(t)*(2.28+1.54*cos(a)),.87+2.54*t+.94*i,.27*cos(a),.87+.23*sin(a),.68*sin(a));
    },
  },
  3:{ // Neon Overdrive — chevrons racing along three lanes
    pairs:6,spark:0xff3bb3,delay:.073,
    build(b){
      for(const s of [-1,1])for(const [x,c] of [[-.5,0xff2ea9],[-.08,mint]]){
        b.quad([x,.44*s,0],[x+.29,.44*s,0],[x+.68,0,.08],[x+.39,0,.08],c);
      }
    },
    fly(place,t,i,s){
      const lane=i%3-1;
      place(1.89+4.32*t,3.27+lane*(.59+1.65*t),lane*.3+(s<0?PI:0),.9);
    },
  },
  4:{ // Frostbell Pass — the six-armed flurry drifts back down
    pairs:6,spark:0x48dfff,delay:.026,
    build(b){
      for(let i=0;i<6;i++){
        const a=i*PI/3,p=(r,d)=>[r*cos(a)-d*sin(a),r*sin(a)+d*cos(a),.1*r];
        b.quad(p(0,-.055),p(.5,-.055),p(.5,.055),p(0,.055),0xf4ffff);
        for(const s of [-1,1])b.quad(p(.15,0),p(.32,.17*s),p(.41,.17*s),p(.24,0),0x57daff);
      }
      rosette(b,6,.22,.115,0x009bff,0,0,.04);
    },
    fly(place,t,i){
      place(1.17+spread(t)*(1.27+.86*i)+.3*sin(t*5+i*.61),3.3+2.61*spread(t)-2.44*t*t+.76*cos(i*2.67),
        t*(i%2?3:-3),i%2?.72:1.08);
    },
  },
  5:{ // Cinderfall Caldera — twin fountains of flame
    pairs:5,spark:0xff5819,
    build(b){
      b.lathe(0,0,0,7,[[-.51,.02,0xfd3615],[-.17,.35,0xff6710],[.2,.22,gold,-.1],[.67,0,0,.12]]);
      rosette(b,5,.2,.15,lemon,0,-.17,.35);
    },
    fly(place,t,i){
      const x=2.68+1.04*t+.98*i*spread(t);
      place(x,.35+t*(15-i*.68-9.8*t),.24*sin(t*12+i)-.16*i,.96-.062*i);
    },
  },
  6:{ // Sunscar Sands — gilded rays fan out around a solar disc
    pairs:6,spark:lemon,
    build(b){
      rosette(b,8,.51,.27,gold);
      band(b,.17,.28,0x08599b,0,2*PI,.1);
      rosette(b,5,.19,.16,mint,0,0,.12);
    },
    fly(place,t,i){
      const u=spread(t),a=(i-2.5)*.46*u;
      place(1.05+3.75*u*cos(a),3.31+2.88*sin(a),1.43*u,.96);
    },
  },
  7:{ // Canopy Falls — a gust folds the leaves back towards the water
    pairs:6,spark:0xb1ff26,
    build(b){
      for(const s of [-1,1]){
        const edge=[.36*s,.16,0],base=[.21*s,-.31,0],rib=[0,0,.19];
        b.tri([0,.6,0],edge,rib,s<0?0xb4f42a:0x079960);
        b.quad(edge,base,[0,-.5,0],rib,s<0?0x7cdc33:0x038257);
      }
      b.tri([0,.5,.05],[-.042,-.59,.25],[.042,-.59,.25],lemon);
    },
    fly(place,t,i){
      const a=i*2.31+4.3*t;
      place(2.21+spread(t)*(.21+i*.9)+.35*sin(a),3.26+sin(PI*t*.94)*1.85-.29*i+.74*cos(a),
        -a*.82,.82+.23*cos(a),.46*sin(a));
    },
  },
  8:{ // Confetti Cake — twist-wrapped sweets tumble like confetti
    pairs:5,spark:0xff3b92,delay:.012,
    build(b){
      for(const s of [-1,1])b.tri([s*.21,0,0],[s*.58,.24,.07],[s*.58,-.24,-.07],0x36ffff);
      rosette(b,5,.34,.31,0xff2986);
      rosette(b,5,.23,.12,ivory,0,0,.07);
    },
    fly(place,t,i){
      place(1.95+spread(t)*(1.41+1.05*i)+t*.14,3.35+t*(6.2-i*1.03-3.12*t),i+t*(i%2?7:-6),.95);
    },
  },
  9:{ // Moonlit Manor — tiny ghosts playing peekaboo beside the posts
    pairs:3,spark:0xab75ff,delay:.12,
    build(b){
      b.lathe(0,0,0,8,[[-.26,.4,0xb7f1ff],[.18,.36,0xfdffff],[.4,.22,ivory],[.46,.02,ivory]]);
      for(const s of [-1,0,1])b.tri([s*.26-.14,-.24,.18],[s*.26+.14,-.24,.18],[s*.26,-.43,.15],0xb7f1ff);
      for(const s of [-1,1]){
        rosette(b,4,.08,.072,ink,.142*s,.1,.39);
        rosette(b,4,.066,.05,0xff83a4,.245*s,-.06,.32);
      }
      rosette(b,4,.057,.048,ink,0,-.06,.4);
    },
    fly(place,t,i){
      const a=i*2.1+t*5.8;
      place(2.34+spread(t)*(1.07+i*.84)+.67*cos(a),1.73+i*1.71+.76*sin(a),-.34*cos(a),1.19);
    },
  },
  10:{ // Starbound Station — ringed planets on a tilted orbit
    pairs:5,spark:mint,
    build(b){
      b.lathe(0,0,0,10,[[-.36,0,0x8628ef],[-.19,.31,0xff54a1],[.09,.36,0xc85eff],[.23,.28,0x9068ff],[.36,0]]);
      for(let i=0;i<16;i++){
        const p=(j,r)=>[r*cos(j*PI/8),-.21*r*sin(j*PI/8),r*sin(j*PI/8)];
        b.quad(p(i,.41),p(i,.61),p(i+1,.61),p(i+1,.41),lemon);
      }
    },
    fly(place,t,i,s){
      const a=i*PI/5+t*2.4,u=spread(t);
      // Near the bottom of the orbit, pass behind the whole cheering crew.
      place((1.49+3.48*u)*cos(a),3.53+s*(2.61*sin(a)+.58*cos(a)),-.41*s,.87+.18*s*sin(a),2.12*s*sin(a)-.89);
    },
  },
  11:{ // Windmill Ridge — flowers turning on twin windmill rotors
    pairs:5,spark:0xffb819,
    build(b){
      rosette(b,10,.49,.26,gold);
      rosette(b,10,.37,.21,lemon,0,0,.09);
      rosette(b,6,.21,.19,0x973f1f,0,0,.16);
    },
    fly(place,t,i){
      const a=i*2*PI/5+t*3.3,u=spread(t);
      place(1.74+u*(3.32+1.39*cos(a)),3.58+u*1.39*sin(a),a,1.04);
    },
  },
  12:{ // Lantern Market — paper lanterns leave the ground in procession
    pairs:4,spark:gold,delay:.12,
    build(b){
      paper(b,0,-.5,0,1);
      rosette(b,4,.21,.11,lemon,0,0,.51);
      b.lathe(0,0,0,6,[[-.73,.094,gold],[-.5,.032]]);
    },
    fly(place,t,i){
      place(2.58+i*1.19+.24*sin(4*t+i),.87+t*(4.64-i*.36),.18*cos(4*t+i),.95-.043*i);
    },
  },
  13:{ // Coral Cathedral — a wave of open pearl shells
    pairs:5,spark:0x63f3ff,delay:.077,
    build(b){
      const p=(a,r)=>[r*sin(a),r*cos(a)-.31,.05*r];
      for(let i=-3;i<=3;i++){
        const a=i*.36;
        b.quad(p(a,0),p(a-.18,.74),p(a,.83),p(a+.18,.74),i%2?0xff729c:0xffb293);
      }
      rosette(b,6,.197,.182,ivory,0,-.16,.11);
    },
    fly(place,t,i){
      const a=6*t-.69*i;
      place(2.5+spread(t)*(.68+i*1.1),3.33+1.51*sin(a),.45*cos(a),1+.16*sin(a));
    },
  },
  14:{ // Clockwork Spire — twelve cogs tick around the dial
    pairs:6,spark:gold,delay:.025,
    build(b){
      band(b,.16,.365,gold);
      for(let i=0;i<8;i++){
        const a=i*PI/4,p=(r,d)=>[r*cos(a)-d*sin(a),r*sin(a)+d*cos(a),.018];
        b.quad(p(.31,-.1),p(.47,-.1),p(.47,.1),p(.31,.1),lemon);
      }
      band(b,.12,.21,0x00afa3,0,2*PI,.035);
    },
    fly(place,t,i){
      // The dial is open at six o'clock, framing the spectators.
      const beat=t*3.5,step=Math.floor(beat)+spread(4*(beat%1)),a=-.91+i*.45;
      place((4.66+1.31*exp(-5*t))*cos(a),3.48+3.06*spread(t)*sin(a),step*.8*(i%2?1:-1),.92);
    },
  },
  15:{ // Dragon Crown — a rising arch of jewelled crowns
    pairs:4,spark:0xff4b78,delay:.09,
    build(b){
      b.quad([-.4,-.29,0],[.4,-.29,0],[.43,.03,.04],[-.43,.03,.04],gold);
      for(const i of [-1,0,1]){
        b.tri([.26*i-.17,0,.03],[.26*i+.17,0,.03],[.5*i,i?.34:.55,0],lemon);
        rosette(b,4,.099,.064,i?mint:0xff176b,i*.264,-.13,.08);
      }
    },
    fly(place,t,i){
      const u=spread(t);
      place(2.82+u*(2.4-1.43*i),1.8+u*(.57+1.43*i)+.14*sin(6*t+i),-.57+.17*i,1.19);
    },
  },
  16:{ // Little-Big Picnic — melon wedges bounce across the table
    pairs:5,spark:0x92f736,delay:.077,
    build(b){
      band(b,.51,.65,0x09854c,PI,2*PI);
      band(b,.45,.52,0xcfff6e,PI,2*PI);
      band(b,0,.45,0xff3154,PI,2*PI);
      for(const i of [-1,0,1])rosette(b,4,.063,.042,ink,i*.235,-.255+.081*abs(i),.034);
    },
    fly(place,t,i){
      const bounce=t<1?3.1*(1-t)+3.28*sin(t*PI):2.69*abs(sin((t-1)*4.1))*exp(1-t);
      place(2.82+(.65+1.28*i)*spread(t*.89),.84+bounce*(1-.2*i),t*(i%2?3.75:-3.75),1.03);
    },
  },
};

// Just two draws for the whole display. Share the buffers between courses
// and build each folded shape only when the player first reaches its bell.
export function createBellCelebration(parent){
  const root=new T.Group(),glint=new Batch(),models=new Map();
  root.name='Bell celebration';
  root.visible=false;
  parent.add(root);
  rosette(glint,4,1,.31,0xffffff);
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const star=glint.geometry();
  function instances(name,count){
    const mesh=new T.InstancedMesh(star,material,count);
    mesh.name=name;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  }
  const ornaments=instances('Bell ornaments',12),sparks=instances('Bell sparkles',40);
  const pose=new T.Object3D(),color=new T.Color();
  let player,age,side,size;
  function place(x,y,angle,r,z=0){
    pose.position.set(side*x,y,z);
    pose.rotation.set(-.1,0,side*angle);
    pose.scale.setScalar(r*size);
    pose.updateMatrix();
    ornaments.setMatrixAt(ornaments.count++,pose.matrix);
  }
  return (dt,run,reduced)=>{
    if(!run.player.won){
      root.visible=false;
      player=null;
      return;
    }
    const {stage}=run,theme=islands[stage.id];
    if(player!==run.player){
      player=run.player;
      age=0;
      if(!models.has(theme)){
        const model=new Batch();
        theme.build(model);
        models.set(theme,model.geometry());
      }
      ornaments.geometry=models.get(theme);
      root.position.set(stage.finish,stage.floorAt(stage.finish).top,.13);
      for(let i=0;i<sparks.instanceMatrix.count;i++)sparks.setColorAt(i,color.setHex(i%3?theme.spark:ivory));
      sparks.instanceColor.needsUpdate=true;
    }
    // The results card follows 1.48 real seconds after the strike, even
    // on Very Hard. Picnic's last bell rings longer before the ending film.
    age+=dt;
    const duration=finalAct(stage)?3:1.47;
    root.visible=age<duration;
    if(!root.visible)return;
    const time=reduced?.78:age;
    ornaments.count=0;
    for(side=-1;side<=1;side+=2){
      for(let i=0;i<theme.pairs;i++){
        const t=time-i*(theme.delay??.049);
        if(t<=0)continue;
        size=clamp01(t*7)*(reduced?1:clamp01((duration-age)*3.7));
        theme.fly(place,t,i,side);
      }
    }
    ornaments.instanceMatrix.needsUpdate=true;
    sparks.visible=!reduced && age<1.36;
    if(!sparks.visible)return;
    // Two glints at the lip of the bell, timed to its first two swings.
    for(let i=0;i<sparks.count;i++){
      const u=clamp01((time-(i%2)*.38)/.98);
      const a=i*2.4,r=(2.45+2.72*sin(i*4.1)**2)*spread(u);
      const d=(.116+.087*cos(i*3.7)**2)*sin(PI*u)**.69;
      const x=Math.sign(cos(a))*(1.25+r*(.36+.64*abs(cos(a))));
      pose.position.set(x,3.32+r*.58*sin(a)-.38*u*u,.67);
      pose.rotation.set(0,0,a+u);
      pose.scale.setScalar(d);
      pose.updateMatrix();
      sparks.setMatrixAt(i,pose.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
  };
}
