import {actions,bind,gameplayHints,inputName,loadProfile,validInput} from './bindings.js';
import {focusItem,navigate} from './menu-nav.js';
import {defaultDeadZone} from './gamepad.js';
import {defaultVibration} from './rumble.js';

const $=id=>document.getElementById(id);
export function createControls(prefs,save,pads){
  const dialog=$('controls'),capture=$('capture'),list=$('bindingRows'),help=$('bindingHelp');
  const tabs=[$('keyboardTab'),$('padTab')],reset=$('resetControls'),done=$('closeControls');
  const deadZone=$('deadZone');
  const vibration=$('vibration');
  function setVibration(value){
    prefs.vibration=Number.isInteger(value) && value>=0 && value<=100?value:defaultVibration;
    vibration.value=prefs.vibration;
    $('vibrationValue').value=prefs.vibration?prefs.vibration+'%':'Off';
  }
  setVibration(prefs.vibration);
  vibration.oninput=()=>{
    setVibration(Number(vibration.value));
    save();
  };
  function setDeadZone(value){
    prefs.deadZone=Number.isInteger(value) && value>=5 && value<=45?value:defaultDeadZone;
    deadZone.value=prefs.deadZone;
    $('deadZoneValue').value=prefs.deadZone+'%';
  }
  setDeadZone(prefs.deadZone);
  deadZone.oninput=()=>{
    setDeadZone(Number(deadZone.value));
    save();
  };
  const profiles={
    keyboard:loadProfile('keyboard',prefs.controls?.keyboard),
    pad:loadProfile('pad',prefs.controls?.pad),
  };
  const hints={};
  function refresh(){
    for(const [id,profile] of Object.entries(profiles))hints[id]=gameplayHints(profile);
    $('pauseBtn').title='Pause ('+inputName(profiles.keyboard.pause.find(Boolean))+')';
  }
  refresh();
  let device,slot,backSince,connected=false,usingPad=false;
  const profile=()=>profiles[device];
  const message=()=>{
    if(document.activeElement===vibration)return 'Set to zero to turn off vibration. Requires a compatible controller.';
    if(document.activeElement===deadZone)return 'Raise this if Pip moves when you let go of the stick.';
    if(device==='pad' && !connected)return 'Press a controller button to connect, then choose a slot.';
    return usingPad?'A to change · X to clear · LB / RB to switch · B to go back':
      'Choose a slot to change it. Matching controls swap. Delete clears a slot.';
  };
  vibration.onfocus=vibration.onblur=deadZone.onfocus=deadZone.onblur=()=>{help.textContent=message();};
  function update(){
    for(const el of list.querySelectorAll('button')){
      const {action,index}=el.dataset;
      const code=profile()[action][index];
      el.toggleAttribute('data-empty',!code);
      el.textContent=inputName(code);
      el.setAttribute('aria-label',actions[action]+', slot '+(+index+1)+', '+(code?el.textContent:'unassigned'));
    }
  }
  function select(id){
    device=id;
    tabs[0].setAttribute('aria-pressed',String(id==='keyboard'));
    tabs[1].setAttribute('aria-pressed',String(id==='pad'));
    $('driftControl').hidden=$('rumbleControl').hidden=id!=='pad';
    list.replaceChildren();
    for(const [action,title] of Object.entries(actions)){
      const row=document.createElement('div');
      const label=document.createElement('span');
      label.textContent=title;
      row.append(label);
      for(const index of profile()[action].keys()){
        const button=document.createElement('button');
        button.dataset.action=action;
        button.dataset.index=index;
        button.onclick=()=>listen(button);
        row.append(button);
      }
      list.append(row);
    }
    update();
    help.textContent=message();
    focusItem(list.querySelector('button'));
  }
  function open(input){
    usingPad=input==='pad';
    dialog.showModal();
    select(usingPad?'pad':'keyboard');
    pads.suppress();
  }
  function close(){
    dialog.close();
    pads.suppress();
    focusItem($('openControls'));
  }
  function commit(text){
    prefs.controls=profiles;
    refresh();
    update();
    help.textContent=text;
    save();
  }
  function listen(button){
    slot=button;
    const {action,index}=button.dataset;
    backSince=null;
    $('captureTitle').textContent=actions[action];
    $('captureHelp').textContent=device==='pad'?
      'Press a button or tilt a stick. Tap B to assign it, or hold B to cancel.':
      'Press a key to assign it. Esc or controller B cancels.';
    $('clearBinding').hidden=!profile()[action][index];
    capture.showModal();
    pads.suppress();
  }
  function cancel(){
    capture.close();
    pads.suppress();
    focusItem(slot);
  }
  function interrupt(){
    // Losing focus mid-capture is not a tap of B or a new binding.
    if(capture.open)cancel();
  }
  function change(button,code){
    if(capture.open)cancel();
    const {action,index}=button.dataset;
    if(!code && !profile()[action][index])return;
    const {error,swapped}=bind(profile(),action,+index,code);
    if(error){help.textContent=error;return;}
    const label=actions[action];
    commit(swapped?label+' and '+actions[swapped]+' updated.':
      code?label+' assigned to '+inputName(code)+'.':label+' slot cleared.');
  }
  reset.onclick=()=>{
    if(!reset.hasAttribute('data-confirm')){
      focusItem(reset);
      reset.setAttribute('data-confirm','');
      reset.textContent='Confirm reset';
      help.textContent='Restore '+(device==='pad'?'controller':'keyboard')+' defaults?';
      return;
    }
    profiles[device]=loadProfile(device);
    if(device==='pad'){
      setDeadZone(defaultDeadZone);
      setVibration(defaultVibration);
    }
    focusItem(done);
    commit('Default controls restored.');
  };
  reset.onblur=()=>{
    reset.removeAttribute('data-confirm');
    reset.textContent='Restore defaults';
    help.textContent=message();
  };
  tabs[0].onclick=()=>select('keyboard');
  tabs[1].onclick=()=>select('pad');
  done.onclick=close;
  $('clearBinding').onclick=()=>change(slot,null);
  $('cancelBinding').onclick=cancel;
  dialog.oncancel=e=>{e.preventDefault();close();};
  capture.oncancel=e=>{e.preventDefault();cancel();};
  function control({x,y,confirm,back,clear,switchTab}){
    if(back)return close();
    if(switchTab)return select(device==='pad'?'keyboard':'pad');
    if(clear && list.contains(document.activeElement))return change(document.activeElement,null);
    if(x||y||confirm){
      // Short landscape layouts put a second action on the same line.
      const rows=[];
      let top;
      for(const row of list.children){
        if(row.offsetTop!==top)rows.push([]);
        top=row.offsetTop;
        rows.at(-1).push(...row.querySelectorAll('button'));
      }
      navigate([tabs,...rows,[deadZone],[vibration],[reset,done]],rows[0][0],{x,y,confirm},true);
    }
  }
  function keydown(e){
    const k=e.code;
    if(k==='Tab' && !capture.open)return;
    e.preventDefault();
    if(e.repeat && !k.startsWith('Arrow'))return;
    if(usingPad){
      usingPad=false;
      help.textContent=message();
    }
    if(capture.open){
      if(e.repeat)return;
      if(k==='Escape')cancel();
      else if(device==='keyboard'){
        if(validInput(device,k))change(slot,k);
        else $('captureHelp').textContent='That key is unavailable. Try another key or press Esc to cancel.';
      }
      return;
    }
    control({x:Number(k==='ArrowRight')-Number(k==='ArrowLeft'),y:Number(k==='ArrowDown')-Number(k==='ArrowUp'),
      confirm:k==='Enter'||k==='Space',back:k==='Escape',clear:k==='Delete'||k==='Backspace',
      switchTab:k==='PageUp'||k==='PageDown'});
  }
  function gamepad(pad,now){
    if(connected!==pad.connected){
      connected=pad.connected;
      if(dialog.open)help.textContent=message();
    }
    if(!dialog.open)return;
    if(pad.disconnected && device==='pad')return interrupt();
    if(!connected)return;
    const {x,y,button}=pad;
    if(!usingPad && (pad.capture || x || y)){
      usingPad=true;
      help.textContent=message();
    }
    if(capture.open){
      if(device==='keyboard'){
        if(button(1))cancel();
      }else if(backSince!==null){
        if(now-backSince>=550)cancel();
        else if(!pad.down('b1'))change(slot,'b1');
      }else if(button(1))backSince=now;
      else if(pad.capture)change(slot,pad.capture);
      return;
    }
    control({x,y,confirm:button(0),back:button(1)||button(9),clear:button(2),switchTab:button(4)||button(5)});
  }
  return {profiles,hints,open,gamepad,keydown,interrupt};
}
