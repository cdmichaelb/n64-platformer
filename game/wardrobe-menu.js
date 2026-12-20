import {slots,priceFor,wearPiece} from './wardrobe.js';
import {pieceIcon} from './wardrobe-art.js';
import {createPreview} from './wardrobe-preview.js';
import {kiteDesigns} from './kite-art.js';

const $=id=>document.getElementById(id);
const coin='<svg aria-hidden="true"><use href="#ring"/></svg>';
const check='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m4 13 5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const lock='<svg aria-hidden="true" viewBox="0 0 24 26"><path d="M6 12V8a6 6 0 1 1 12 0v4" stroke="currentColor" stroke-width="3.5" fill="none"/><rect x="2" y="10" width="20" height="15" rx="4" fill="currentColor"/></svg>';

export function createWardrobe(onChange,sound){
  const dialog=$('wardrobe'),tabs=$('wardrobeSlots'),rack=$('wardrobeItems'),action=$('wearPiece');
  const poses=[...$('poses').children];
  let category=0,index,wardrobe,collected,preview,reduced;
  const current=()=>slots[category];
  const wearing=()=>wardrobe.equipped[current().slot]??'original';
  const focus=()=>rack.children[index].focus({preventScroll:true});

  function refresh(){
    const {pieces}=current(),piece=pieces[index];
    $('wardrobeCoins').textContent=wardrobe.coins.toLocaleString('en-US');
    $('purse').setAttribute('aria-label',wardrobe.coins+' coins in wallet');
    for(const [i,item] of pieces.entries()){
      const button=rack.children[i],price=priceFor(wardrobe,collected,item);
      const status=button.querySelector('small');
      button.tabIndex=i===index?0:-1;
      button.setAttribute('aria-pressed',String(i===index));
      status.innerHTML=item.id===wearing()?check+'Equipped':price===null?lock+'Locked':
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
      locked?'Catch the '+kiteDesigns[piece.kite-1].name+' kite at '+piece.island+'.':
      short?'Bank '+balance+' more '+unit+' at the bell.':
      price?'You’ll have '+balance.toLocaleString('en-US')+' '+unit+' left.':
      piece.kite?'Unlocked by the '+kiteDesigns[piece.kite-1].name+' kite.':'Free to equip.';
    $('wardrobeTip').textContent=hint;
  }
  function tryOn(i){
    index=i;
    const {slot,pieces}=current();
    const id=pieces[i].id;
    preview.show({...wardrobe.equipped,[slot]:id==='original'?undefined:id},slot,reduced);
    refresh();
  }
  function select(n){
    category=n;
    const {slot,pieces}=current();
    for(const button of tabs.children)button.setAttribute('aria-pressed',String(slot===button.dataset.slot));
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
  }
  function move(dx,dy){
    const count=current().pieces.length;
    if(dx)select((category+dx+slots.length)%slots.length);
    else tryOn((index+dy+count)%count);
    focus();
    sound('click');
  }
  function confirm(){
    const {slot,pieces}=current(),item=pieces[index];
    const cost=priceFor(wardrobe,collected,item);
    if(!wearPiece(wardrobe,collected,slot,item.id))return;
    onChange();
    refresh();
    sound(cost?'ring':'click');
  }
  for(const [i,{slot,label}] of slots.entries()){
    const button=document.createElement('button');
    button.dataset.slot=slot;
    button.textContent=label;
    button.onclick=()=>{select(i);sound('click');};
    tabs.append(button);
  }
  for(const button of poses)button.onclick=()=>{
    preview.select(button.dataset.pose);
    sound('click');
  };
  function open(data,kites,still){
    wardrobe=data;
    collected=kites;
    reduced=still;
    preview??=createPreview($('outfitPreview'),poses);
    select(category);
    dialog.showModal();
    focus();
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
    const pad=device==='pad';
    const key=pad?'A':'Enter';
    if($('wearKey').textContent!==key){
      $('wearKey').textContent=key;
      $('closeKey').textContent=pad?'B':'Esc';
    }
    preview.draw(dt);
  }
  action.onclick=confirm;
  $('closeWardrobe').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  function keydown(e){
    const k=e.code;
    if(k==='Tab')return;
    e.preventDefault();
    if(k==='ArrowUp'||k==='ArrowDown')move(0,k==='ArrowUp'?-1:1);
    else if(k==='ArrowLeft'||k==='ArrowRight')move(k==='ArrowLeft'?-1:1,0);
    else if(!e.repeat){
      if(k==='KeyW'||k==='Escape')close();
      else if(k==='KeyX')nextPose();
      else if(k==='Enter'||k==='Space'){
        if(rack.contains(document.activeElement))confirm();
        else document.activeElement.click();
      }
    }
  }
  return {open,close,keydown,move,confirm,nextPose,draw};
}
