import {wardrobeSlots,priceFor,wearPiece} from './wardrobe.js';
import {pieceIcon} from './wardrobe-art.js';
import {createPreview} from './wardrobe-preview.js';
import {createGallery} from './kite-gallery.js';
import {kiteDesigns} from './kite-art.js';

const $=id=>document.getElementById(id);
const coin='<svg aria-hidden="true"><use href="#ring"/></svg>';
const check='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m4 13 5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const lock='<svg aria-hidden="true" viewBox="0 0 24 26"><path d="M6 12V8a6 6 0 1 1 12 0v4" stroke="currentColor" stroke-width="3.5" fill="none"/><rect x="2" y="10" width="20" height="15" rx="4" fill="currentColor"/></svg>';

export function createWardrobe({courses,onChange,onEquip,sound}){
  const dialog=$('wardrobe'),tabs=$('wardrobeSlots'),rack=$('wardrobeItems'),action=$('wearPiece');
  const gallery=createGallery(courses,onEquip,sound);
  // The gallery shares the menu while keeping its own save keys and equipment rules.
  const categories=[...wardrobeSlots,{slot:'kite',label:'Kites'}];
  const kiteTab=wardrobeSlots.length;
  const poses=[...$('poses').children];
  const footer=[...poses,action],back=$('closeWardrobe'),putAway=$('putAway');
  let category,lastClothing=0,index,session,preview;
  const current=()=>categories[category];
  const wearing=()=>session.wardrobe.equipped[current().slot]??'original';

  function refresh(){
    const {wardrobe,collection:{collected}}=session;
    const {pieces}=current(),piece=pieces[index];
    for(const [i,item] of pieces.entries()){
      const button=rack.children[i],price=priceFor(wardrobe,collected,item);
      const status=button.querySelector('small');
      button.tabIndex=i===index?0:-1;
      button.setAttribute('aria-pressed',String(i===index));
      status.innerHTML=item.id===wearing()?check+'Equipped':price===null?lock+(item.patches?item.patches+' patches':'Locked'):
        price?coin+price:item.id==='original'?'Free':'Owned';
    }
    const price=priceFor(wardrobe,collected,piece);
    const active=wearing()===piece.id,locked=price===null,short=price>wardrobe.coins;
    action.setAttribute('aria-disabled',String(active || locked || short));
    action.innerHTML=active?check+'Equipped':locked?lock+'Locked':
      price?'Buy &amp; equip '+coin+price:'Equip';
    const balance=Math.abs(wardrobe.coins-price);
    const unit=balance===1?'coin':'coins';
    const hint=active?'Ring the bell to bank your coins.':
      locked && piece.patches?'Collect '+piece.patches+' patches to unlock. You have '+wardrobe.patchCount+'.':
      locked?'Catch the '+kiteDesigns[piece.kite-1].name+' kite at '+piece.island+'.':
      short?'Bank '+balance+' more '+unit+' at the bell.':
      price?'You’ll have '+balance.toLocaleString('en-US')+' '+unit+' left.':
      piece.id==='legend'?'Includes a crown. Change it under Hats.':
      piece.patches?'Earned with '+piece.patches+' patches.':
      piece.kite?'Unlocked by the '+kiteDesigns[piece.kite-1].name+' kite.':'Free to equip.';
    $('wardrobeTip').textContent=hint;
  }
  function tryOn(i){
    index=i;
    const {slot,pieces}=current();
    const id=pieces[i].id;
    const equipped={...session.wardrobe.equipped,[slot]:id==='original'?undefined:id,pinned:session.pinned};
    if(id==='legend' && wearing()!==id)equipped.hat='crown';
    preview.show(equipped,slot,session.reduced);
    refresh();
  }
  function select(n){
    category=n;
    const {slot,pieces}=current();
    for(const button of tabs.children)button.setAttribute('aria-pressed',String(slot===button.dataset.slot));
    $('fittingRoom').hidden=$('poseHelp').hidden=n===kiteTab;
    $('kiteCollection').hidden=n!==kiteTab;
    $('itemKey').textContent=n===kiteTab?'← ↑ ↓ →':'↑ ↓';
    if(n===kiteTab)return gallery.show(session);
    lastClothing=n;
    preview??=createPreview($('outfitPreview'),poses);
    rack.replaceChildren();
    for(const [i,piece] of pieces.entries()){
      const button=document.createElement('button');
      button.dataset.piece=piece.id;
      button.innerHTML=pieceIcon(slot,piece.id)+'<span>'+piece.name+'</span><small></small>';
      button.onclick=()=>{tryOn(i);sound('click');};
      rack.append(button);
    }
    const active=pieces.findIndex(p=>p.id===wearing());
    // Show a new option first while the original is still equipped.
    tryOn(active>0?active:1);
    rack.children[index].focus();
  }
  function switchCategory(delta){
    select((category+delta+categories.length)%categories.length);
    sound('click');
  }
  function move(dx,dy){
    const active=document.activeElement,tab=tabs.children[category],kites=category===kiteTab;
    const bottom=kites?(putAway.hidden?null:putAway):action;
    if(active===back){
      if(dy<0 && !bottom)gallery.focusIndex(-1);
      else (dy<0?bottom:tab).focus();
    }else if(tabs.contains(active)){
      const i=[...tabs.children].indexOf(active);
      if(dx)tabs.children[(i+dx+categories.length)%categories.length].focus();
      else if(dy<0)back.focus();
      else if(active!==tab)return active.click();
      else if(kites)gallery.show(session);
      else rack.children[index].focus();
    }else if(kites){
      if(active===putAway){
        if(dy>0)back.focus();
        else gallery.show(session);
      }else if(gallery.move(dx,dy))return;
      else if(dy)(dy<0?tab:bottom??back).focus();
      else return;
    }else if(footer.includes(active)){
      if(dx)footer[(footer.indexOf(active)+dx+footer.length)%footer.length].focus();
      else (dy<0?rack.children[index]:back).focus();
    }else if(dx)return switchCategory(dx);
    else if(index+dy<0)tab.focus();
    else if(index+dy>=rack.children.length)action.focus();
    else{
      tryOn(index+dy);
      rack.children[index].focus();
    }
    sound('click');
  }
  function confirm(){
    const active=document.activeElement;
    if(rack.contains(active))action.click();
    else if(dialog.contains(active))active.click();
  }
  action.onclick=()=>{
    const {wardrobe,collection:{collected}}=session;
    const {slot,pieces}=current(),item=pieces[index];
    const cost=priceFor(wardrobe,collected,item);
    if(!wearPiece(wardrobe,collected,slot,item.id))return;
    onChange();
    updateCoins();
    refresh();
    sound(cost?'ring':'click');
  };
  for(const [i,{slot,label}] of categories.entries()){
    const button=document.createElement('button');
    button.dataset.slot=slot;
    button.textContent=label;
    button.setAttribute('aria-controls',i===kiteTab?'kiteCollection':'fittingRoom');
    if(i===kiteTab)button.setAttribute('aria-keyshortcuts','K');
    button.onclick=()=>{select(i);sound('click');};
    tabs.append(button);
  }
  for(const button of poses)button.onclick=()=>{
    preview.select(button.dataset.pose);
    sound('click');
  };
  function updateCoins(){
    const {coins}=session.wardrobe;
    $('wardrobeCoins').textContent=coins.toLocaleString('en-US');
    $('purse').setAttribute('aria-label',coins+' coins in wallet');
  }
  function open(data,kites){
    session=data;
    updateCoins();
    dialog.showModal();
    select(kites?kiteTab:lastClothing);
    sound('open');
  }
  function close(){
    dialog.close();
    sound('click');
  }
  function nextPose(){
    preview.next();
    sound('click');
  }
  function draw(dt,device){
    const pad=device==='pad',kites=category===kiteTab;
    const key=pad?'A':'Enter';
    const cycle=pad?'LB / RB':kites?'PgUp / PgDn':'← →';
    if($('wearKey').textContent!==key || $('categoryKey').textContent!==cycle){
      $('categoryKey').textContent=cycle;
      $('wearKey').textContent=key;
      $('closeKey').textContent=pad?'B':'Esc';
    }
    if(!kites)preview.draw(dt);
  }
  back.onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  function keydown(e){
    const k=e.code;
    if(k==='Tab')return;
    e.preventDefault();
    if(k==='ArrowUp'||k==='ArrowDown')move(0,k==='ArrowUp'?-1:1);
    else if(k==='ArrowLeft'||k==='ArrowRight')move(k==='ArrowLeft'?-1:1,0);
    else if(category===kiteTab && (k==='Home'||k==='End'))gallery.focusIndex(k==='Home'?0:-1);
    else if(!e.repeat){
      if(k==='KeyW'||k==='Escape'||(k==='KeyK' && category===kiteTab))close();
      else if(k==='KeyK')tabs.children[kiteTab].click();
      else if(k==='PageUp'||k==='PageDown')switchCategory(k==='PageUp'?-1:1);
      else if(k==='KeyX' && category!==kiteTab)nextPose();
      else if(k==='Enter'||k==='Space')confirm();
    }
  }
  return {open,close,keydown,move,confirm,switchCategory,draw,
    gamepadX:()=>category===kiteTab?close():nextPose()};
}
