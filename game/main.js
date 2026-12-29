import {Run} from './run.js';
import {createResults} from './results.js';
import {actionFor} from './bindings.js';
import {connectedPads,createGamepads} from './gamepad.js';
import {createLifecycle} from './lifecycle.js';
import {createRumble} from './rumble.js';
import {createGuidance} from './guidance.js';
import {createControls} from './controls.js';
import {createGraphics} from './graphics.js';
import {createTitleMenu} from './title-menu.js';
import {navigate,focusItem} from './menu-nav.js';
import {createCheats} from './cheats.js';
import {createCheatMenu} from './cheat-menu.js';
import {createGhostStore} from './ghost.js';
import {createProfileStore} from './profile-store.js';
import {difficulties,savedDifficulty} from './difficulty.js';
import {Sound} from './sound.js';
import {view} from './view.js';
import {createWorldMap} from './world-map.js';
import {kiteCount,kiteId,loadCollection} from './collection.js';
import {kiteDesigns} from './kite-art.js';
import {bankCoins,discoveryFor,loadWardrobe} from './wardrobe.js';
import {createWardrobe} from './wardrobe-menu.js';
import {loadPatches} from './patch-progress.js';
import {trackPatches} from './patch-run.js';
import {createPatchBook,notifyPatch} from './patch-book.js';
import {loadRadio,listenForRadio} from './radio.js';
import {createRadio} from './cottage-radio.js';
import {pickWeather} from './weather.js';
import {pageSize,pageOf} from './map-layout.js';
import {bestFor,recordWin,cleared,canPlayActTwo,unlockedThrough,clearProgress,completed,finalAct} from './progress.js';
import {clock,trackPlaytime} from './voyage-log.js';
import {createEnding} from './ending.js';
import {createIntro,introDuration} from './intro.js';
import {playIntroMusic} from './intro-music.js';
import {createTitle} from './title.js';
import {playTitleMusic} from './title-music.js';
import {bay} from './stage.js';
import {jungle} from './jungle-stage.js';
import {cake} from './cake-stage.js';
import {acts} from './acts.js';
import {desert} from './desert-stage.js';
import {cinder} from './cinder-stage.js';
import {frost} from './frost-stage.js';
import {neon} from './neon-stage.js';
import {hollow} from './hollow-stage.js';

const $=id=>document.getElementById(id);
const desktop=window.kitewakeDesktop;
const handheld=desktop?.handheld??document.body.hasAttribute('data-handheld');
document.body.toggleAttribute('data-handheld',handheld);
const qa=desktop?null:window.__kitewakeTest;
const scene=view();
const profiles=createProfileStore(desktop?()=>desktop.profile:undefined);
const prefs=profiles.load();
const saveMessages={
  recovered:'Progress restored from a backup.',
  'no-backup':'Progress saved. Backup unavailable.',
  conflict:'Save changed elsewhere. Reload to use it. This session cannot save.',
  damaged:'Save and backups unreadable. Reset progress to start a new save.',
  newer:'This save needs a newer version of Kitewake. Changes will not be saved.',
  unavailable:'Cannot save progress. Changes last only this session.',
};
function showSaveStatus(){
  const banner=$('saveStatus'),message=saveMessages[profiles.status];
  const saved=['ok','recovered','no-backup'].includes(profiles.status);
  for(const id of ['controls','ending','cheat','patch','wardrobe','radio'])$(id+'Warning').hidden=saved;
  if(banner.dataset.status==='recovered' && !message)return;
  banner.dataset.status=profiles.status;
  banner.hidden=!message;
  banner.textContent=message??'';
  if(profiles.status==='recovered')setTimeout(()=>{
    if(banner.dataset.status==='recovered')banner.hidden=true;
  },6000);
}
showSaveStatus();
let collection=loadCollection(prefs);
delete prefs.codes;
const cheats=createCheats(prefs);
let wardrobe;
let radioLog=loadRadio(prefs,collection.collected);
prefs.difficulty=savedDifficulty(prefs);
delete prefs.hard;
const difficultyIds=Object.keys(difficulties);
const ghosts=createGhostStore(undefined,desktop?(desktop.profileId??'guest'):undefined);
const ghostModes={race:$('ghostRace'),splits:$('ghostSplits'),off:$('ghostOff')};
const audio=new Sound(prefs.audio, (text,speaker)=>{
  $('dispatch').dataset.speaker=text ? speaker : '';
  $('speaker').textContent=text ? (speaker==='pip'?'Pip':speaker==='ferry'?'Ferry':'Gale') : '';
  $('subtitle').textContent=text;
});
let reduced=prefs.reduced??matchMedia('(prefers-reduced-motion: reduce)').matches;
function save() {
  playtime.sample(run);
  if(!cheats.shadow)prefs.landingShadow=false;
  else delete prefs.landingShadow;
  prefs.patches=patches.data;
  if(Object.keys(radioLog).length)prefs.radio=radioLog;
  else delete prefs.radio;
  if(wardrobe.coins || wardrobe.owned.length || Object.keys(wardrobe.equipped).length)prefs.wardrobe=wardrobe;
  else delete prefs.wardrobe;
  if(collection.collected.size)prefs.collectedKites=[...collection.collected];
  else delete prefs.collectedKites;
  if(collection.equipped)prefs.equippedKite=collection.equipped;
  else delete prefs.equippedKite;
  const saved=profiles.save({...prefs,reduced,audio:audio.config});
  if(saved)desktop?.syncAchievements?.(patches.data.earned);
  showSaveStatus();
  return saved;
}
const [haunt,orbit,ridge,lantern,reef,spire,dragon,picnic]=acts.map(([first])=>first);
const stages=[bay,hollow,neon,frost,cinder,desert,jungle,cake,haunt,orbit,ridge,lantern,reef,spire,dragon,picnic];
const secondActs=new Map(acts.map(([,second])=>[second.id,second]));
const icons=['play','mushroom','bolt','snowflake','volcano','pyramid','palm','cake','ghost','planet',
  'flower','lantern','shell','timepiece','crown','melon'];
const particleEffects=new Map([
  [neon,{splash:'glitch'}],[frost,{splash:'drift'}],[cinder,{splash:'lava'}],
  [desert,{splash:'quicksand'}],[cake,{splash:'milk',boost:'confetti'}],
  [haunt,{splash:'mist'}],[orbit,{splash:'stardust'}],[reef,{splash:'bubbles'}],
  [spire,{splash:'gear'}],[dragon,{splash:'mist'}],[picnic,{splash:'crumbs',boost:'petals'}],
]);
const points=new Intl.NumberFormat('en-US');
const results=createResults(points);
let unlocked=unlockedThrough(prefs),pendingIsland;
// The last island has no subsequent unlock to signal its completion.
const finalCleared=()=>unlocked===stages.length && (prefs.unlockAll===true || completed(prefs));
const map=createWorldMap(stages,unlocked,finalCleared());
const courses=stages.flatMap(s=>s.act?[s,secondActs.get(s.id)]:[s]);
const playtime=trackPlaytime(prefs,courses);
let patches=loadPatches(prefs,courses),patchRun,patchTime=0,runPatches=[];
wardrobe=loadWardrobe(prefs,collection.collected,patches.data.earned.length);
const patchBook=createPatchBook(audio,id=>{
  if(!patches.pin(id))return false;
  applyOutfit();
  save();
  return true;
});
function syncPatches(){
  const before=wardrobe.patchCount;
  patches.sync(collection,wardrobe,radioLog);
  const {earned}=patches.data;
  if(before===earned.length)return;
  patchBook.counter(patches.data);
  for(const id of earned.slice(before)){
    if(mode==='run'){
      runPatches.push(id);
      if(['nap','meant','occupational'].includes(id))audio.conversation(id,()=>{});
    }
    notifyPatch(id,earned.indexOf(id)+1);
    patchTime=2.7;
  }
}
function earnPatch(id){
  if(patches.data.earned.includes(id))return;
  patches.award(id);
  // Results for a bell are announced and saved together after finish().
  if(run.player.won)return;
  syncPatches();
  save();
}
function recordSpore(){
  if(patches.data.spores>=10)return;
  patches.data.spores++;
  syncPatches();
  save();
}
function recordWeather(){
  if(!run.weather || patches.data.weather.includes(stage.id))return;
  patches.data.weather.push(stage.id);
  syncPatches();
  save();
}
function markHeard(id){
  if(radioLog[id]!=='found')return;
  radioLog[id]='heard';
  syncPatches();
  syncRadio();
  save();
}
function syncRadio(){
  $('openRadio').toggleAttribute('data-new',Object.values(radioLog).includes('found'));
}
const radio=createRadio(stages,audio,markHeard,()=>{
  if(patches.data.horn>=5)return;
  patches.data.horn++;
  syncPatches();
  save();
});
function receiveCall(id,fresh){
  // Kite discoveries are saved together with their call in emit().
  if(fresh && id!=='snow' && id!=='wish'){
    save();
    if(id==='brass'){
      audio.play('open');
      say('Brass foghorn  ·  Cottage radio',2.4);
    }else if(!audio.canFollow())say('New call  ·  Cottage radio',2);
  }
  audio.conversation(id,complete=>{
    if(complete){
      markHeard(id);
      if(noticeTime<=0)say('Call saved  ·  Cottage radio',1.8);
    }
  });
}
let testingFestival=false;
function syncCollection(){
  syncRadio();
  map.setProgress(prefs,collection.collected,testingFestival);
  map.setEquipped(collection.equipped);
  updateWardrobeButton();
}
syncCollection();
// A stage link selects an island on the same route as the map controls.
const requested=Number(document.body.dataset.stage);
let stage=stages[Math.min(requested,unlocked)-1]??bay;
let linkedAct=stage.act && requested===stage.id ? Number(new URLSearchParams(location.search).get('act')) : 0;
const nextCourse=()=>stage.act===1 ? secondActs.get(stage.id) : stages[stage.id];
const courseName=()=>stage.name+(stage.act?' · Act '+stage.act:'');
// Steam Input may not expose the controller until the first button press.
// Show the right cues and focus before that first press on a handheld.
let device=handheld?'pad':'keyboard';
let mode='title',settingsFrom,run,winTime=0,noticeTime=0,newKites=0;
const pausedRun=()=>mode==='paused' || (mode==='settings' && settingsFrom==='paused');
const inEnding=()=>mode==='ending'||mode==='summary';
const ending=createEnding({stages,courses,audio,state,save,renderer:scene.renderer,leave(target){
  if(target==='map')$('home').click();
  else{
    state(target);
    audio.play('click');
  }
}});
function endingDue(){
  return finalAct(stage) || (completed(prefs) && collection.collected.size===kiteCount && prefs.encoreSeen!==true);
}
function startEnding(fromRun){
  if(!completed(prefs))return;
  ending.start({prefs,kites:collection.collected.size,patches:patches.data.earned.length,
    outfit:outfit(),reduced,course:fromRun?stage:null},fromRun && !finalAct(stage));
}
let race,splitUntil=0;
const cheatMenu=createCheatMenu(cheats,audio,shadowChanged=>{
  if(pausedRun()){
    run.cheats.apply(cheats);
    ghostReady();
  }
  cheatMenu.sync(pausedRun() && run.cheats.used);
  if(shadowChanged)save();
});
function openCheats(){
  if(!cheats.unlocked)return;
  closeDebug();
  cheatMenu.open(device);
}
for(const id of ['openCheats','menuCheats','mapCheats','endingReward'])$(id).onclick=openCheats;
let titleScene,stopTitle,stopMusic,intro,lastIntroFrame,introTime;
const outfit=()=>({...wardrobe.equipped,pinned:patches.data.pinned});
const initialCount=wardrobe.patchCount;
patches.sync(collection,wardrobe,radioLog);
patchBook.counter(patches.data);
if(wardrobe.patchCount!==initialCount)save();
else desktop?.syncAchievements?.(patches.data.earned);
function updateWardrobeButton(){
  const total=collection.collected.size;
  $('wallet').textContent=points.format(wardrobe.coins);
  $('collectionCount').textContent=total+' / '+kiteCount;
  $('openWardrobe').setAttribute('aria-label','Pip’s wardrobe, '+wardrobe.coins+' coins, '+total+' of '+kiteCount+' kites');
}
function applyOutfit(){
  scene.setOutfit(outfit());
  map.setOutfit(outfit());
  titleScene?.setOutfit(outfit());
  updateWardrobeButton();
}
applyOutfit();
const fittingRoom=createWardrobe({
  courses,sound:type=>audio.play(type),
  onChange(){
    syncPatches();
    applyOutfit();
    save();
  },
  onEquip(id){
    collection.equipped=id;
    run.equippedKite=id;
    map.setEquipped(id);
    save();
  },
});
const onTitle=()=>mode==='title' || (mode==='settings' && settingsFrom==='title');
const mixMode=()=>onTitle() || mode==='quit'?'title':mode;
const keys=new Set(), touch=new Set();
const pads=createGamepads();
addEventListener('gamepaddisconnected',event=>pads.disconnect(event.gamepad.index));
const rumble=createRumble();
let guidance;
const controls=createControls(prefs,()=>{save();refreshControls();},pads);
const graphics=createGraphics(prefs,save,scene,handheld);
const titleMenu=createTitleMenu({prefs,courses,audio,begin,intro:startIntro,ending:()=>startEnding(false),
  credits:()=>ending.start({creditsOnly:true,reduced,outfit:outfit()}),quit});
$('openControls').onclick=()=>controls.open(device);
let jump=false,dash=false,stick=0,padHeld=false,waitingForPad=false;
function clearInput(){
  keys.clear();
  touch.clear();
  for(const b of $('touch').children)b.classList.remove('active');
  jump=dash=padHeld=false;
  stick=0;
  pads.suppress();
}
function refreshSkip(){
  if(mode!=='intro' && mode!=='ending')return;
  const skip=$(mode==='intro'?'skipIntro':'skipEnding');
  // A activates the focused button, even when it is Sound or Pause.
  const elsewhere=document.activeElement===$('sound') || document.activeElement===$('pauseEnding');
  skip.querySelector('kbd').textContent=device!=='pad'?'Esc':elsewhere?'B':'A';
}
addEventListener('focusin',refreshSkip);
function refreshControls(){
  const pad=device==='pad';
  document.body.toggleAttribute('data-pad',pad);
  refreshSkip();
  $('ghostKey').textContent=pad?'Y':'G';
  $('ghostKey').hidden=$('weatherKey').hidden=device==='touch';
  $('weatherKey').textContent=pad?'X':'T';
  $('cheatKey').textContent=pad?'View':'C';
  $('patchKey').textContent=pad?'RS':'B';
  $('wardrobeKey').textContent=$('resultKey').textContent=pad?'View':'W';
  if($('patchBook').open)patchBook.help(device);
  const [move,leap,burst]=controls.hints[pad?'pad':'keyboard'];
  document.querySelector('.controls').innerHTML=device==='touch'
    ? 'Tap <b>Jump</b> again in the air for a double jump.'
    : '<b>Move</b> '+move+' &nbsp; <b>Jump twice</b> '+leap+' &nbsp; <b>Dash</b> '+burst;
}
function useDevice(id){
  if(device===id)return;
  if(device==='pad')rumble.stop();
  device=id;
  refreshControls();
}
refreshControls();
function say(msg,seconds=1.1) {
  $('toast').textContent=msg;
  noticeTime=seconds;
}
function showSplit(label,text,pace='',duration=2.2){
  $('splitAt').textContent=label;
  $('splitDelta').textContent=text;
  $('ghostSplit').dataset.pace=pace;
  $('ghostSplit').hidden=false;
  splitUntil=run.elapsed+duration;
}
function compareTime(label,delta){
  const pace=delta<0?'ahead':delta>0?'behind':'';
  showSplit(label,pace?Math.abs(delta).toFixed(2)+' s '+pace:'Even',pace);
}
function ghostReady(){
  $('ghostSplit').hidden=true;
  if(race?.target && !run.cheats.used && !run.raceClock && prefs.ghostMode!=='off')
    showSplit(prefs.ghostMode==='race'?'Ghost':'Splits',clock(race.time),'',0);
}
function setGhostMode(value){
  prefs.ghostMode=Object.hasOwn(ghostModes,value)?value:'race';
  for(const [id,button] of Object.entries(ghostModes))button.setAttribute('aria-pressed',String(id===prefs.ghostMode));
  ghostReady();
}
function cycleGhost(){
  const modes=Object.keys(ghostModes);
  ghostModes[modes[(modes.indexOf(prefs.ghostMode)+1)%modes.length]].click();
}
setGhostMode(prefs.ghostMode);
for(const [id,button] of Object.entries(ghostModes))button.onclick=()=>{
  setGhostMode(id);
  audio.play('click');
  save();
};
function setWeather(value){
  prefs.weather=value==='original'?'original':'dynamic';
  const dynamic=prefs.weather==='dynamic';
  $('weatherDynamic').setAttribute('aria-pressed',String(dynamic));
  $('weatherOriginal').setAttribute('aria-pressed',String(!dynamic));
  if(run)run.weather=dynamic?run.forecast:null;
}
setWeather(prefs.weather);
for(const [key,id] of [['dynamic','weatherDynamic'],['original','weatherOriginal']]){
  $(id).onclick=()=>{
    setWeather(key);
    audio.play('click');
    save();
  };
}
const cycleWeather=()=>$(prefs.weather==='original'?'weatherDynamic':'weatherOriginal').click();
function emit(type,x,y,strength,item) {
  guidance.event(type,x);
  if(device==='pad')rumble.play(type,x,strength,run,prefs.vibration);
  if (type==='jump' && run.player.grounded)
    audio.play('step-'+run.player.floor.mat,x,run.player.y,.64);
  const cakes=run.cheats.active('cakes');
  audio.play(type,x,y,strength,run.spentSpores.size,cakes);
  // The final bell leads straight into the film. Don't cut a randomized
  // finish line in half as the island music fades.
  if(type==='win' && endingDue())audio.hush();
  else audio.comment(type,run);
  patchRun?.event(type,x,y,strength,item);
  if((type==='hit'||type==='splash') && patches.data.streak){
    patches.data.streak=0;
    save();
  }
  const impact=type==='hit'||type==='impact';
  if(impact && cakes)scene.splat(run,x,y,type);
  const handled=scene.motionEvent(type,x,y,strength,run,reduced);
  if (!handled && type!=='warning' && (!reduced || ['kite','ring','splash','win','hit'].includes(type))) {
    const effect=impact?run.hazard:particleEffects.get(stages[stage.id-1])?.[type]??type;
    scene.burst(effect,x,y,run.player.facing);
  }
  if (type==='hit') say(run.hazard[0].toUpperCase()+run.hazard.slice(1)+' hit!');
  if (type==='flag'){
    const index=stage.flags.indexOf(x),count=(index+1)+' / '+stage.flags.length;
    if(!run.cheats.used && race.target && prefs.ghostMode!=='off')compareTime('Flag '+count,race.split(run,index));
    else say('Checkpoint  ·  '+count);
  }
  if(type==='kite'){
    const id=kiteId(stage,item),name=kiteDesigns[id-1].name;
    run.radio?.catchKite(id);
    if(collection.collected.has(id))say(name+'  ·  '+run.kites+' / 3',1.33);
    else {
      collection.collected.add(id);
      newKites++;
      syncPatches();
      save();
      const total=collection.collected.size;
      const reward=discoveryFor(id);
      if(total===kiteCount)say(total+' / '+kiteCount+'  ·  Kite Festival unlocked!',3);
      else if(reward)say(name+'  ·  '+reward.name+' unlocked!',2.5);
      else say('New!  '+name+'  ·  '+total+' / '+kiteCount,2);
    }
  }
  if (type==='return') scene.snap(x,run.player.y);
  if (type==='win') {
    winTime=0;
    bankCoins(wardrobe,run);
    updateWardrobeButton();
    const group=run.difficulty.records;
    const previousBest=bestFor(group?prefs[group]:prefs,stage);
    const best=recordWin(prefs,run);
    patchRun.finish({...best,previousTime:previousBest.time,previousScore:previousBest.score});
    patches.finish(run);
    syncPatches();
    patchBook.results(patches.data.earned,runPatches);
    const previous=unlocked;
    unlocked=unlockedThrough(prefs);
    if(unlocked>previous){
      pendingIsland=stages[unlocked-1];
      // Load the music during the celebration, keeping the winning stage audible.
      audio.prepareMusic(unlocked);
    }
    rememberCourse(nextCourse()??stage);
    save();
    results.prepare(run,{...best,patches:runPatches.length,newKites,festival:collection.collected.size===kiteCount});
  }
  qa?.event?.(type,x,y);
}
function reset(hop=false) {
  race=null;
  patchRun=null;
  runPatches=[];
  patchTime=0;
  $('patchToast').hidden=true;
  $('ghostSplit').hidden=true;
  run=new Run(emit,stage,prefs.difficulty);
  guidance=createGuidance(run,stage===bay && !cleared(prefs,1),prefs.galeTips!==false);
  rumble.stop();
  run.collectedKites=collection.collected;
  run.equippedKite=collection.equipped;
  $('time').textContent=clock(run.elapsed);
  const {label,records}=run.difficulty;
  document.body.dataset.difficulty=prefs.difficulty;
  for(const id of difficultyIds)$(id).setAttribute('aria-pressed',String(id===prefs.difficulty));
  $('hardTag').textContent=label;
  audio.select(stage);
  document.body.dataset.stage=String(stage.id);
  if(stage.act)document.body.dataset.act=String(stage.act);
  else delete document.body.dataset.act;
  document.title='Kitewake · '+(mode==='map'?stage.name:courseName());
  $('actTag').textContent=stage.act?'Act '+stage.act:'';
  $('restart').textContent=stage.act?'Restart act':'Restart stage';
  $('clearTitle').textContent=(stage.act?'Act '+stage.act:'Stage')+' clear!';
  $('stageResult').textContent='STAGE '+stage.id+'  ·  '+stage.name.toUpperCase()+(run.speed>1?'  ·  '+label.toUpperCase():'');
  const best=bestFor(records?prefs[records]:prefs,stage).score;
  map.select(stages[stage.id-1],!stage.act && best?'Best score  '+points.format(best):'',unlocked,hop,finalCleared());
  const next=nextCourse();
  $('next').hidden=!next;
  if(next){
    const icon=icons[next.id-1]??'play';
    const target=next.act===2?'Act 2':'Stage '+next.id;
    $('next').innerHTML=`<svg><use href="#${icon}"/></svg>Play ${target}`;
  }
  newKites=noticeTime=winTime=0;
  scene.snap(0,run.player.y);
}
const settingTabs=[...$('settingTabs').children];
function showTab(tab){
  for(const item of settingTabs){
    item.setAttribute('aria-pressed',String(item===tab));
    $(item.getAttribute('aria-controls')).hidden=item!==tab;
  }
}
for(const tab of settingTabs)tab.onclick=()=>{
  showTab(tab);
  audio.play('click');
};
function pauseTitle(){
  return 'Stage '+stage.id+(stage.act?' · Act '+stage.act:'')+' paused'+(run.speed>1?' · '+run.difficulty.label:'');
}
function state(next) {
  if(next!=='run')rumble.stop();
  closeDebug();
  if(next==='map')syncCollection();
  if(next==='run' || next==='title'){
    testingFestival=false;
    pendingIsland=null;
    map.finishHop();
  }
  if(next==='settings')settingsFrom=mode;
  mode=document.body.dataset.mode=next;
  if(next==='won')results.show(reduced);
  if(next==='paused')save();
  const primary=next==='title'?titleMenu.update(collection.collected.size):null;
  if(next==='settings' || next==='paused'){
    showTab(next==='settings'?$('audioTab'):$('gameplayTab'));
    $('menu').scrollTop=0;
  }
  document.body.toggleAttribute('data-assisted',run.cheats.used);
  cheatMenu.sync(pausedRun() && run.cheats.used);
  if(next==='run')recordWeather();
  if(stopTitle && !onTitle()){
    stopTitle();
    stopTitle=null;
  }
  document.title=onTitle()||mode==='intro'||mode==='quit'?'Kitewake':'Kitewake · '+(inEnding()?$('ending').getAttribute('aria-label'):mode==='map'?stage.name:courseName());
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  clearInput();
  waitingForPad=false;
  $('menuTitle').textContent=next==='settings'?'Settings':pauseTitle();
  $('resume').textContent=next==='settings'?'Done':'Resume';
  if(device==='pad'){
    const initial={intro:'skipIntro',ending:'skipEnding',title:primary?.id,map:'playStage',paused:'resume',settings:'resume',quit:'returnTitle',
      won:$('next').hidden?'again':'next'}[mode];
    if(initial)focusItem($(initial));
  }
  refreshSkip();
  $('sound').title=mode==='run'?'Toggle sound':'Toggle sound (M)';
  audio.update(run,mixMode());
  refreshSound();
}
function setDifficulty(id) {
  if (mode!=='map') return;
  if (device!=='pad' && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  if (id===prefs.difficulty) return;
  prefs.difficulty=id;
  reset();
  save();
  audio.play('click');
}
function cycleDifficulty(){
  const next=(difficultyIds.indexOf(prefs.difficulty)+1)%difficultyIds.length;
  setDifficulty(difficultyIds[next]);
  if(device==='pad' && $('difficulty').contains(document.activeElement))focusItem($(prefs.difficulty));
}
for(const id of difficultyIds){
  const button=$(id),{label,speed}=difficulties[id];
  const bonus=button.querySelector('.speedBonus');
  if(bonus)bonus.textContent='+'+Math.round((speed-1)*100)+'%';
  button.title=label+' · '+(bonus?bonus.textContent+' speed':'Standard speed')+' (H to cycle)';
  button.onclick=()=>setDifficulty(id);
}

function choose(direction) {
  preview(stages[stage.id-1+direction]??stage);
}
function choosePage(page){
  const first=stages[page*pageSize];
  if(!first || first.id>unlocked)return;
  preview(first);
  if(device==='pad')focusItem($('playStage'));
  else if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
}
function preview(island,hop=false) {
  if (mode!=='map' || picker.open || $('cheatMenu').open || $('wardrobe').open || $('radio').open || $('patchBook').open || stage.id===island.id || island.id>unlocked || !$('debugPanel').hidden) return;
  pendingIsland=null;
  if($('choice').contains(document.activeElement) && document.activeElement!==map.choices[island.id-1])
    document.activeElement.blur();
  stage=island;
  reset(hop);
}
const picker=$('acts');
$('openRadio').onclick=()=>{
  closeDebug();
  audio.unlock();
  radio.open(stage,radioLog);
};
function openWardrobe(kites=false){
  closeDebug();
  audio.unlock();
  fittingRoom.open({wardrobe,collection,pinned:patches.data.pinned,reduced,stage,unlocked,prefs,fromResults:mode==='won'},kites);
}
$('extrasWardrobe').onclick=$('openWardrobe').onclick=$('resultWardrobe').onclick=()=>openWardrobe();
$('extrasPatches').onclick=$('openPatches').onclick=$('resultPatches').onclick=()=>{
  closeDebug();
  audio.unlock();
  if(patches.data.seen!==patches.data.earned.length){
    patches.data.seen=patches.data.earned.length;
    save();
  }
  patchBook.open(patches,patches.totals(collection,wardrobe,radioLog),mode==='won'?runPatches:[],device);
};
function focusAct(n){
  const button=$('act'+n);
  if(document.activeElement===button)return;
  button.focus();
  audio.play('click');
}
$('cancelActs').onclick=()=>{
  picker.close();
  audio.play('click');
};
function playIsland(island){
  if(island.id>unlocked || picker.open)return;
  const linked=island.id===requested ? linkedAct : 0;
  linkedAct=0;
  if(!island.act || !cleared(prefs,island.id,1))return begin(island);

  // Leave the map or results untouched until the player picks an act.
  const {label,records}=difficulties[prefs.difficulty];
  $('actContext').textContent='Stage '+island.id+' · '+label;
  $('actTitle').textContent=island.name;
  const preferred=linked===1 || linked===2 ? linked : cleared(prefs,island.id,2) ? 1 : 2;
  for(const course of [island,secondActs.get(island.id)]){
    const button=$('act'+course.act);
    const done=cleared(prefs,course.id,course.act);
    const {time,score}=bestFor(records?prefs[records]:prefs,course);
    const bestTime=time?clock(time):'—',bestScore=score?points.format(score):'—';
    button.querySelector('.bestTime').textContent=bestTime;
    button.querySelector('.bestScore').textContent=bestScore;
    button.toggleAttribute('data-cleared',done);
    button.setAttribute('aria-label','Act '+course.act+(done?', cleared':'')+
      (time?', best time '+bestTime:'')+(score?', high score '+bestScore:''));
    button.autofocus=course.act===preferred;
    button.onclick=()=>{
      picker.close();
      begin(course);
    };
  }
  audio.unlock();
  audio.play('open');
  picker.showModal();
}
function rememberCourse({id,act}){
  prefs.continueAt={id,act};
}
function begin(target=stage){
  if(target.id>unlocked || (target.act===2 && !canPlayActTwo(prefs,target.id)))return;
  const restarted=(mode==='paused'||mode==='run') && !run.player.won && stage===target;
  if(restarted)playtime.sample(run);
  stage=target;
  reset();
  if(!restarted){
    rememberCourse(stage);
    save();
  }
  run.cheats.apply(cheats);
  run.forecast=cleared(prefs,stage.id,stage.act)?pickWeather(stage):null;
  run.weather=prefs.weather==='dynamic'?run.forecast:null;
  run.radio=listenForRadio(stage,radioLog,receiveCall);
  const group=run.difficulty.records;
  const syncedBest=desktop?bestFor(group?prefs[group]:prefs,stage):undefined;
  race=ghosts.start(run,prefs.difficulty,wardrobe.equipped.scarf,syncedBest);
  patchRun=trackPatches(run,{award:earnPatch,race,outfit:wardrobe.equipped,onSpore:recordSpore});
  ghostReady();
  audio.unlock();
  state('run');
  if(restarted){
    patches.restart(stage);
    syncPatches();
    save();
  }
  audio.play('start');
  audio.comment('start',run);
}
function pause(){
  if(mode==='won'||run.player.won) return;
  audio.unlock();
  if(mode==='run' || mode==='map' || mode==='title') {
    state(mode==='run'?'paused':'settings');
    audio.play('open');
  } else {
    state(mode==='paused'?'run':settingsFrom);
    audio.play('click');
  }
}
function soundBlocked(){
  return (mode==='intro'||mode==='ending'||onTitle()) && !audio.config.muted && audio.ctx?.state!=='running';
}
function toggle() {
  if(device!=='pad')$('sound').blur();
  const blocked=soundBlocked();
  audio.unlock();
  audio.config.muted=!blocked && !audio.config.muted;
  audio.volume(); audio.play('click');
  if($('radio').open)radio.controls();
  refreshSound();
  save();
}
function refreshSound() {
  const blocked=soundBlocked();
  const button=$('sound');
  button.toggleAttribute('data-blocked',blocked);
  button.setAttribute('aria-label',blocked?'Enable sound':'Toggle sound');
  button.querySelector('use').setAttribute('href',audio.config.muted||blocked?'#mute':'#volume');
  button.setAttribute('aria-pressed',String(audio.config.muted));
}
// Developer tools are opt-in for testing and captures.
$('debug').hidden=!!desktop || new URLSearchParams(location.search).get('debug')!=='1';
function closeDebug(){
  $('debugPanel').hidden=true;
  $('debugToggle').setAttribute('aria-expanded','false');
}
$('debugToggle').onclick=()=>{
  if(!$('debugPanel').hidden){closeDebug();return;}
  $('debugPanel').hidden=false;
  $('debugToggle').setAttribute('aria-expanded','true');
  $('openCount').textContent=unlocked+' / '+stages.length+' open';
  const festival=$('testKiteFestival');
  festival.disabled=collection.collected.size===kiteCount;
  festival.querySelector('span').textContent=festival.disabled?'Festival unlocked':
    testingFestival?'End Festival Test':'Test Kite Festival';
  $('debugAct2').hidden=!(stage.act && prefs.unlockAll===true);
  $('debugAct2').textContent='Play Stage '+stage.id+' · Act 2';
  if(device==='pad')focusItem($('unlockAll'));
};
$('debugAct2').onclick=()=>begin(secondActs.get(stage.id));
function applyProgress(){
  closeDebug();
  pendingIsland=null;
  unlocked=unlockedThrough(prefs);
  if(stage.id>unlocked)stage=bay;
  reset();
  audio.play('click');
}
$('unlockAll').onclick=()=>{
  prefs.unlockAll=true;
  save();
  applyProgress();
};
$('testKiteFestival').onclick=()=>{
  closeDebug();
  testingFestival=!testingFestival;
  syncCollection();
  audio.play('click');
};
$('resetProgress').onclick=$('resetAll').onclick=()=>{
  pads.suppress();
  $('resetPrompt').showModal();
};
$('cancelReset').onclick=()=>$('resetPrompt').close();
$('confirmReset').onclick=()=>{
  $('resetPrompt').close();
  $('extras').close();
  // Commit first. A failed or stale reset must leave both the live game
  // and this player's separate ghost recordings intact.
  const clean={...prefs,reduced,audio:audio.config};
  clearProgress(clean);
  clean.patches=loadPatches(clean,courses).data;
  const saved=profiles.save(clean,{reset:true});
  showSaveStatus();
  if(!saved)return;
  testingFestival=false;
  clearProgress(prefs);
  cheats.allOff();
  cheats.shadow=true;
  cheatMenu.sync();
  ghosts.clear();
  collection=loadCollection(prefs);
  radioLog=loadRadio(prefs,collection.collected);
  wardrobe=loadWardrobe(prefs,collection.collected);
  patches=loadPatches(prefs,courses);
  patchBook.counter(patches.data);
  applyOutfit();
  syncCollection();
  applyProgress();
  state(mode);
};
for(const event of ['pointerdown','focusin'])addEventListener(event,e=>{
  if(!$('debugPanel').hidden && !$('resetPrompt').open && !$('debug').contains(e.target))closeDebug();
});
function quit(){
  const saved=save();
  state('quit');
  audio.ctx?.suspend();
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  $('quitMessage').textContent=saved?'Progress saved. You can close this tab.':
    'Storage unavailable. Closing this tab will lose your changes.';
  if(saved && desktop)desktop.quit();
  else if(saved && window.opener)window.close();
}
$('returnTitle').onclick=()=>{state('title');audio.unlock();};
$('startGame').onclick=()=>{
  audio.unlock();
  state('map');
  audio.play('open');
};
$('backToTitle').onclick=()=>{
  audio.unlock();
  state('title');
  audio.play('click');
};
$('titleSettings').onclick=pause;
$('pauseSettings').onclick=()=>{state('settings');audio.play('open');};
function startIntro(){
  intro=createIntro(wardrobe.equipped);
  introTime=0;
  lastIntroFrame=undefined;
  $('introLogo').style.opacity=0;
  $('introFade').style.opacity=0;
  state('intro');
  if(!audio.config.muted)audio.unlock();
}
function finishIntro(){
  if(!intro)return;
  stopMusic?.();
  stopMusic=null;
  intro.dispose();
  intro=null;
  state('title');
  $('introFade').style.opacity=0;
  if(!audio.config.muted)audio.unlock();
}
reset();
// Remember the first launch even if the player skips, reloads mid-movie
// or uses reduced motion. Replay is always an explicit choice.
const firstLaunch=prefs.introSeen!==true;
if(firstLaunch){
  prefs.introSeen=true;
  save();
}
if(firstLaunch && !reduced)startIntro();
else {
  state('title');
  if(!audio.config.muted)audio.unlock();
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
desktop?.onClosing?.(save);
$('captions').checked=audio.config.captions;
$('captions').onchange=()=>{audio.config.captions=$('captions').checked;save();};
const commentaryButtons=$('commentary').querySelectorAll('button');
function showFrequency(){
  for(const button of commentaryButtons)
    button.setAttribute('aria-pressed',String(audio.config.commentary===button.value));
}
showFrequency();
for(const button of commentaryButtons)button.onclick=()=>{
  audio.setCommentary(button.value);
  showFrequency();
  audio.play('click');
  save();
};
$('motion').checked=reduced;
$('motion').onchange=()=>{reduced=$('motion').checked;save();};
$('galeTips').checked=prefs.galeTips!==false;
$('galeTips').onchange=()=>{
  prefs.galeTips=$('galeTips').checked;
  guidance.enable(prefs.galeTips);
  save();
};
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
for(const [page,button] of map.pages.entries()){
  button.onclick=()=>choosePage(page);
}
for(const [i,button] of map.choices.entries()) {
  const target=stages[i];
  button.onclick=()=>playIsland(target);
  button.onfocus=()=>preview(target);
  button.onpointermove=e=>{if(e.pointerType==='mouse')preview(target);};
}
for(const [id,offset] of [['previousStage',-1],['followingStage',1]]){
  $(id).onclick=e=>{
    if(e.detail)e.currentTarget.blur();
    preview(stages[(stage.id-1+offset+unlocked)%unlocked]);
  };
}
$('playStage').onclick=$('next').onclick=confirmStage;
$('again').onclick=$('restart').onclick=()=>begin();
$('select').onclick=$('home').onclick=()=>{
  stage=stages[stage.id-1];
  reset();
  state('map');
  audio.play('click');
};
function confirmStage() {
  const target=mode==='won'?nextCourse():stage;
  if(!target || target.act===2)begin(target);
  else playIsland(target);
}
function confirmAct(){
  const focused=document.activeElement;
  if(picker.contains(focused) && focused instanceof HTMLButtonElement)focused.click();
  else picker.querySelector('[autofocus]').click();
}
let ignoreRepeats=false;
addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.code==='F11')return;
  if(lifecycle.suspended || (e.repeat && ignoreRepeats)){
    e.preventDefault();
    return;
  }
  ignoreRepeats=false;
  const k=e.code;
  useDevice('keyboard');
  if(mode==='quit'){
    if(k==='Enter' || k==='Space'){
      e.preventDefault();
      if(!e.repeat)$('returnTitle').click();
    }
    return;
  }
  if($('resetPrompt').open){
    if(k==='ArrowLeft' || k==='ArrowRight'){
      e.preventDefault();
      focusItem($(k==='ArrowLeft'?'cancelReset':'confirmReset'));
    }
    return;
  }
  if($('controls').open)return controls.keydown(e);
  if(mode==='run'){
    const action=actionFor(controls.profiles.keyboard,k);
    if(!action || (e.target instanceof HTMLButtonElement && (k==='Enter'||k==='Space')))return;
    e.preventDefault();
    if(e.repeat)return;
    if(action==='mute')return toggle();
    if(run.player.won)return;
    if(action==='pause')return pause();
    if(action==='restart')return begin();
    keys.add(k);
    if(action==='jump')jump=true;
    if(action==='dash')dash=true;
    return;
  }
  if(k==='KeyM'){if(!e.repeat)toggle();return;}
  if($('cheatMenu').open){
    cheatMenu.keydown(e);
    return;
  }
  if(inEnding()){
    if(k==='KeyC' && mode==='summary' && !e.repeat)openCheats();
    else ending.keydown(e);
    return;
  }
  if($('patchBook').open){
    patchBook.keydown(e);
    return;
  }
  if($('radio').open){
    radio.keydown(e);
    return;
  }
  if($('wardrobe').open){
    fittingRoom.keydown(e);
    return;
  }
  if(picker.open){
    if(k==='ArrowUp'||k==='ArrowDown'){
      e.preventDefault();
      focusAct(k==='ArrowUp'?1:2);
    } else if(k==='Enter'||k==='Space'||k==='Escape'){
      e.preventDefault();
      if(!e.repeat){
        if(k==='Escape')$('cancelActs').click();
        else confirmAct();
      }
    }
    return;
  }
  if(mode==='intro'){
    if(k==='Escape'||((k==='Space'||k==='Enter') && e.target!==$('sound'))){
      e.preventDefault();
      if(!e.repeat)finishIntro();
    }
    return;
  }
  if(!$('debugPanel').hidden){
    if(k==='Escape'){
      e.preventDefault();
      closeDebug();
      $('debugToggle').focus();
    }
    return;
  }
  if(k==='KeyC' && ['title','settings','paused','map'].includes(mode)){
    if(!e.repeat)openCheats();
    return;
  }
  if($('extras').open)return titleMenu.keydown(e);
  if(k==='Escape'||k==='KeyP') {if(!e.repeat)pause();return;}
  if(mode==='title')return titleMenu.keydown(e);
  if(mode==='settings'||mode==='paused'){
    if(k==='KeyG'||k==='KeyT'){
      if(!e.repeat)cyclePlayOption(k==='KeyG');
    }else if(mode==='settings' && (k==='PageUp'||k==='PageDown')){
      e.preventDefault();
      if(!e.repeat)switchTab(k==='PageUp'?-1:1);
    }else if(k.startsWith('Arrow') && !(e.target instanceof HTMLInputElement && e.target.type==='range')){
      e.preventDefault();
      navigate(optionRows,$('resume'),{
        x:Number(k==='ArrowRight')-Number(k==='ArrowLeft'),
        y:Number(k==='ArrowDown')-Number(k==='ArrowUp'),
      });
    }
    return;
  }
  if(k==='KeyH' && mode==='map') {
    if(!e.repeat)cycleDifficulty();
    return;
  }
  if(k==='KeyR' && mode==='map'){
    if(!e.repeat)$('openRadio').click();
    return;
  }
  if(k==='KeyB' && (mode==='map'||mode==='won')){
    if(!e.repeat)$('openPatches').click();
    return;
  }
  if((k==='KeyW'||k==='KeyK') && (mode==='map'||mode==='won')){
    if(!e.repeat)openWardrobe(k==='KeyK');
    return;
  }
  if(mode==='map' && (k==='PageUp'||k==='PageDown')){
    e.preventDefault();
    if(!e.repeat)choosePage(pageOf(stage.id)+(k==='PageDown'?1:-1));
    return;
  }
  if((mode==='map'||mode==='won') && /^Digit[0-9]$/.test(k)){
    const digit=Number(k.at(-1));
    const id=e.shiftKey && digit>=1 && stages[9+digit]?10+digit:digit||10;
    const target=stages[id-1];
    if(!e.repeat && target)playIsland(target);
    return;
  }
  if (mode==='map' && (k==='KeyA'||k==='KeyD'||k==='ArrowLeft'||k==='ArrowRight')){
    e.preventDefault();
    if(!e.repeat) {
      choose(k==='KeyA'||k==='ArrowLeft'?-1:1);
      if(e.target instanceof HTMLButtonElement) map.choices[stage.id-1].focus();
    }
    return;
  }
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return;
  if(k==='Space'||k.startsWith('Arrow')) e.preventDefault();
  if(e.repeat) return;
  if(mode==='map'||mode==='won') {
    if(k==='Space'||k==='Enter'){
      // Enter must not also activate the button that receives dialog focus.
      e.preventDefault();
      confirmStage();
    }
    return;
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
const lifecycle=createLifecycle(()=>{
  ignoreRepeats=true;
  controls.interrupt();
  if(mode==='run' && !run.player.won)state('paused');
  else clearInput();
  pads.rearm();
  rumble.stop();
  lastIntroFrame=undefined;
  stopMusic?.();
  stopMusic=null;
  if(inEnding())ending.silence();
  audio.ctx?.suspend().catch(()=>{});
},()=>{
  if(mode!=='quit')audio.ctx?.resume().catch(refreshSound);
});
for(const b of $('touch').children){
  const key=b.dataset.control;
  b.onpointerdown=e=>{
    if(lifecycle.suspended)return;
    useDevice('touch');
    b.setPointerCapture(e.pointerId);
    touch.add(key);
    b.classList.add('active');
    if(key==='jump') jump=true;
    if(key==='dash') dash=true;
  };
  b.onlostpointercapture=()=>{touch.delete(key);b.classList.remove('active');};
}
addEventListener('pointerdown',e=>{
  if(lifecycle.suspended)return;
  useDevice(e.pointerType==='touch'?'touch':'keyboard');
  if(soundBlocked() && !$('sound').contains(e.target))audio.unlock();
});
function playWithPad(pad){
  const profile=controls.profiles.pad;
  const strength=row=>Math.max(...row.map(pad.amount));
  const hit=action=>profile[action].some(pad.hit);
  stick=strength(profile.right)-strength(profile.left);
  padHeld=profile.jump.some(pad.down);
  if(stick)useDevice('pad');
  if(hit('mute'))toggle();
  if(run.player.won)return;
  if(hit('pause'))return pause();
  if(hit('restart'))return begin();
  if(hit('jump'))jump=true;
  if(hit('dash'))dash=true;
}

function scrollPanel(dy){
  const scroll=$('patchBook').open?$('patchDetail'):$('cheatMenu').open?$('cheatList'):
    $('radio').open?$('radio'):$('wardrobe').open?($('kiteCollection').hidden?$('wardrobe'):$('kiteGallery')):
    picker.open?picker:$('extras').open?$('extras'):!$('debugPanel').hidden?$('debugPanel'):
    mode==='summary'?($('recordPages').hidden?$('logBook'):$('recordScroll')):
    mode==='won'?$('victory'):mode==='paused'||mode==='settings'?$('menu'):null;
  if(scroll)scroll.scrollTop+=dy*scroll.clientHeight;
}
const optionRows=[
  settingTabs,...[...$('mix').querySelectorAll('input')].map(slide=>[slide]),commentaryButtons,
  [$('captions')],[$('motion')],[$('galeTips')],...graphics.rows,
  Object.values(ghostModes),[$('weatherDynamic'),$('weatherOriginal')],
  [$('openControls'),$('pauseSettings'),$('menuCheats')],[$('resume')],[$('restart'),$('select')],
];
function switchTab(step){
  const index=settingTabs.findIndex(tab=>tab.getAttribute('aria-pressed')==='true');
  const tab=settingTabs[(index+step+settingTabs.length)%settingTabs.length];
  tab.click();
  focusItem(tab);
}
function cyclePlayOption(ghost){
  const group=$(ghost?'ghostModes':'weatherModes');
  const reveal=$('playOptions').hidden;
  if(reveal)showTab($('gameplayTab'));
  if(ghost)cycleGhost();
  else cycleWeather();
  if(reveal || group.contains(document.activeElement))focusItem(group.querySelector('[aria-pressed=true]'));
}
function navigateMap(input){
  const {x,back,menu,shoulder}=input;
  if(back)return $('backToTitle').click();
  if(menu)return pause();
  if(shoulder)return choosePage(pageOf(stage.id)+shoulder);
  const play=$('playStage');
  const top=[...difficultyIds.map($),$('openRadio'),$('backToTitle'),$('sound'),$('settings')];
  const bottom=[$('openWardrobe'),$('debugToggle'),$('openPatches'),$('mapCheats')];
  if(x && ![top,map.pages,bottom].some(row=>row.includes(document.activeElement))){
    choose(x);
    focusItem(play);
    return;
  }
  navigate([top,map.pages,[play],bottom],play,input);
}
function gamepad(now,dt){
  const pad=pads.poll(connectedPads(),now,prefs.deadZone);
  rumble.connect(pad.controller);
  if(document.hidden || (!qa && !document.hasFocus())){
    pads.suppress();
    return;
  }
  if(pad.disconnected && (device==='pad' || stick || padHeld)){
    if(mode==='run' && !run.player.won){
      state('paused');
      if(!pad.connected){
        waitingForPad=true;
        $('menuTitle').textContent='Controller disconnected';
      }
    }
    if(!handheld)useDevice('keyboard');
  }
  if(waitingForPad && pad.connected){
    waitingForPad=false;
    $('menuTitle').textContent=pauseTitle();
  }
  if(!pad.connected){stick=0;padHeld=false;}
  if(pad.capture || pad.x || pad.y)useDevice('pad');
  const editing=$('controls').open;
  controls.gamepad(pad,now);
  if(editing || !pad.connected || pad.disconnected)return;
  if(mode==='run')return playWithPad(pad);
  if(Math.abs(pad.scroll)>.3)scrollPanel(pad.scroll*dt*1.8);
  const {button,x,y}=pad;
  if(!pad.capture && !x && !y)return;
  if(mode==='quit'){
    if(button(0) || button(9))$('returnTitle').click();
    return;
  }
  if(button(6))return toggle();
  const confirm=button(0),back=button(1),xPressed=button(2),menu=button(9);
  const dress=button(8),tune=button(10),book=button(11);
  const shoulder=Number(button(5))-Number(button(4));
  const input={x,y,confirm,back,menu,shoulder};
  if($('resetPrompt').open){
    if(back || menu)$('cancelReset').click();
    else navigate([[$('cancelReset'),$('confirmReset')]],$('cancelReset'),input);
    return;
  }
  if($('cheatMenu').open){
    if(back || dress || menu)cheatMenu.close();
    else if(confirm)cheatMenu.confirm();
    else if(x || y)cheatMenu.move(x,y);
    return;
  }
  const panel=$('radio').open?radio:$('wardrobe').open?fittingRoom:$('patchBook').open?patchBook:null;
  if(!panel && dress && ['title','settings','paused','summary'].includes(mode))return openCheats();
  if(inEnding())return ending.gamepad({...input,xPressed});
  if(mode==='intro'){
    if(menu || back)finishIntro();
    else navigate([[$('sound'),$('skipIntro')]],$('skipIntro'),{confirm,x:x||y});
    return;
  }
  if(mode==='title' && !panel)return titleMenu.move(input);
  if(!$('debugPanel').hidden){
    if(back || menu){
      closeDebug();
      focusItem($('debugToggle'));
    }else{
      const rows=[...$('debugActions').querySelectorAll('button')].map(button=>[button]);
      navigate(rows,rows[0][0],input);
      if($('debugPanel').hidden && mode==='map')focusItem($('playStage'));
    }
    return;
  }
  if(picker.open){
    if(back || menu)$('cancelActs').click();
    else navigate([[$('act1')],[$('act2')],[$('cancelActs')]],picker.querySelector('[autofocus]'),input);
    return;
  }
  if(panel){
    if(back || menu || (panel===radio?tune:panel===patchBook?book:dress))panel.close();
    else if(xPressed && panel===fittingRoom)fittingRoom.gamepadX();
    else if(panel.switchCategory && shoulder)panel.switchCategory(shoulder);
    else if(confirm)panel.confirm();
    else if(x || y)panel.move(x,y);
    return;
  }
  if(mode==='settings' || mode==='paused'){
    if(back && mode==='paused')$('select').click();
    else if(back || menu)pause();
    else if(button(3) || xPressed)cyclePlayOption(button(3));
    else if(mode==='settings' && shoulder && document.activeElement.type!=='range')switchTab(shoulder);
    else navigate(optionRows,$('resume'),input);
    return;
  }
  if(book)return $('openPatches').click();
  if(dress || xPressed)return openWardrobe(xPressed);
  if(mode==='map'){
    if(tune)return $('openRadio').click();
    if(button(3))return cycleDifficulty();
    navigateMap(input);
  }else if(mode==='won'){
    if(back)return $('home').click();
    const rows=['resultPatches','resultWardrobe','next','again','home'].map(id=>[$(id)]);
    navigate(rows,$('next').hidden?$('again'):$('next'),input);
  }
}
function read() {
  const pressed=action=>touch.has(action) || controls.profiles.keyboard[action].some(code=>keys.has(code));
  const axis=(Number(pressed('right'))-Number(pressed('left')))||stick;
  const input={axis,held:pressed('jump')||padHeld,jump,dash};
  jump=dash=false;
  return input;
}

let lastHint='';
function updateText(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}
const readInput=run=>qa?.input?.(run)??read();
function frame(now) {
  const dt=lifecycle.tick(now);
  if(dt===null){
    requestAnimationFrame(frame);
    return;
  }
  gamepad(now,dt);
  if(mode==='quit'){
    // Keep controller wake-up available without rendering the 3D scene.
    setTimeout(()=>requestAnimationFrame(frame),100);
    return;
  }
  if(patchTime>0 && (patchTime-=dt)<=0)$('patchToast').hidden=true;
  if(mode==='intro')playIntro(now,dt);
  if(mode==='run') {
    run.advance(dt,readInput);
    if(playtime.due(run))save();
    updateText('count',String(run.rings).padStart(2,'0'));
    updateText('kites',String(run.kites));
    if(run.cheats.used)cheatMenu.hud(run.cheats);
    else{
      updateText('scoreValue',points.format(run.score));
      updateText('time',clock(run.elapsed));
    }
    if(!$('ghostSplit').hidden && run.elapsed>splitUntil)$('ghostSplit').hidden=true;
    if(!run.cheats.used && run.player.won && !winTime && prefs.ghostMode!=='off'){
      if(race.saved==='session')showSplit('Ghost','This session only');
      else if(race.target)compareTime('Finish',race.split(run));
      else if(race.saved)showSplit('Ghost saved',clock(run.elapsed));
    }
    noticeTime-=dt;
    $('toast').classList.toggle('show',noticeTime>0);
    const x=run.player.x;
    const h=device==='touch'?['◀ ▶','Jump','Dash']:controls.hints[device];
    const basics=device==='touch'?'Hold <b>▶</b> to run. Tap <b>Jump</b> at the edge.':
      '<b>'+h[0]+'</b> Move &nbsp; <b>'+h[1]+'</b> Jump &nbsp; <b>'+h[2]+'</b> Dash';
    const [approach,target]=stage.strikes[0];
    const firstStrike=(x>approach-3 && x<approach) || run.projectile?.x===target;
    const courseHint=!(firstStrike && run.cheats.active('cakes')) && stage.hints?.find(([a,b])=>x>a && x<b);
    const standard=courseHint?courseHint[2]:
      firstStrike?'Dodge the '+run.hazard+'! Stay off the <b>red target</b>':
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
    const advice=guidance.advice();
    const hint=advice || (run.wait>0 || run.player.won?'':guidance.lesson(h)??standard);
    if(hint!==lastHint){
      $('hint').innerHTML=lastHint=hint;
      $('hint').classList.toggle('show',!!hint);
      $('hint').toggleAttribute('data-tip',!!advice);
    }
    // Let the island's closing accent land before the film score enters.
    if(run.player.won && (winTime+=dt)>(endingDue()?3.1:1.48)){
      if(endingDue())startEnding(true);
      else state('won');
    }
  }
  if(mode==='won')results.draw();
  if(mode==='map' && !picker.open && !$('cheatMenu').open && !$('wardrobe').open && !$('radio').open && !$('patchBook').open){
    const revealed=map.update(dt,reduced,pendingIsland);
    if(revealed && pendingIsland)preview(pendingIsland,!reduced);
  }
  audio.update(run,mixMode());
  graphics.sample(mode==='run' && !run.player.won?dt:0);
  const refresh=graphics.changed();
  if(onTitle()){
    if(!stopTitle && !audio.config.muted && audio.ctx?.state==='running'){
      stopTitle=playTitleMusic(audio);
      refreshSound();
    }
    titleScene??=createTitle(outfit());
    titleScene.draw(scene.renderer,reduced?0:dt,cheats);
  } else if(inEnding())ending.draw(now,dt);
  else if(mode==='map' || (refresh && mode==='settings' && settingsFrom==='map'))
    map.draw(scene.renderer,mode==='map'?dt:0,reduced,device);
  else if(mode==='run'||mode==='won'||(refresh && pausedRun()))
    scene.draw(mode==='run'?dt*run.speed:mode==='won'?dt:0,run,reduced,!run.cheats.used && prefs.ghostMode==='race'?race.pose(run):null);
  if($('wardrobe').open)fittingRoom.draw(dt,device);
  qa?.frame?.(run,mode,audio,scene);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
