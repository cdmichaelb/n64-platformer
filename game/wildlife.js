import * as T from 'three';
import {Batch} from './islands.js';

const {abs,cos,sin,PI}=Math;
const {smoothstep}=T.MathUtils;
const ink=0x172443,ivory=0xfff7dc,orange=0xff9f1a;
const oval=new T.SphereGeometry(1,8,5);
const shade=new T.Mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({
  color:0x241935,transparent:true,opacity:.26,depthWrite:false
}));
shade.rotation.x=-PI/2;

// One mesh per joint, shared by all copies. Faces point along local +Z.
function gull(id,tip) {
  const body=new Batch(),wing=new Batch();
  // Ravens at the Manor, crested songbirds in the canopies and little
  // finches in the snow. Keep the Bay gulls' dark tips on their wings.
  const [coat=ivory,crown=0xfffef5,eye=ink]=({
    2:[0x8fe8ff,0xffefe2],4:[0xffba73,0x4d516d,ivory],5:[0xffb234,0xffe4b0],
    7:[0x18cc90,0xffd936],8:[0xffafbc],9:[0x4c497c,0x353060,0xffdc67],
    13:[0x66deff],14:[0xf8bd48],15:[0x31d49a,0xffdc5a],16:[0xffdb9e]
  })[id]??[];
  body.add(oval,coat,0,.238,-.018,.185,.174,.303);
  body.add(oval,crown,0,.422,.173,.18,.184,.193);
  if(id===7 || id===15)body.add(oval,tip,0,.583,.094,.055,.151,.051,-.97);
  body.rod(orange,[0,.408,.314],[0,.391,.537],.076,.18,5);
  body.add(oval,coat,0,.254,-.275,.14,.046,.214,.24);
  for(const s of [-1,1]){
    body.add(oval,eye,s*.141,.454,.262,.036,.046,.039);
    body.add(oval,orange,s*.084,.051,.04,.058,.054,.122);
  }
  // A pale leading edge, blue coverts and separated dark flight feathers.
  const wrist=[.376,.045,.136],elbow=[.344,.03,-.181];
  wing.tri(crown,[0,0,.111],wrist,[0,.018,-.092]);
  wing.tri(id===9?0x55458b:0x97c2ea,[0,.018,-.092],wrist,elbow);
  wing.tri(tip,wrist,elbow,[.714,-.067,-.112]);
  wing.tri(tip,[.45,.008,.024],elbow,[.588,-.054,-.231]);
  const model=body.build(),right=wing.build(),left=right.clone();
  model.name='Shore bird';
  left.position.set(-.145,.28,.028);
  right.position.set(.145,.28,.028);
  model.add(left,right);
  return model;
}

// A little shore crew in the local island colours.
const jerseys=[0x037fbe,0xe94283,0x0acddd,0xdb3147,0x05afa9,0x095ab7,0xe94b31,0xc83885,
  0x7353dd,0x1faec6,0xe33b56,0xd32e36,0x9150c4,0x116879,0x149574,0xc52d57];
function fan(jersey,rabbit){
  const body=new Batch(),head=new Batch(),arm=new Batch();
  const fur=rabbit?0xffe2bb:0xb86435;
  body.add(oval,jersey,0,.321,0,.267,.285,.222);
  body.rod(ivory,[0,.21,0],[0,.273,0],.25,1.08,10);
  body.rod(ink,[0,.471,0],[0,.533,0],.241,1,10);
  body.add(oval,0xffc435,0,.471,.23,.058,.061,.033);
  head.add(oval,fur,0,0,0,.364,.316,.296);
  head.add(oval,ivory,0,-.084,.185,.244,.144,.139);
  for(const s of [-1,1]){
    body.add(oval,fur,s*.135,.081,.032,.111,.094,.15);
    const w=rabbit?.092:.128,h=rabbit?.237:.13,y=rabbit?.314:.203;
    head.add(oval,fur,s*.241,y,0,w,h,.084,0,0,-.32*s);
    head.add(oval,0xff988b,s*.241,y,.047,w*.56,h*.78,.046,0,0,-.32*s);
    head.add(oval,ink,s*.133,.012,.267,.043,.065,.041);
    head.add(oval,0xffffff,s*.133-.008,.036,.304,.013,.015,.009);
    head.add(oval,0xff9986,s*.217,-.069,.224,.063,.033,.019,0,.5*s);
  }
  head.add(oval,ink,0,-.053,.321,.056,.038,.027);
  head.add(oval,0x5b2836,0,-.131,.319,.043,.049,.021);
  head.add(oval,jersey,0,.253,.033,.218,.111,.207,0,0,.12);
  head.add(oval,ivory,0,.357,.028,.066,.062,.066);
  arm.add(oval,jersey,0,-.086,0,.098,.142,.107);
  arm.add(oval,fur,0,-.231,0,.1,.112,.095);
  const model=body.build(),face=head.build(),left=arm.build(),right=left.clone();
  model.name=rabbit?'Rabbit spectator':'Bear spectator';
  face.position.y=.771;
  left.position.set(-.22,.435,.071);
  right.position.set(.22,.435,.071);
  model.add(face,left,right);
  return model;
}

// Reuse just the handful of rigs around the camera, even on the long acts.
function pool(scene,model){
  const copies=[];
  let count=0;
  return {
    take(x,y,z,r){
      if(!copies[count]){
        const actor=model.clone(),shadow=shade.clone();
        scene.add(actor,shadow);
        copies.push({actor,shadow});
      }
      const {actor,shadow}=copies[count++];
      actor.visible=true;
      shadow.visible=r>0;
      actor.position.set(x,y,z);
      shadow.position.set(x,y+.025,z);
      shadow.scale.set(r,r*.71,1);
      return actor;
    },
    end(){
      for(let i=count;i<copies.length;i++)copies[i].actor.visible=copies[i].shadow.visible=false;
      count=0;
    }
  };
}

// Favor the middle of a broad landing. Try its ends when a falling hazard,
// launch pad or flag already occupies the middle. Leave tunnel roofs clear.
function perches(stage){
  const reserved=[...stage.flags,...stage.springs,...(stage.boosts??[]),...stage.strikes.map(([,x])=>x)];
  const birds=[];
  let next=0;
  for(const {left,right,top,mat} of stage.spans){
    if(right<next+2.36 || mat==='crust')continue;
    const spots=left<0?[stage.id===3?4.1:5.08]:[(left+right)/2-.84,left+.91,right-2.59];
    const x=spots.find(u=>u>=next && u<=stage.finish-10 && right-u>=2.36 &&
      stage.caveAmount(u)<.1 && stage.caveAmount(u+1.68)<.1 && reserved.every(at=>abs(at-u-.84)>2.9) &&
      stage.rings.every(c=>c.y>top+1.09 || (abs(c.x-u)>.49 && abs(c.x-u-1.68)>.49)));
    if(x===undefined)continue;
    birds.push({x,y:top,size:1},{x:x+1.68,y:top,size:.85});
    next=x+39+12*cos(x);
  }
  return birds;
}

function spectators(stage){
  const flags=stage.flags.map((flag,i)=>{
    const {top}=stage.floorAt(flag),side=i%2?-1:1;
    const offsets=[1.06,-1.06,1.54,-1.54,2.21,-2.21,1.26,-1.26];
    // Keep faces out from behind low coins on the checkpoint landings.
    const spots=offsets.map(d=>flag+side*d);
    return spots.find(x=>stage.floorAt(x)?.top===top &&
      stage.rings.every(coin=>abs(coin.x-x)>.67 || coin.y>top+1.6))??spots[0];
  });
  return [-1.69,...flags,stage.finish-1.14,stage.finish+1.14].map(x=>({x,y:stage.floorAt(x).top}));
}

function fly(actor,bird,t,age){
  const {size,dir=1,x}=bird;
  const lift=smoothstep(age,0,.16),beat=age*23+x;
  const peck=Math.max(0,cos(2*t+x))**12;
  const rest=size===1?1.09:2*PI-1.09,yaw=dir>0?2.36:2*PI-2.36;
  actor.position.x+=dir*age*(3.8+size);
  actor.position.z-=age*(3+3*age);
  actor.position.y+=age*6.48+.076*lift*sin(beat);
  actor.rotation.set(.31*peck*(1-lift)-.4*lift,rest+(yaw-rest)*lift,.19*lift*sin(age*5),'YXZ');
  actor.scale.setScalar(size*(1-smoothstep(age,1.48,2.1)));
  for(let i=0;i<2;i++){
    const wing=actor.children[i],s=i?1:-1;
    wing.scale.x=s*(.61+.39*lift);
    wing.rotation.set(-.67*(1-lift),s*1.28*(1-lift),s*(lift*(.24+.87*sin(beat))-.05),'YXZ');
  }
}

function watch(actor,p,t,cheer,scale){
  const [head,left,right]=actor.children;
  const dx=p?p.x-actor.position.x:0,phase=t*12+actor.position.x;
  const turn=.67*Math.atan(dx*.72);
  actor.rotation.y=.41*turn;
  const tilt=p?-.47*Math.atan2(p.y+.34-actor.position.y,1.8+abs(dx)):0;
  head.rotation.set(tilt,.59*turn,.055*sin(phase*.23),'YXZ');
  const hop=cheer*Math.max(0,sin(phase));
  actor.position.y+=.207*hop;
  actor.scale.set(scale,scale*(1+.064*hop+.023*sin(phase*.32)),scale);
  left.rotation.z=-.51-cheer*(1.71+.34*cos(phase));
  right.rotation.z=.51+cheer*(1.71-.34*cos(phase));
}

export function createWildlife(scene,stage){
  const birds=perches(stage),audience=spectators(stage);
  const jersey=jerseys[stage.id-1];
  const flock=pool(scene,gull(stage.id,stage.id===1?0x31527c:jersey));
  const crew=[pool(scene,fan(jersey,false)),pool(scene,fan(jersey,true))];
  let previous,waiting;
  return (time,{player:p,wait,cheats},reduced)=>{
    const t=reduced?0:time,awake=wait<=0 && !cheats.active('invisible') && !reduced;
    const reset=previous!==p || (waiting && wait<=0) || reduced;
    for(const bird of birds){
      const dx=bird.x-p.x;
      if(reset || abs(dx)>36)bird.start=null;
      if(abs(dx)>36)continue;
      if(bird.start===null && awake && abs(dx)<3.4 && abs(p.y-bird.y)<3.2){
        bird.start=t;
        bird.dir=dx<0?-1:1;
      }
      const age=bird.start===null?0:t-bird.start;
      if(age<2.1)fly(flock.take(bird.x,bird.y,-.64,.29*(1-smoothstep(age,0,.21))),bird,t,age);
    }
    previous=p;
    waiting=wait>0;
    const moving=p.grounded?smoothstep(abs(p.vx),0,5):1;
    for(const [i,{x,y}] of audience.entries()){
      const distance=abs(p.x-x);
      if(distance>36)continue;
      const who=(i+stage.id)%2;
      const cheer=p.won?1:awake?moving*(1-smoothstep(distance,2.6,6.1)):0;
      watch(crew[who].take(x,y,-.91,.34),awake?p:null,t,cheer,who?.91:1);
    }
    flock.end();
    for(const team of crew)team.end();
  };
}
