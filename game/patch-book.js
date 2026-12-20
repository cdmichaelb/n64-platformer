import {patchList,patchById,patchGroups} from './patches.js';
import {patchArt} from './patch-art.js';
import {patchRewards} from './wardrobe.js';
import script from '../bank/secrets.json';

const $=id=>document.getElementById(id);
const badge=id=>patchArt(patchById.get(id));
const rewardNames=n=>patchRewards.filter(p=>p.patches===n).map(p=>p.name).join(' + ');
const wrap=(i,n)=>(i+n)%n;
const lock='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11V8a6 6 0 1 1 12 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="3" y="10" width="18" height="13" rx="4" fill="currentColor"/><circle cx="12" cy="16" r="2" fill="white"/></svg>';

export function createPatchBook(audio,onPin){
  const dialog=$('patchBook'),tabs=$('patchTabs'),grid=$('patchGrid'),pin=$('patchPin');
  const groups=Object.keys(patchGroups);
  let data,totals,rows,selected,nextStop,latest=[];
  const has=id=>data.earned.includes(id);
  const secret=p=>p.clue && !has(p.id);
  const label=p=>secret(p)?'Secret patch':p.name;
  const titles=()=>latest.length?['This run',...groups]:groups;
  const list=title=>title==='This run'?latest.map(id=>patchById.get(id)):patchList.filter(p=>p.group===title);
  const nameFor=id=>patchById.get(id).name;
  for(const mark of document.querySelectorAll('.patchMark'))mark.innerHTML=badge('flight');

  function counter({earned,seen}){
    const value=earned.length+' / '+patchList.length;
    $('patchCount').textContent=$('patchTotal').textContent=value;
    $('openPatches').setAttribute('aria-label','Patch book, '+value+' earned');
    $('openPatches').toggleAttribute('data-new',earned.length>seen);
  }
  function results(earned,ids){
    const summary=$('resultPatches');
    const rewards=[...new Set(ids.map(id=>rewardNames(earned.indexOf(id)+1)).filter(Boolean))];
    if(ids.includes('sky'))rewards.push('Prismatic Butterfly');
    const text=ids.length===1?nameFor(ids[0]):ids.length?ids.length+' new patches':'Patch book';
    summary.innerHTML='<span>'+(ids.length?ids.slice(0,4):['flight']).map(badge).join('')+'</span>'+
      '<strong>'+text+(rewards.length?'<small>'+rewards.join(' · ')+' unlocked!</small>':'')+'</strong>'+
      '<b>'+(ids.length?'View':earned.length+' / '+patchList.length)+' ›</b>';
    summary.setAttribute('aria-label','Patch book. '+(ids.length?ids.map(nameFor).join(', '):'No new patches.'));
  }
  function detail(i){
    selected=i;
    const p=rows[i],{id,tier,goal,clue}=p;
    const earned=has(id),hidden=secret(p),pinned=data.pinned.includes(id);
    for(const [j,button] of [...grid.children].entries()){
      button.tabIndex=i===j?0:-1;
      button.setAttribute('aria-pressed',String(i===j));
      button.toggleAttribute('data-pinned',data.pinned.includes(rows[j].id));
    }
    $('patchMedal').innerHTML=patchArt(p,hidden);
    $('patchMedal').toggleAttribute('data-locked',!earned);
    $('patchTier').textContent=hidden?'Hidden · Clue':tier+' · '+(pinned?'Pinned':earned?'Earned':'Locked');
    $('patchName').textContent=label(p);
    $('patchGoal').textContent=hidden?clue:goal;
    const next=!earned && nextStop(id);
    $('patchNext').textContent=next?'Next · '+next:'';
    $('patchDetail').scrollTop=0;
    const progress=$('patchProgress');
    progress.replaceChildren();
    if(!hidden && totals[id]){
      const [n,max]=totals[id],value=earned?max:n;
      progress.innerHTML='<progress aria-label="Patch progress" value="'+value+'" max="'+max+'"></progress>'+value+' / '+max;
    }
    const quotes=$('patchDialogue');
    quotes.replaceChildren();
    if(earned && script.reactions[id]){
      for(const {speaker,text} of script.reactions[id]){
        const line=document.createElement('div');
        line.innerHTML='<b>'+speaker+'</b> “'+text+'”';
        quotes.append(line);
      }
    }
    pin.hidden=!earned;
    pin.disabled=!pinned && data.pinned.length===3;
    pin.textContent=pinned?'Unpin patch':pin.disabled?'Unpin a patch first':'Pin to backpack';
  }
  function select(i){
    detail(i);
    grid.children[i].focus({preventScroll:true});
    grid.children[i].scrollIntoView({block:'nearest'});
  }
  function show(title,i=0){
    rows=list(title);
    for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.group===title));
    grid.replaceChildren();
    grid.dataset.columns=rows.length<=9?'3':'4';
    for(const [j,p] of rows.entries()){
      const button=document.createElement('button'),earned=has(p.id);
      button.dataset.id=p.id;
      button.toggleAttribute('data-earned',earned);
      button.setAttribute('aria-label',label(p)+(earned?', earned':', locked'));
      button.innerHTML=patchArt(p,secret(p))+'<span>'+(earned?'':lock)+label(p)+'</span>';
      button.onfocus=()=>{if(j!==selected)detail(j);};
      button.onclick=()=>{select(j);audio.play('click');};
      grid.append(button);
    }
    grid.scrollTop=0;
    select(i);
  }
  function pins(){
    const strip=$('patchPins');
    strip.replaceChildren();
    for(let i=0;i<3;i++){
      const id=data.pinned[i];
      const slot=document.createElement(id?'button':'span');
      if(id){
        slot.innerHTML=badge(id);
        slot.title='Unpin '+nameFor(id);
        slot.setAttribute('aria-label',slot.title);
        slot.onclick=()=>togglePin(id);
      }else slot.textContent=i+1;
      strip.append(slot);
    }
  }
  function togglePin(id){
    if(!onPin(id))return;
    pins();
    select(selected);
    audio.play(data.pinned.includes(id)?'open':'click');
  }
  function open(current,progress,ids,device){
    data=current.data;
    nextStop=current.nextStop;
    totals=progress;
    latest=ids;
    counter(data);
    $('patchHelp').textContent=device==='pad'?'LB / RB   Tabs     A   Pin':device==='touch'?'':'PgUp / PgDn   Tabs     Enter   Pin';
    const next=patchRewards.find(p=>p.patches>data.earned.length);
    $('patchReward').innerHTML=next?
      '<b>At '+next.patches+' patches</b>'+rewardNames(next.patches):'<b>Collection complete!</b>Golden Pip + Sparkling crown';
    pins();
    tabs.replaceChildren();
    for(const title of titles()){
      const button=document.createElement('button'),items=list(title);
      button.dataset.group=title;
      button.innerHTML=title+' <small>'+items.filter(p=>has(p.id)).length+'/'+items.length+'</small>';
      button.onclick=()=>{show(title);audio.play('click');};
      tabs.append(button);
    }
    dialog.showModal();
    const focus=patchById.get(data.earned.at(-1))??patchList[0];
    show(latest.length?'This run':focus.group,latest.length?0:list(focus.group).indexOf(focus));
    audio.play('open');
  }
  function close(){
    dialog.close();
    audio.play('click');
  }
  function switchCategory(step){
    const names=titles();
    const current=tabs.querySelector('[aria-pressed=true]').dataset.group;
    show(names[wrap(names.indexOf(current)+step,names.length)]);
    audio.play('click');
  }
  function move(dx,dy){
    const cols=Number(grid.dataset.columns);
    select(wrap(selected+dx+dy*cols,rows.length));
    audio.play('click');
  }
  function confirm(){
    if(grid.contains(document.activeElement)){
      if(!pin.hidden && !pin.disabled)pin.click();
    }else if(dialog.contains(document.activeElement))document.activeElement.click();
  }
  function keydown(e){
    if(e.code==='Tab')return;
    e.preventDefault();
    switch(e.code){
      case 'ArrowUp':return move(0,-1);
      case 'ArrowDown':return move(0,1);
      case 'ArrowLeft':return move(-1,0);
      case 'ArrowRight':return move(1,0);
    }
    if(e.repeat)return;
    if(e.code==='KeyB'||e.code==='Escape')close();
    else if(e.code==='PageUp'||e.code==='PageDown')switchCategory(e.code==='PageUp'?-1:1);
    else if(e.code==='Enter'||e.code==='Space')confirm();
  }
  $('closePatches').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  pin.onclick=()=>togglePin(rows[selected].id);
  return {open,close,counter,results,move,confirm,switchCategory,keydown};
}

// Independent of coin and checkpoint notices. Keep the patch summary at the
// bell even when several awards arrive together in the last few steps.
export function notifyPatch(id,total){
  const el=$('patchToast'),patch=patchById.get(id);
  const reward=id==='sky'?'Prismatic Butterfly':rewardNames(total);
  el.innerHTML=badge(id)+'<div><small>'+(reward?reward+' unlocked!':'Patch earned')+'</small>'+patch.name+'</div>';
  el.hidden=false;
}
