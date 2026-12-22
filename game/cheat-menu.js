import {cheatList,cheatName} from './cheats.js';

const $=id=>document.getElementById(id);

export function createCheatMenu(cheats,audio,onChange){
  const dialog=$('cheatMenu'),list=$('cheatList'),off=$('allCheatsOff'),done=$('closeCheats');
  const shadow=$('landingShadow');
  const {enabled}=cheats;
  const buttons=cheatList.map(({id,name,detail})=>{
    const button=document.createElement('button');
    button.dataset.cheat=id;
    button.setAttribute('role','switch');
    button.setAttribute('aria-label',name);
    button.setAttribute('aria-describedby','detail-'+id);
    button.innerHTML='<span>'+name+'<small id="detail-'+id+'">'+detail+'</small></span><strong aria-hidden="true"></strong>';
    button.onclick=()=>{
      cheats.toggle(id);
      audio.play('click');
      onChange();
    };
    list.append(button);
    return button;
  });
  shadow.onchange=()=>{
    cheats.shadow=shadow.checked;
    audio.play('click');
    onChange(true);
  };
  off.onclick=()=>{
    cheats.allOff();
    audio.play('click');
    onChange();
    focus(done);
  };
  function sync(used=false){
    $('openCheats').hidden=$('menuCheats').hidden=$('mapCheats').hidden=!cheats.unlocked;
    const on=enabled.size>0;
    document.body.toggleAttribute('data-cheats',on);
    $('openCheats').querySelector('span').textContent=on?'Cheats on':'Cheats';
    $('endingReward').querySelector('span').textContent=on?'Cheats on · Manage':'Cheats unlocked';
    $('menuCheats').querySelector('span').textContent=on?'Cheats on':used?'Cheats · Unranked':'Cheats';
    $('cheatRules').textContent=used?'This run is unranked. Restart with cheats off to compete again.':
      'Using cheats disables times, scores and ghost saves for the whole run.';
    off.disabled=!on;
    $('shadowOption').hidden=!enabled.has('invisible') && !enabled.has('chaos');
    shadow.checked=cheats.shadow;
    for(const button of buttons){
      const active=enabled.has(button.dataset.cheat);
      button.setAttribute('aria-checked',String(active));
      button.querySelector('strong').textContent=active?'On':'Off';
    }
  }
  function focus(item){
    dialog.querySelector('[data-focus]')?.removeAttribute('data-focus');
    item.setAttribute('data-focus','');
    item.focus();
  }
  function move(dx,dy){
    const controls=[...buttons];
    if(!$('shadowOption').hidden)controls.push(shadow);
    if(!off.disabled)controls.push(off);
    controls.push(done);
    const i=controls.indexOf(document.activeElement);
    const columns=buttons[0].offsetTop===buttons[1].offsetTop?2:1;
    let next=i+dx;
    if(dy && i<buttons.length){
      next=i+dy*columns;
      if(next>=buttons.length && i%columns===1)next=controls.length-1;
    }else if(dy){
      const column=columns===2 && controls[i]===done?1:0;
      next=dy<0?buttons.length-columns+column:column;
    }
    focus(next<0?done:controls[next%controls.length]);
    audio.play('click');
  }
  function confirm(){
    if(dialog.contains(document.activeElement))document.activeElement.click();
  }
  function open(device){
    if(!cheats.unlocked)return;
    audio.unlock();
    audio.play('open');
    dialog.showModal();
    list.scrollTop=0;
    if(device==='pad')focus(buttons[0]);
  }
  function close(){
    dialog.close();
    dialog.querySelector('[data-focus]')?.removeAttribute('data-focus');
    audio.play('click');
  }
  done.onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.onpointerdown=()=>dialog.querySelector('[data-focus]')?.removeAttribute('data-focus');
  function keydown(e){
    const k=e.code;
    if(k==='Tab'){
      dialog.querySelector('[data-focus]')?.removeAttribute('data-focus');
      return;
    }
    if(!['KeyC','Escape','Space','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))return;
    e.preventDefault();
    if(e.repeat)return;
    if(k==='KeyC'||k==='Escape')close();
    else if(k==='Space'||k==='Enter')confirm();
    else move(Number(k==='ArrowRight')-Number(k==='ArrowLeft'),Number(k==='ArrowDown')-Number(k==='ArrowUp'));
  }
  function hud({current,next,remaining,enabled}){
    const change=remaining>1e-9?Math.ceil(remaining)+'s':'on landing';
    const summary=current?cheatName(current)+' → '+cheatName(next)+' · '+change:
      enabled.size>2?enabled.size+' cheats active':enabled.size?[...enabled].map(cheatName).join(' · '):'Restart to compete';
    if($('cheatSummary').textContent!==summary){
      $('cheatSummary').textContent=summary;
      $('cheatRun').textContent=enabled.size?'Cheats on':'Unranked';
    }
  }
  return {sync,open,keydown,move,confirm,close,hud};
}
