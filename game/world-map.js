import * as T from 'three';
import {createHero} from './hero.js';
import {Batch,palm,lighthouse,cottage} from './scenery.js';
import {ocean,route,routeHop,openWater} from './map-sea.js';
import {mapStorm} from './map-storm.js';
import {sporelight,frostbell} from './map-wilds.js';
import {sunscar} from './map-desert.js';
import {canopyFalls} from './map-jungle.js';
import {confettiCake} from './map-cake.js';
import {moonlitManor,starboundStation} from './map-night.js';
import {windmillRidge,lanternMarket,coralCathedral} from './map-voyage.js';
import {clockworkSpire} from './clock.js';
import {dragonCrown} from './dragon.js';
import {littleBigPicnic} from './picnic.js';
import {neonCity,caldera} from './map-skyline.js';

const {cos,sin,PI}=Math;
const $=id=>document.getElementById(id);

function bellwind(b,group,material) {
  const shape=Array.from({length:24},(_,i)=>1+.044*sin(2.21*i)+.05*cos(.92*i));
  b.lathe(0,0,0,24,[
    [-.04,5,0xd68c52],[.13,5,0xffd686],[.31,4.73,0xffe498],[.31,4.23,0xa95b32],
    [.54,4.26,0xf59243],[.73,4.15,0x508921],[.85,4.26,0x93ca2b],[.98,4.07,0xa6db36],
  ],{shape,stretch:.73});
  // Use the actual Bay landmarks, scaled down to the size of the model.
  const light=new Batch();
  lighthouse(light,0,0,0);
  const tower=light.mesh(group,material);
  tower.scale.setScalar(.54);
  tower.position.set(.38,.98,-.92);
  cottage(b,-1.18,.98,.34,.77);
  palm(b,-2.72,.98,-.54,.93,-.69);
  palm(b,2.34,.98,-1.01,.82,.8);
  palm(b,2.49,.98,1.03,.58,-.34);
  for(let i=0;i<35;i++){
    const a=i*2.4,r=3.45+.34*sin(7*i),s=.19+.13*cos(i*8);
    b.lathe(r*cos(a),.97,.67*r*sin(a),6,[
      [0,s,0x358747],[s*.83,.85*s,0x68b733],[s*1.37,.43*s,i%4?0x9cce2a:0xff6036]
    ]);
  }
  for(let i=0;i<6;i++){
    const z=1.53+i*.46;
    b.lathe(-2.8,.85-i*.042,z,4,[[0,.93,0x914f33],[.15,.93,i%2?0xffbe68:0xe6994b]],{phase:PI/4,stretch:.32});
    if(i%2) for(const side of [-1,1]){
      b.lathe(-2.8+side*.62,0,z,7,[[0,.104,0x733c27],[.9,.1,0xffdc82],[1,.106,0xc37a3a]]);
    }
  }
}

// One model per course in stage order. Fill the rows from the bottom up.
const islands=[bellwind,sporelight,neonCity,frostbell,caldera,sunscar,canopyFalls,confettiCake,
  moonlitManor,starboundStation,windmillRidge,lanternMarket,coralCathedral,clockworkSpire,dragonCrown,littleBigPicnic];

function marker(scene,material) {
  const token=new T.Group();
  token.name='Pip';
  scene.add(token);
  const stand=new Batch();
  stand.lathe(0,0,0,24,[[0,1.05,0x0a3456],[.16,1.15,0xfa8d14],[.33,1.17,0xffda1c],
    [.46,1.1,0xfffbd0],[.46,.89,0xffcd23],[.48,.79,0xffec71]]);
  const disc=stand.mesh(token,material);
  const hero=createHero();
  hero.root.scale.setScalar(1.27);
  hero.root.rotation.x=-.35;
  token.add(hero.root);
  const sun=new T.DirectionalLight(0xfff2d9,2.2);
  sun.position.set(-4,9,8);
  scene.add(new T.HemisphereLight(0xfff6e9,0xb6dafa,1.99),sun);
  const base=.57,feet=.47;
  const trailOffset=Math.sqrt(3)*(base+feet-.035);
  return (center,t,dt,age,hop)=>{
    const away=hop?.away??0,airborne=hop?.lift>0;
    const x=hop?hop.point.x:center.x,z=hop?2*hop.point.y:center.y;
    // Leave the island's front edge and line the top of the smaller disc
    // up with the dots. Move toward the camera to clear tall landmarks.
    const depth=6*away;
    const offset=T.MathUtils.lerp(3.72,trailOffset,away);
    token.position.set(x,base+depth,z+offset+Math.sqrt(3)*depth);
    disc.scale.x=disc.scale.z=1-.48*away;
    hero.root.rotation.y=hop?T.MathUtils.lerp(-.64,hop.heading-1,away):-.64;
    hero.root.position.y=feet+(hop?hop.lift:.52*sin(PI*Math.min(1,age*4)));
    hero.update(dt,{time:t,grounded:!airborne,facing:1,vx:airborne?6:0,vy:airborne?hop.vy:0});
  };
}

function islandButton({id,name}) {
  const button=document.createElement('button');
  button.id=id===1?'start':'start'+id;
  button.innerHTML=`<span class="islandLabel"><b>${id}</b><span>${name}</span></span>`;
  $('choice').append(button);
  return button;
}

export function createWorldMap(stages,initialUnlocked) {
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,500);
  camera.position.set(0,100,100*Math.sqrt(3));
  camera.lookAt(0,0,0);
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const centers=stages.map(()=>new T.Vector2());
  const {span,time}=ocean(scene,centers);
  const storm=mapStorm(scene,centers,span,time,initialUnlocked);
  const surroundings=openWater(scene,material);
  const pip=marker(scene,material);
  const choices=stages.map(islandButton);
  const stops=stages.map(({id})=>{
    const group=new T.Group(),b=new Batch();
    const animate=islands[id-1](b,group,material);
    b.mesh(group,material);
    scene.add(group);
    return {group,animate};
  });
  let trail;
  function resize(){
    const w=innerWidth,h=innerHeight,tall=w<h;
    // Spread the short rows across the same two headlands. This keeps turns
    // vertical and avoids putting a single island in a row by itself.
    const count=stops.length,rows=w/h<.78?6:w/h<1.39?4:3;
    const columns=Math.ceil(count/rows);
    const top=h*(tall?.19:.16),bottom=h*(tall?.856:.816);
    const stride=(bottom-top)/rows;
    const unit=Math.min(w/(columns*12.8),stride/9.98);
    span.set(w/unit,h/unit);
    const width=Math.min(span.x*(tall?.96:.94),columns*17.2);
    const coast=width*(columns-1)/columns;
    camera.left=-span.x/2;
    camera.right=-camera.left;
    camera.top=span.y/2;
    camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    $('choice').style.setProperty('--unit',unit+'px');
    $('choice').classList.toggle('compact',unit<11.2);
    // Looking down 30 degrees, a unit of depth projects to half a unit of
    // screen height. HTML controls and scenery share the same anchor.
    stops.forEach(({group},i)=>{
      const row=Math.ceil((i+1)*rows/count)-1;
      const start=Math.floor(row*count/rows),end=Math.floor((row+1)*count/rows);
      const column=row%2?end-1-i:i-start;
      const x=(column/(end-start-1)-.5)*coast;
      const wave=.38*Math.sin(column*2.7+row*2.1);
      const y=(bottom-(row+.392)*stride-h/2)/unit+wave;
      centers[i].set(x,2*y);
      group.position.set(x,0,2*y);
      choices[i].style.left=w/2+unit*x+'px';
      choices[i].style.top=h/2+unit*y+'px';
    });
    if(trail){
      scene.remove(trail.mesh);
      trail.mesh.geometry.dispose();
    }
    trail=route(scene,material,centers,tall,span);
    surroundings.layout(span,tall,count);
  }
  addEventListener('resize',resize);
  resize();

  let current,age=1,unlocked=initialUnlocked,hopFrom;
  function select(stage,record,available,hop){
    if(current && current!==stage){
      hopFrom=hop?current.id-1:null;
      age=0;
    }
    current=stage;
    if(available!==unlocked) lastDevice=null;
    unlocked=available;
    choices.forEach((button,i)=>{
      const {id,name}=stages[i];
      button.disabled=id>unlocked;
      button.toggleAttribute('data-fog',button.disabled);
      button.setAttribute('aria-pressed',String(stage===stages[i]));
      button.setAttribute('aria-label',button.disabled?'Stage '+id+' locked':'Play Stage '+id+' · '+name);
    });
    $('previousStage').disabled=$('followingStage').disabled=unlocked===1;
    $('stageName').textContent=stage.name;
    $('playStage').setAttribute('aria-label','Play '+stage.name);
    $('courseBest').textContent=record;
  }
  function update(dt,reduced){
    if(!reduced)time.value+=dt;
    age=reduced?1:age+dt;
    for(const stop of stops)stop.animate?.(time.value);
    surroundings.animate(time.value);
    return storm(dt,reduced,unlocked);
  }
  const coarse=matchMedia('(pointer:coarse)');
  let lastDevice;
  function draw(renderer,dt,reduced,device){
    const input=device==='pad'?'pad':coarse.matches?'touch':'keyboard';
    if(input!==lastDevice) {
      const pad=input==='pad';
      const play=input==='touch'?'Tap to play':`<kbd>${pad?'A':'Space'}</kbd> Play`;
      $('prompt').innerHTML=unlocked===1?`<span>${play}</span><span>Ring the bell to unlock Stage 2</span>`:
        input==='touch'?'Tap an island to play':
        `<span><kbd>←</kbd><kbd>→</kbd> Stage</span><span><kbd>${pad?'Y':'H'}</kbd> Difficulty</span><span><kbd>${pad?'A':'Space'}</kbd> Play</span>`;
      lastDevice=input;
    }
    const hop=hopFrom!=null && !reduced?routeHop(trail.legs,hopFrom,current.id-1,age):null;
    if(!hop)hopFrom=null;
    // Settle the landing spring immediately if reduced motion was enabled mid-hop.
    pip(centers[current.id-1],time.value,reduced?1:dt,age,hop);
    renderer.render(scene,camera);
  }
  return {choices,select,update,draw,finishHop(){hopFrom=null;age=1;}};
}
