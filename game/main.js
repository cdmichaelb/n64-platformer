import {Run,HARD_SPEED,COIN_POINTS,KITE_POINTS} from './run.js';
import {Sound} from './sound.js';
import {view} from './view.js';
import {createWorldMap} from './world-map.js';
import {createIntro,introDuration} from './intro.js';
import {playIntroMusic} from './intro-music.js';
import {bay} from './stage.js';
import {jungle} from './jungle-stage.js';
import {cake} from './cake-stage.js';
import {haunt} from './haunt-stage.js';
import {orbit} from './orbit-stage.js';
import {ridge} from './ridge-stage.js';
import {lantern} from './lantern-stage.js';
import {reef} from './reef-stage.js';
import {clock as spire} from './clock-stage.js';
import {dragon} from './dragon-stage.js';
import {picnic} from './picnic-stage.js';
import {desert} from './desert-stage.js';
import {cinder} from './cinder-stage.js';
import {frost} from './frost-stage.js';
import {neon} from './neon-stage.js';
import {hollow} from './hollow-stage.js';

const $=id=>document.getElementById(id);
const qa=window.__kitewakeTest;
const scene=view();
let prefs={};
try {prefs=JSON.parse(localStorage.getItem('kitewake.1'))||{};} catch {}
const audio=new Sound(prefs.audio, (text,speaker)=>{
  $('dispatch').dataset.speaker=text ? speaker : '';
  $('speaker').textContent=text ? (speaker==='pip' ? 'Pip' : 'Dispatch') : '';
  $('subtitle').textContent=text;
});
let reduced=prefs.reduced??matchMedia('(prefers-reduced-motion: reduce)').matches;
function save() {
  try {localStorage.setItem('kitewake.1',JSON.stringify({...prefs,reduced,audio:audio.config}));} catch {}
}
const clock=t=>{
  const ticks=Math.round(t*100);
  return Math.floor(ticks/6000)+':'+((ticks%6000)/100).toFixed(2).padStart(5,'0');
};
const stages=[bay,hollow,neon,frost,cinder,desert,jungle,cake,haunt,orbit,ridge,lantern,reef,spire,dragon,picnic];
const recordKeys=['best','hollowBest','neonBest','frostBest','cinderBest','desertBest','jungleBest',
  'cakeBest','hauntBest','orbitBest','ridgeBest','lanternBest','reefBest','clockBest','dragonBest','picnicBest'];
const icons=['play','mushroom','bolt','snowflake','volcano','pyramid','palm','cake','ghost','planet',
  'flower','lantern','shell','timepiece','crown','melon'];
const particleEffects=new Map([
  [neon,{splash:'glitch'}],[frost,{splash:'drift'}],[cinder,{splash:'lava'}],
  [desert,{splash:'quicksand',bloom:'whirlwind'}],[jungle,{bloom:'splash'}],
  [cake,{splash:'milk',bloom:'confetti',boost:'confetti'}],
  [haunt,{splash:'mist',bloom:'ghost'}],
  [orbit,{splash:'stardust',bloom:'stardust'}],
  [ridge,{bloom:'petals'}],[lantern,{bloom:'sparks'}],[reef,{bloom:'bubbles',splash:'bubbles'}],
  [spire,{bloom:'sparks',splash:'gear'}],[dragon,{bloom:'crystal',splash:'mist'}],
  [picnic,{bloom:'petals',splash:'crumbs',boost:'petals'}],
]);
const points=new Intl.NumberFormat('en-US');
const map=createWorldMap(stages);
let stage=stages[Number(document.body.dataset.stage)-1]??bay;
let mode='title',run,winTime=0,noticeTime=0,device='keyboard';
const keys=new Set(), touch=new Set();
let jump=false,dash=false;
function say(msg,seconds=1.1) {
  $('toast').textContent=msg;
  noticeTime=seconds;
}
function emit(type,x,y,strength) {
  if (type==='jump' && run.player.grounded)
    audio.play('step-'+run.player.floor.mat,x,run.player.y,.64);
  audio.play(type,x,y,strength,run.spentSpores.size);
  audio.comment(type,run);
  if (type!=='warning' && (!reduced || ['kite','ring','splash','win','bloom','hit'].includes(type))) {
    const effect=type==='hit'||type==='impact'?stage.hazard:particleEffects.get(stage)?.[type]??type;
    scene.burst(effect,x,y,run.player.facing);
  }
  if (type==='hit') say(stage.hazard[0].toUpperCase()+stage.hazard.slice(1)+' hit!');
  if (type==='flag') say('Checkpoint  ·  '+(stage.flags.indexOf(x)+1)+' / '+stage.flags.length);
  if (type==='kite') say('Sky kite  ·  '+run.kites+' / 3',1.33);
  if (type==='return') scene.snap(x,run.player.y);
  if (type==='win') {
    winTime=0;
    const key=recordKeys[stage.id-1];
    const records=run.speed>1 ? (prefs.hardBests??={}) : prefs;
    const record=!records[key] || run.elapsed<records[key];
    if(record) records[key]=run.elapsed;
    const scores=records.highScores??={};
    const high=run.score>(scores[stage.id]??0);
    if(high) scores[stage.id]=run.score;
    save();
    $('coinTally').textContent=run.rings+' / '+stage.rings.length;
    $('kiteTally').textContent=run.kites+' / 3';
    $('coinPoints').textContent='+'+points.format(run.rings*COIN_POINTS);
    $('kitePoints').textContent='+'+points.format(run.kites*KITE_POINTS);
    $('timePoints').textContent='+'+points.format(run.timeBonus);
    $('totalScore').textContent=points.format(run.score);
    $('highScore').textContent=high?'New high score!':'High score  '+points.format(scores[stage.id]);
    $('record').textContent=clock(run.elapsed)+(record?'  ·  New best!':'  ·  Best '+clock(records[key]));
  }
  qa?.event?.(type,x,y);
}
function reset() {
  const hard=prefs.hard===true;
  run=new Run(emit,stage,hard);
  document.body.dataset.difficulty=hard?'hard':'normal';
  $('normal').setAttribute('aria-pressed',String(!hard));
  $('hard').setAttribute('aria-pressed',String(hard));
  audio.select(stage);
  document.body.dataset.stage=String(stage.id);
  document.title='Kitewake · '+stage.name;
  $('stageResult').textContent='STAGE '+stage.id+'  ·  '+stage.name.toUpperCase()+(hard?'  ·  HARD':'');
  const best=(hard?prefs.hardBests:prefs)?.highScores?.[stage.id];
  map.select(stage,best?'Best score  '+points.format(best):'');
  const next=stages[stage.id];
  $('next').hidden=!next;
  if(next){
    const icon=icons[next.id-1]??'play';
    $('next').innerHTML=`<svg><use href="#${icon}"/></svg>Play Stage ${next.id}`;
  }
  noticeTime=winTime=0;
  scene.snap(0,0);
}
function state(next) {
  mode=document.body.dataset.mode=next;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  keys.clear(); touch.clear();
  for(const b of $('touch').children) b.classList.remove('active');
  jump=dash=false;
  $('menuTitle').textContent=next==='settings'?'Settings':'Stage '+stage.id+' paused'+(run.speed>1?' · Hard':'');
  $('resume').textContent=next==='settings'?'Done':'Resume';
  document.querySelector('.controls').innerHTML=device==='touch'
    ? 'Tap <b>Jump</b> again in the air for a double jump.'
    : device==='pad' ? '<b>Move</b> Stick &nbsp; <b>Jump twice</b> A &nbsp; <b>Dash</b> X'
    : '<b>Move</b> A / D &nbsp; <b>Jump twice</b> Space &nbsp; <b>Dash</b> Shift';
  audio.update(run,mode);
}
function difficulty(hard) {
  if (mode!=='title') return;
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  if (hard===(prefs.hard===true)) return;
  prefs.hard=hard;
  reset();
  save();
  audio.play('click');
}
$('speedBonus').textContent='+'+Math.round((HARD_SPEED-1)*100)+'%';
$('normal').onclick=()=>difficulty(false);
$('hard').onclick=()=>difficulty(true);

function choose(direction) {
  preview(stages[stage.id-1+direction]??stage);
}
function preview(target) {
  if (mode!=='title' || stage===target) return;
  if($('choice').contains(document.activeElement) && document.activeElement!==map.choices[target.id-1])
    document.activeElement.blur();
  stage=target;
  reset();
}
function begin(target=stage){
  stage=target;
  reset();
  audio.unlock();
  state('run');
  audio.play('start');
  audio.comment('start',run);
}
function pause(){
  if(mode==='won'||run.player.won) return;
  audio.unlock();
  if(mode==='run' || mode==='title') {
    state(mode==='run'?'paused':'settings');
    audio.play('open');
  } else {
    state(mode==='paused'?'run':'title');
    audio.play('click');
  }
}
function toggle() {
  $('sound').blur();
  const blocked=mode==='intro' && audio.ctx?.state!=='running';
  audio.unlock();
  audio.config.muted=!blocked && !audio.config.muted;
  audio.volume(); audio.play('click');
  refreshSound();
  save();
}
function refreshSound() {
  const blocked=mode==='intro' && !audio.config.muted && audio.ctx?.state!=='running';
  const button=$('sound');
  button.toggleAttribute('data-blocked',blocked);
  button.setAttribute('aria-label',blocked?'Enable sound':'Toggle sound');
  button.querySelector('use').setAttribute('href',audio.config.muted||blocked?'#mute':'#volume');
  button.setAttribute('aria-pressed',String(audio.config.muted));
}
reset();
// Only a new document plays the opening. Retries and trips back to the
// map never allocate it, and reduced motion goes straight to the map.
let intro=reduced?null:createIntro(),introTime=0,lastIntroFrame,stopMusic;
state(intro?'intro':'title');
if(intro && !audio.config.muted)audio.unlock();
refreshSound();
function finishIntro(){
  if(!intro)return;
  stopMusic?.();
  stopMusic=null;
  intro.dispose();
  intro=null;
  state('title');
  $('introFade').style.opacity=0;
  refreshSound();
}
function playIntro(now,dt){
  if(document.hidden)return;
  // Use visible time, independent of difficulty and the physics frame cap.
  introTime+=(now-(lastIntroFrame??now))*.001;
  lastIntroFrame=now;
  if(introTime>=introDuration){finishIntro();return;}
  if(!stopMusic && !audio.config.muted && audio.ctx?.state==='running'){
    stopMusic=playIntroMusic(audio,introTime);
    refreshSound();
  }
  intro.draw(scene.renderer,introTime,dt);
  if(introTime>24.55){
    const u=Math.min(1,(introTime-24.55)/.62);
    const zoom=1+2.6*(u-1)**3+1.6*(u-1)**2;
    $('introLogo').style.opacity=Math.min(1,4*u);
    $('introLogo').style.transform=`translate(-50%,-50%) rotate(${-12+8*zoom}deg) scale(${zoom})`;
    $('introFade').style.opacity=Math.max(0,(introTime-29.45)/.55);
  }
}
$('skipIntro').onclick=finishIntro;
$('captions').checked=audio.config.captions;
$('captions').onchange=()=>{audio.config.captions=$('captions').checked;save();};
$('motion').checked=reduced;
$('motion').onchange=()=>{reduced=$('motion').checked;save();};
for (const [key,name] of Object.entries({master:'Master',score:'Music',effects:'Effects',ambience:'Ambience',voice:'Voice'})){
  const l=document.createElement('label');
  l.innerHTML='<span>'+name+'</span><input type="range" min="0" max="100" id="'+key+'"><output></output>';
  $('mix').append(l);
  const slide=$(key),out=l.querySelector('output');
  out.value=slide.value=Math.round(audio.config[key]*100);
  slide.oninput=()=>{
    out.value=slide.value;
    audio.config[key]=slide.value/100;
    audio.config.muted=false;
    refreshSound();
    audio.volume();
    save();
  };
  slide.onchange=()=>audio.play('click');
}
$('settings').onclick=$('resume').onclick=$('pauseBtn').onclick=pause;
$('sound').onclick=toggle;
for(const [i,button] of map.choices.entries()) {
  const target=stages[i];
  button.onclick=()=>begin(target);
  button.onfocus=()=>preview(target);
  button.onpointermove=e=>{if(e.pointerType==='mouse')preview(target);};
}
for(const [id,offset] of [['previousStage',-1],['followingStage',1]]){
  $(id).onclick=e=>{
    if(e.detail)e.currentTarget.blur();
    preview(stages[(stage.id-1+offset+stages.length)%stages.length]);
  };
}
$('playStage').onclick=()=>begin();
$('again').onclick=$('restart').onclick=()=>begin();
$('next').onclick=()=>begin(stages[stage.id]);
$('select').onclick=$('home').onclick=()=>{reset();state('title');audio.play('click');};
function confirmStage() {
  begin(mode==='won'?stages[stage.id]:stage);
}
addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey) return;
  const k=e.code;
  if(k==='KeyM'){if(!e.repeat)toggle();return;}
  if(mode==='intro'){
    if(k==='Escape'||((k==='Space'||k==='Enter') && e.target!==$('sound'))){
      e.preventDefault();
      if(!e.repeat)finishIntro();
    }
    return;
  }
  if(k==='Escape'||k==='KeyP') {if(!e.repeat)pause();return;}
  if(k==='KeyH' && mode==='title') {
    device='keyboard';
    if(!e.repeat)difficulty(!prefs.hard);
    return;
  }
  if((mode==='title'||mode==='won') && /^Digit[0-9]$/.test(k)){
    const digit=Number(k.at(-1));
    const id=e.shiftKey && digit>=1 && stages[9+digit]?10+digit:digit||10;
    const target=stages[id-1];
    if(!e.repeat && target)begin(target);
    return;
  }
  if (mode==='title' && (k==='KeyA'||k==='KeyD'||k==='ArrowLeft'||k==='ArrowRight')){
    e.preventDefault();
    device='keyboard';
    if(!e.repeat) {
      choose(k==='KeyA'||k==='ArrowLeft'?-1:1);
      if(e.target instanceof HTMLButtonElement) map.choices[stage.id-1].focus();
    }
    return;
  }
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return;
  device='keyboard';
  if(k==='Space'||k.startsWith('Arrow')) e.preventDefault();
  if(e.repeat) return;
  if(mode==='title'||mode==='won') {
    if(k==='Space'||k==='Enter') confirmStage();
    return;
  }
  if(mode!=='run') return;
  if(k==='KeyR') {begin();return;}
  keys.add(k);
  if(['KeyW','Space','ArrowUp'].includes(k)) jump=true;
  if(['ShiftLeft','ShiftRight','KeyX'].includes(k)) dash=true;
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{if(mode==='run' && !qa)pause();});
document.addEventListener('visibilitychange',()=>{
  lastIntroFrame=undefined;
  if(document.hidden) {
    if(mode==='run') pause();
    audio.hush();
    audio.ctx?.suspend();
  } else audio.ctx?.resume();
});
for(const b of $('touch').children){
  const key=b.dataset.control;
  b.onpointerdown=e=>{
    device='touch';
    b.setPointerCapture(e.pointerId);
    touch.add(key);
    b.classList.add('active');
    if(key==='jump') jump=true;
    if(key==='dash') dash=true;
  };
  b.onlostpointercapture=()=>{touch.delete(key);b.classList.remove('active');};
}
addEventListener('pointerdown',e=>{
  if (e.pointerType==='touch') device='touch';
});
let padJump=false,padDash=false,padPause=false,padDifficulty=false,stick=0;
function gamepad() {
  const pad=navigator.getGamepads?.()[0];
  if (!pad) {stick=0;padJump=padDash=padPause=padDifficulty=false;return;}
  const down=i=>!!pad.buttons[i]?.pressed;
  const a=down(0),b=down(2)||down(5),menu=down(9);
  const oldStick=stick;
  stick=down(14)?-1:down(15)?1:Math.abs(pad.axes[0])>.18?pad.axes[0]:0;
  if(a||b||menu||stick||down(3)) device='pad';
  if(mode==='intro'){
    if((a&&!padJump)||(menu&&!padPause))finishIntro();
    padJump=a;padPause=menu;padDash=b;padDifficulty=down(3);
    return;
  }
  if(mode==='title' && down(3) && !padDifficulty) difficulty(!prefs.hard);
  padDifficulty=down(3);
  if(a&&!padJump) {
    if(mode==='title'||mode==='won') confirmStage();
    else if(mode==='run') jump=true;
    else pause();
  }
  if(mode==='title' && Math.abs(stick)>.5 && oldStick*Math.sign(stick)<=.5) choose(Math.sign(stick));
  if(mode==='paused' && down(1)) $('select').click();
  if(b&&!padDash && mode==='run') dash=true;
  if(menu&&!padPause) pause();
  padJump=a; padDash=b; padPause=menu;
}
function read() {
  const left=keys.has('ArrowLeft')||keys.has('KeyA')||touch.has('left');
  const right=keys.has('ArrowRight')||keys.has('KeyD')||touch.has('right');
  const held=keys.has('Space')||keys.has('ArrowUp')||keys.has('KeyW')||touch.has('jump')||padJump;
  const input={axis:(Number(right)-Number(left))||stick,held,jump,dash};
  jump=dash=false;
  return input;
}

let then=performance.now(),lastHint='';
const readInput=run=>qa?.input?.(run)??read();
// Time the reminders to the approach so the landing stays visible.
const dashHint='<b>Jump twice</b>, then <b>dash</b> as you descend';
const springHint='Jump again at the <b>top of the spring arc</b>';
const nightHints=new Map([
  [haunt,[
    [20,31,'Jump into a <b>blue ghost</b> for a lift'],
    [37,48,'Run over the <b>gold spring</b> to launch'],
    [50,59,'<b>Double jump</b> across the gap'],
    [101,125,'Climb the tower with <b>two double jumps</b>'],
    [203,228,'Ride <b>both ghosts</b>, then jump for the kite'],
    [297,311,dashHint],[478,493,springHint],[494,506,dashHint],
    [660,675,dashHint],[704,719,dashHint],[791,807,springHint],[862,875,dashHint],
    [1064,1078,dashHint],[1260,1276,dashHint],[1354,1369,dashHint],
    [1427,1462,'Ride <b>four ghosts</b>, then jump for the kite'],
    [1520,1533,dashHint],[1551,1566,dashHint],[1640,1657,springHint],
    [1699,1745,'Hold <b>right</b> through all five ghosts'],
  ]],
  [orbit,[
    [20,32,'Run straight over the <b>cyan arrows</b> for a boost'],
    [35,46,'Jump from the edge into the <b>pink star</b>'],
    [52,63,'Run over the <b>gold spring</b> to launch'],
    [102,135,'Hold <b>right</b> across both boost strips'],
    [289,305,'Jump at the <b>top of the bounce</b> for the kite'],
    [306,318,dashHint],[383,408,'Run over the arrows <b>without jumping</b> to reach the star'],
    [580,594,dashHint],[850,863,dashHint],[894,907,dashHint],
    [1052,1084,'Ride <b>three stars</b>, then jump for the kite'],
    [1225,1238,dashHint],[1417,1432,springHint],[1433,1444,dashHint],
    [1793,1828,'Ride <b>four stars</b>, then jump for the kite'],
    [1829,1841,dashHint],[1977,1990,dashHint],[2000,2016,springHint],[2017,2027,dashHint],
    [2076,2149,'Hold <b>right</b> through two boosts and all six stars'],
  ]],
]);
function frame(now) {
  const dt=Math.min(.12,(now-then)*.001);
  then=now;
  gamepad();
  if(mode==='intro')playIntro(now,dt);
  if(mode==='run') {
    run.advance(dt,readInput);
    $('count').textContent=String(run.rings).padStart(2,'0');
    $('kites').textContent=run.kites;
    $('scoreValue').textContent=points.format(run.score);
    $('time').textContent=clock(run.elapsed);
    noticeTime-=dt;
    $('toast').classList.toggle('show',noticeTime>0);
    const x=run.player.x;
    const h=device==='touch'?['◀ ▶','Jump','Dash']:device==='pad'?['Stick','A','X']:['A / D','Space','Shift'];
    const basics=device==='touch'?'Hold <b>▶</b> to run. Tap <b>Jump</b> at the edge.':
      '<b>'+h[0]+'</b> Move &nbsp; <b>'+h[1]+'</b> Jump &nbsp; <b>'+h[2]+'</b> Dash';
    const [approach,target]=stage.strikes[0];
    const firstStrike=(x>approach-3 && x<approach) || run.projectile?.x===target;
    const courseHint=(stage.hints??nightHints.get(stage))?.find(([a,b])=>x>a && x<b);
    const hint=run.wait>0?'':
      courseHint?courseHint[2]:
      firstStrike?'Dodge the '+stage.hazard+'! Stay off the <b>red target</b>':
      stage===cake && x>20 && x<31?'Run straight over the <b>rainbow arrows</b> for a boost':
      stage===cake && x>43 && x<55?'Run onto the <b>gold jelly</b> to bounce':
      stage===cake && x>58 && x<70?'Jump into the <b>blue balloon</b> for a lift':
      stage===cake && x>127 && x<143?'Jump again at the <b>top of the bounce</b> for the kite':
      stage===cake && x>195 && x<225?'Hold <b>right</b> across both rainbow strips':
      stage===cake && ((x>301 && x<315)||(x>576 && x<592)||(x>900 && x<914)||(x>1052 && x<1066)||(x>1320 && x<1334))?'<b>Jump twice</b>, then <b>dash</b> as you descend':
      stage===cake && x>391 && x<417?'Run over the arrows <b>without jumping</b> to reach the balloon':
      stage===cake && x>687 && x<714?'Ride <b>both balloons</b>, then jump for the kite':
      stage===cake && x>1144 && x<1182?'Ride <b>four balloons</b>, then jump again':
      stage===cake && x>1349 && x<1399?'Hold <b>right</b> through all five balloons':
      stage===jungle && x>23 && x<35?'Jump from the edge into the <b>water jet</b>':
      stage===jungle && x>42 && x<53?'Run over the <b>gold spring</b> to launch':
      stage===jungle && x>129 && x<154?'Ride <b>both jets</b>, then jump again for the kite':
      stage===jungle && ((x>207 && x<221)||(x>481 && x<498)||(x>695 && x<711)||(x>1035 && x<1051))?'<b>Jump twice</b>, then <b>dash</b> as you descend':
      stage===jungle && x>390 && x<418?'Ride the spring. Hold <b>right</b> through both jets':
      stage===jungle && x>511 && x<526?'Jump at the <b>top of the spring arc</b> for the kite':
      stage===jungle && x>877 && x<910?'Ride <b>three jets</b>, then jump again':
      stage===jungle && x>1061 && x<1103?'Ride the spring. Hold <b>right</b> through all four jets':
      stage===desert && x>22 && x<35?'Follow the <b>coins</b> through the sandstorm':
      stage===desert && x>=35 && x<41?'Run over the <b>gold spring</b> to launch':
      stage===desert && x>53 && x<64?'Jump into the <b>turquoise whirlwind</b> for a lift':
      stage===desert && x>129 && x<142?'<b>Double jump</b> from the summit for the kite':
      stage===desert && x>201 && x<217?'Jump at the edge. Hold <b>right</b> through both whirlwinds':
      stage===desert && ((x>287 && x<303)||(x>554 && x<570)||(x>823 && x<839))?'<b>Jump twice</b>, then <b>dash</b> as you descend':
      stage===desert && x>458 && x<472?'Jump again at the <b>top of the spring arc</b>':
      stage===desert && x>745 && x<779?'Ride <b>three whirlwinds</b>, then jump again':
      stage===cinder && x>14 && x<37?'<b>Dash</b> across orange rock, then jump!':
      stage===cinder && x>39 && x<49?'Ride the <b>steam vent</b> and jump again for the kite':
      stage===cinder && x>117 && x<133?'Jump into a <b>turquoise updraft</b> for a lift':
      stage===cinder && x>305 && x<338?'Dash across the shelf. <b>Jump twice</b>, then <b>dash</b> in the air':
      stage===cinder && x>390 && x<403?'Jump at the edge. Hold <b>right</b> through both lifts':
      stage===frost && x>7 && x<29?'Blue ice is slippery. <b>Steer back</b> to brake':
      stage===frost && x>31 && x<42?'Ride the <b>gold spring</b>, then jump again for the kite':
      stage===frost && x>107 && x<122?'Jump into the <b>snowflake</b> for a lift':
      stage===frost && x>236 && x<253?'Jump at the edge. Hold <b>right</b> through both flakes':
      stage===frost && x>311 && x<325?'Use your <b>double jump</b> to reach the high kite':
      stage===frost && x>503 && x<523?'Jump at the edge. Follow <b>three snowflakes</b>':
      stage===neon && x>26 && x<34?'Run over <b>gold pads</b> to launch':
      stage===neon && x>49 && x<65?'Run across <b>mint arrows</b> for a speed boost':
      stage===neon && x>108 && x<122?'Jump into a <b>pink gate</b> for a lift':
      stage===neon && x>245 && x<260?'Jump at the edge. Hold <b>right</b> through both gates':
      stage===neon && x>396 && x<411?'Jump at the edge. Ride <b>all three gates</b>':
      stage===hollow && x>67 && x<84?'Jump into a <b>glowing spore</b> for a lift':
      stage===hollow && x>256 && x<274?'Follow the <b>two spores</b> across':
      stage===hollow && x>29 && x<43?'Run over <b>spring mushrooms</b> to bounce':
      x<6.3 && run.clock<12?basics:
      x>16 && x<31.3 && run.clock<35?'Press <b>'+h[1]+'</b> again in the air to double jump':'';
    if(hint!==lastHint){$('hint').innerHTML=lastHint=hint;$('hint').classList.toggle('show',!!hint);}
    if(run.player.won && (winTime+=dt)>1.48) state('won');
  }
  audio.update(run,mode);
  if(mode==='title') map.draw(scene.renderer,dt,reduced,device);
  else if(mode==='run'||mode==='won') scene.draw(mode==='run'?dt*run.speed:dt,run,reduced);
  qa?.frame?.(run,mode,audio,scene);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
