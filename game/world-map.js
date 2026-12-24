import * as T from 'three';
import {createHero} from './hero.js';
import {createDashTrail} from './dash-trail.js';
import {Batch,palm,lighthouse,cottage} from './scenery.js';
import {ocean,route,routeHop,openWater} from './map-sea.js';
import {mapStorm} from './map-storm.js';
import {kiteFestival,markerKite} from './kite-festival.js';
import {islandKites} from './collection.js';
import {cleared} from './progress.js';
import {chainLayout,pageOf,pageSize} from './map-layout.js';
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

// The acts on each island share its model.
const islands=[bellwind,sporelight,neonCity,frostbell,caldera,sunscar,canopyFalls,confettiCake,
  moonlitManor,starboundStation,windmillRidge,lanternMarket,coralCathedral,clockworkSpire,dragonCrown,littleBigPicnic];

export function islandModel(id,material){
  const group=new T.Group(),b=new Batch();
  const animate=islands[id-1](b,group,material);
  b.mesh(group,material);
  return {group,animate};
}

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
  const equipped=markerKite(token,hero);
  const wake=new T.Group();
  wake.rotation.x=-PI/6;
  wake.scale.setScalar(1.27);
  token.add(wake);
  const trail=createDashTrail(wake);
  let restingYaw=-.64;
  function setOutfit(outfit){
    hero.setOutfit(outfit);
    // Show the long end of a new scarf while Pip is standing on the disc.
    restingYaw=outfit.pinned?.length ? .31 : outfit.scarf ? -.28 : -.64;
    trail.setTrail(outfit.trail);
    trail.sample();
  }
  const sun=new T.DirectionalLight(0xfff2d9,2.2);
  sun.position.set(-4,9,8);
  scene.add(new T.HemisphereLight(0xfff6e9,0xb6dafa,1.99),sun);
  const base=.57,feet=.47;
  const trailOffset=Math.sqrt(3)*(base+feet-.035);
  function move(center,t,dt,age,hop,idleSeconds,island,reduced){
    const away=hop?.away??0,airborne=hop?.lift>0;
    const x=hop?hop.point.x:center.x,z=hop?2*hop.point.y:center.y;
    // Leave the island's front edge and line the top of the smaller disc
    // up with the dots. Move toward the camera to clear tall landmarks.
    const depth=6*away;
    const offset=T.MathUtils.lerp(3.72,trailOffset,away);
    token.position.set(x,base+depth,z+offset+Math.sqrt(3)*depth);
    disc.scale.x=disc.scale.z=1-.48*away;
    hero.root.rotation.y=hop?T.MathUtils.lerp(restingYaw,hop.heading-1,away):restingYaw;
    hero.root.position.y=feet+(hop?hop.lift:.52*sin(PI*Math.min(1,age*4)));
    wake.position.y=hero.root.position.y;
    wake.scale.x=wake.scale.y*(hop?T.MathUtils.lerp(1,sin(hop.heading),away):1);
    hero.update(dt,{time:t,grounded:!airborne,facing:1,vx:airborne?6:0,vy:airborne?hop.vy:0,
      idleSeconds,island,reduced});
    equipped.animate(t);
  }
  return {move,setEquipped:equipped.setEquipped,setOutfit};
}

// Bells are shared across difficulties just like the act picker. Opening the
// map for testing or previewing the festival must not fill in either count.
export function islandProgress(prefs,{id,act},collected){
  const goals=act?[1,2]:[undefined],ids=islandKites(id);
  const bells=goals.filter(n=>cleared(prefs,id,n)).length;
  const kites=ids.filter(n=>collected.has(n)).length;
  return {bells,goals:goals.length,kites,total:ids.length};
}

function islandButton({id,name}) {
  const button=document.createElement('button');
  button.id=id===1?'start':'start'+id;
  button.innerHTML=`<span class="islandLabel"><b>${id}</b><span>${name}</span>
    <small class="islandProgress" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="#ffdb38"><path d="M10 4a2 2 0 1 1 4 0c7 2 3 9 8 12v2H2v-2c5-3 1-10 8-12M9 20a3 3 0 0 0 6 0"/></svg>
      <strong></strong><svg><use href="#kite"/></svg><strong></strong>
    </small></span>`;
  $('choice').append(button);
  return button;
}

const padlock='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 10V7a6 6 0 0 1 12 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="3" y="9" width="18" height="14" rx="4" fill="currentColor"/><path d="M12 14v4" stroke="#123454" stroke-width="3" stroke-linecap="round"/></svg>';
function pageButton(first,last){
  const button=document.createElement('button');
  button.id='mapPage'+(pageOf(first)+1);
  button.innerHTML=padlock+first+'–'+last;
  button.setAttribute('aria-label','Stages '+first+' through '+last);
  $('mapPages').append(button);
  return button;
}

export function createWorldMap(stages,initialUnlocked,finalCleared) {
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,500);
  camera.position.set(0,100,100*Math.sqrt(3));
  camera.lookAt(0,0,0);
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  // The route is continuous in world space. The sea and clouds use positions
  // relative to the camera so they stay aligned during a page crossing.
  const centers=stages.map(()=>new T.Vector2()),local=centers.map(p=>p.clone());
  const {span,time,festival}=ocean(scene,local);
  const storm=mapStorm(scene,local,span,time,initialUnlocked,finalCleared);
  const horizon=new T.Group();
  scene.add(horizon);
  const surroundings=openWater(horizon,material);
  const pip=marker(scene,material);
  const pages=Array.from({length:Math.ceil(stages.length/pageSize)},(_,i)=>
    pageButton(i*pageSize+1,Math.min(stages.length,(i+1)*pageSize)));
  const choices=stages.map(islandButton);
  const stops=stages.map(({id})=>{
    const {group,animate}=islandModel(id,material);
    scene.add(group);
    const lock=document.createElement('span');
    lock.className='islandLock';
    lock.setAttribute('aria-hidden','true');
    lock.innerHTML=padlock+id;
    $('choice').append(lock);
    return {group,animate,lock};
  });
  const kites=kiteFestival(stops,choices,horizon,span,festival);
  function setProgress(prefs,collected,previewFestival){
    kites.setCollection(collected,previewFestival);
    choices.forEach((button,i)=>{
      const {bells,goals,kites,total}=islandProgress(prefs,stages[i],collected);
      const [wins,found]=button.querySelectorAll('strong');
      wins.textContent=bells+'/'+goals;
      found.textContent=kites+'/'+total;
      button.toggleAttribute('data-cleared',bells===goals);
      button.toggleAttribute('data-complete',bells===goals && kites===total);
      button.setAttribute('aria-description',bells+' of '+goals+' bell'+(goals===1?'':'s')+' rung, '+kites+' of '+total+' kites collected');
    });
    if(current)describeProgress();
    $('splash').toggleAttribute('data-festival',festival.value);
    $('splash').setAttribute('aria-label',festival.value?'World map · Kite festival':'World map');
    const ribbon=$('mapRibbon');
    ribbon.textContent=festival.value?'KITE FESTIVAL':'WORLD MAP';
    ribbon.setAttribute('font-size',festival.value?'25':'33');
  }
  let trail,current,age=1,unlocked=initialUnlocked,hopFrom=null,flight=null;
  let viewPage=0,panStart=0,clearTime=0,idleSeconds=0;
  function describeProgress(){
    $('playStage').setAttribute('aria-description',choices[current.id-1].getAttribute('aria-description'));
  }
  function framePage(page,force=false){
    if(!force && viewPage===page)return;
    viewPage=page;
    const offset=page*span.x;
    camera.position.x=horizon.position.x=offset;
    stops.forEach(({group,lock},i)=>{
      local[i].copy(centers[i]);
      local[i].x-=offset;
      group.visible=i<unlocked && Math.abs(local[i].x)<span.x*.5+6;
      const translate=(pageOf(i+1)-page)*innerWidth+'px';
      choices[i].style.translate=lock.style.translate=translate;
    });
  }
  function resize(){
    const w=innerWidth,h=innerHeight,tall=w<h;
    const {unit,anchors}=chainLayout(w,h);
    span.set(w/unit,h/unit);
    camera.left=-span.x/2;
    camera.right=-camera.left;
    camera.top=span.y/2;
    camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    $('choice').style.setProperty('--unit',unit+'px');
    $('choice').classList.toggle('compact',unit<8);
    // Looking down 30 degrees, a unit of depth projects to half a unit of
    // screen height. HTML controls and scenery share the same anchor.
    stops.forEach(({group,lock},i)=>{
      const {x,y}=anchors[i];
      const center=centers[i].set((x-w/2)/unit+pageOf(i+1)*span.x,2*(y-h/2)/unit);
      group.position.set(center.x,0,center.y);
      choices[i].style.left=lock.style.left=x+'px';
      choices[i].style.top=lock.style.top=y+'px';
    });
    if(trail){
      scene.remove(trail.mesh);
      trail.mesh.geometry.dispose();
    }
    trail=route(scene,material,centers,tall,span);
    surroundings.layout(span,tall);
    kites.layout(tall,anchors,unit);
    framePage(viewPage,true);
  }
  addEventListener('resize',resize);
  resize();

  function select(stage,record,available,hop,finished){
    idleSeconds=0;
    finalCleared=finished;
    if(current && current!==stage){
      hopFrom=hop?current.id-1:null;
      panStart=viewPage;
      age=0;
      flight=hop?routeHop(trail.legs,hopFrom,stage.id-1,0):null;
    }
    current=stage;
    const page=pageOf(stage.id);
    const changed=available!==unlocked;
    if(changed)lastDevice=null;
    unlocked=available;
    if(hopFrom===null)framePage(page,changed);
    pages.forEach((button,i)=>{
      button.disabled=i*pageSize>=unlocked;
      button.setAttribute('aria-pressed',String(i===page));
    });
    choices.forEach((button,i)=>{
      const {id,name}=stages[i];
      button.hidden=pageOf(id)!==page;
      button.disabled=id>unlocked;
      stops[i].lock.hidden=button.hidden || !button.disabled;
      button.toggleAttribute('data-fog',button.disabled);
      button.setAttribute('aria-pressed',String(stage===stages[i]));
      button.setAttribute('aria-label',button.disabled?'Stage '+id+' locked':'Play Stage '+id+' · '+name);
    });
    $('previousStage').disabled=$('followingStage').disabled=unlocked===1;
    $('stageName').textContent=stage.name;
    $('playStage').setAttribute('aria-label','Play '+stage.name);
    describeProgress();
    $('courseBest').textContent=record;
  }
  function update(dt,reduced,pending){
    if(!reduced)time.value+=dt;
    age=reduced?1:age+dt;
    // Move the camera before updating the storm so the clearings stay
    // attached to their islands, including during the page crossing.
    if(hopFrom!==null){
      flight=reduced?null:routeHop(trail.legs,hopFrom,current.id-1,age);
      const page=pageOf(current.id);
      framePage(flight?T.MathUtils.lerp(panStart,page,T.MathUtils.smoothstep(flight.progress,0,1)):page);
      if(!flight)hopFrom=null;
    }
    idleSeconds=flight || pending || age<.25 ? 0 : idleSeconds+dt;
    for(const stop of stops)if(stop.group.visible)stop.animate?.(time.value);
    surroundings.animate(time.value);
    // The homecoming has already swept all three pages clear.
    const revealed=storm(dt,reduced || finalCleared,unlocked,viewPage,finalCleared);
    // Let the player see the entire cleared page before the camera
    // and Pip leave together. Same-page unlocks have no extra delay.
    if(!reduced && pending && pageOf(pending.id)>pageOf(current.id)){
      clearTime=revealed?clearTime+dt:0;
      return clearTime>=.36;
    }
    clearTime=0;
    return revealed;
  }
  const coarse=matchMedia('(pointer:coarse)');
  let lastDevice;
  function draw(renderer,dt,reduced,device){
    const input=device==='pad'?'pad':coarse.matches?'touch':'keyboard';
    if(input!==lastDevice) {
      const play=input==='touch'?'Tap to play':'<kbd>Space</kbd> Play';
      $('prompt').innerHTML=input==='pad'?'<span><kbd>↑ ↓</kbd> Menu</span><span><kbd>← →</kbd> Stage</span><span><kbd>A</kbd> Play</span>':
        unlocked===1?`<span>${play}</span><span>Ring the bell to unlock Stage 2</span>`:
        input==='touch'?'Tap an island to play':
        `<span><kbd>←</kbd><kbd>→</kbd> Stage</span><span><kbd>H</kbd> Difficulty</span><span>${play}</span>`;
      lastDevice=input;
    }
    // Settle the landing spring immediately if reduced motion was enabled mid-hop.
    pip.move(centers[current.id-1],time.value,reduced?1:dt,age,flight,idleSeconds,current.id,reduced);
    kites.animate(time.value);
    renderer.render(scene,camera);
  }
  return {choices,pages,select,update,draw,setProgress,setEquipped:pip.setEquipped,setOutfit:pip.setOutfit,finishHop(){
    hopFrom=flight=null;age=1;clearTime=idleSeconds=0;
    framePage(pageOf(current.id));
  }};
}
