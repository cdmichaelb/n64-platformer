import {butterflyId,courseKites,islandKites,kiteCount,ownsKite} from './collection.js';
import {kiteCanvas,kiteDesign} from './kite-art.js';
import {cleared} from './progress.js';

const $=id=>document.getElementById(id);
const lock='<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M6 12V8a6 6 0 0 1 12 0v4" stroke="currentColor" stroke-width="3.5" fill="none"/><rect x="2" y="10" width="20" height="15" rx="4" fill="currentColor"/></svg>';

export function createGallery(courses,onEquip,sound){
  const gallery=$('kiteGallery');
  // Walk the visible rows even where new designs interrupt the old save IDs.
  const order=courses.flatMap(course=>courseKites(course).map(k=>k.id));
  const cards=[];
  let active,collection,visit;

  function select(id){
    if(active!==butterflyId)cards[active-1]?.setAttribute('tabindex','-1');
    active=id;
    cards[id-1].tabIndex=0;
  }
  function focus(id){
    const card=cards[id-1];
    if(!card)return;
    card.focus({preventScroll:true});
    if(id!==butterflyId)card.parentElement.scrollIntoView({block:'nearest'});
  }
  function move(x,y){
    // Wide screens fit two courses on each row, phones fit one.
    const columns=cards[0].offsetTop===cards[3].offsetTop?6:3;
    const index=order.indexOf(active)+x+columns*y;
    const next=active===butterflyId?(x+y>0?order[0]:null):
      index<0 && cards[butterflyId-1]?butterflyId:order[index];
    if(next){
      focus(next);
      sound('click');
    }
  }
  function markEquipped(id){
    if(!id)return;
    const card=cards[id-1],flying=id===collection.equipped;
    card.setAttribute('aria-pressed',String(flying));
    card.querySelector('small').textContent=flying?'Equipped':'Equip';
  }
  function updateEquipped(){
    const id=collection.equipped;
    markEquipped(id);
    $('putAway').hidden=!id;
    $('equippedLabel').textContent=id?'Flying with Pip · '+kiteDesign(id).name:
      collection.collected.size?'Equip a kite to fly with Pip.':'Catch a kite on a run to equip it here.';
  }
  function equip(id){
    const previous=collection.equipped;
    if(!ownsKite(collection.collected,id))return;
    onEquip(id===previous?null:id);
    markEquipped(previous);
    updateEquipped();
    sound('click');
  }
  $('putAway').onclick=()=>{
    const id=collection.equipped;
    equip(id);
    focus(id);
  };
  function festivalReward(){
    const card=document.createElement('button');
    card.dataset.kite=butterflyId;
    card.innerHTML=kiteDesign(butterflyId).name+'<small>Equip</small>';
    card.prepend(kiteCanvas(butterflyId));
    card.setAttribute('aria-pressed','false');
    card.onfocus=()=>select(butterflyId);
    card.onclick=()=>equip(butterflyId);
    cards[butterflyId-1]=card;
    $('collectionTip').replaceChildren(card);
  }
  function addCourse(stage,unlocked,prefs){
    const section=document.createElement('section');
    const kites=courseKites(stage);
    const title=stage.id<=unlocked?stage.name:'Island '+stage.id;
    const showClues=stage.id<=unlocked && cleared(prefs,stage.id,stage.act);
    const count=kites.filter(k=>collection.collected.has(k.id)).length;
    section.innerHTML='<h3><b>'+stage.id+'</b>'+title+(stage.act?' · Act '+stage.act:'')+
      '<span>'+count+' / 3</span></h3>';
    for(const {id,flag} of kites){
      const card=document.createElement('button');
      const owned=collection.collected.has(id);
      const number=String(id).padStart(2,'0');
      const hint=flag?'After flag '+flag:'Before flag 1';
      card.tabIndex=-1;
      card.dataset.kite=id;
      card.innerHTML='<span class="kitePicture"><b>#'+number+'</b></span>'+
        '<span class="kiteName">'+kiteDesign(id).name+'</span>'+
        '<small>'+(owned?'Equip':lock+(showClues?hint:'Locked'))+'</small>';
      card.firstChild.append(kiteCanvas(id));
      card.setAttribute('aria-disabled',String(!owned));
      if(owned)card.setAttribute('aria-pressed','false');
      card.onfocus=()=>select(id);
      card.onclick=()=>equip(id);
      cards[id-1]=card;
      section.append(card);
    }
    gallery.append(section);
  }
  function show(session){
    // Keep the cursor when comparing kites and gear during the same visit.
    if(visit===session)return focus(active);
    visit=session;
    const {stage,unlocked,prefs,fromResults}=session;
    collection=session.collection;
    const total=collection.collected.size;
    $('collectionTotal').textContent=total+' / '+kiteCount;
    $('collectionProgress').querySelector('div span').style.width=100*total/kiteCount+'%';
    gallery.replaceChildren();
    cards.length=0;
    if(total===kiteCount)festivalReward();
    else $('collectionTip').textContent='Catch all '+kiteCount+' to start the Kite Festival.';
    for(const course of courses)addCourse(course,unlocked,prefs);
    updateEquipped();
    const here=fromResults?courseKites(stage).map(k=>k.id):islandKites(stage.id);
    gallery.scrollTop=0;
    focus(collection.equipped===butterflyId || here.includes(collection.equipped)?
      collection.equipped:here.find(id=>collection.collected.has(id))??here[0]);
  }
  return {show,move,focusIndex:index=>focus(order.at(index)),confirm:()=>equip(active)};
}
