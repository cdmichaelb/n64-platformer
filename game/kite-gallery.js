import {courseKites,islandKites,kiteCount} from './collection.js';
import {kiteCanvas,kiteDesigns} from './kite-art.js';
import {cleared} from './progress.js';

const $=id=>document.getElementById(id);
const lock='<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M6 12V8a6 6 0 0 1 12 0v4" stroke="currentColor" stroke-width="3.5" fill="none"/><rect x="2" y="10" width="20" height="15" rx="4" fill="currentColor"/></svg>';

export function createGallery(courses,onEquip,sound){
  const dialog=$('collection'),gallery=$('kiteGallery');
  const cards=[];
  let active,collection;

  function select(id){
    cards[active-1]?.setAttribute('tabindex','-1');
    active=id;
    cards[id-1].tabIndex=0;
  }
  function focus(id){
    const card=cards[id-1];
    if(!card)return;
    card.focus({preventScroll:true});
    card.parentElement.scrollIntoView({block:'nearest'});
  }
  function move(x,y){
    // Wide screens fit two courses on each row, phones fit one.
    const columns=cards[0].offsetTop===cards[3].offsetTop?6:3;
    const next=active+x+columns*y;
    if(cards[next-1]){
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
    $('equippedLabel').textContent=id?'Flying with Pip · '+kiteDesigns[id-1].name:
      collection.collected.size?'Equip a kite to fly with Pip.':'Catch a kite on a run to equip it here.';
  }
  function equip(id){
    const previous=collection.equipped;
    if(!collection.collected.has(id))return;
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
        '<span class="kiteName">'+kiteDesigns[id-1].name+'</span>'+
        '<small>'+(owned?'Equip':lock+(showClues?hint:'Locked'))+'</small>';
      card.firstChild.append(kiteCanvas(id));
      card.setAttribute('aria-disabled',String(!owned));
      if(owned)card.setAttribute('aria-pressed','false');
      card.onfocus=()=>select(id);
      card.onclick=()=>equip(id);
      cards.push(card);
      section.append(card);
    }
    gallery.append(section);
  }
  function open(stage,data,unlocked,prefs){
    collection=data;
    const total=collection.collected.size;
    $('collectionTotal').textContent=total+' / '+kiteCount;
    $('collectionProgress').querySelector('span').style.width=100*total/kiteCount+'%';
    $('collectionTip').textContent=total===kiteCount?'The Kite Festival is in full swing!':
      'Catch all 60 to start the Kite Festival.';
    gallery.replaceChildren();
    cards.length=0;
    for(const course of courses)addCourse(course,unlocked,prefs);
    updateEquipped();
    const here=islandKites(stage.id);
    select(here.includes(data.equipped)?data.equipped:here.find(id=>data.collected.has(id))??here[0]);
    dialog.showModal();
    gallery.scrollTop=0;
    focus(active);
    sound('open');
  }
  function close(){
    dialog.close();
    sound('click');
  }
  $('closeCollection').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  function keydown(e){
    const k=e.code;
    if(k==='Tab')return;
    e.preventDefault();
    if(k==='ArrowUp'||k==='ArrowDown')move(0,k==='ArrowUp'?-1:1);
    else if(k==='ArrowLeft'||k==='ArrowRight')move(k==='ArrowLeft'?-1:1,0);
    else if(k==='Home'||k==='End')focus(k==='Home'?1:kiteCount);
    else if(!e.repeat){
      if(k==='KeyK'||k==='Escape')close();
      else if(k==='Enter'||k==='Space')document.activeElement.click();
    }
  }
  return {open,close,move,keydown,confirm:()=>equip(active)};
}
