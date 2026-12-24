// Gameplay bindings are independent of menu navigation. A profile uses
// KeyboardEvent.code or a Gamepad button / signed stick axis in each slot.
export const actions={
  left:'Move left',right:'Move right',jump:'Jump',dash:'Dash',
  pause:'Pause',restart:'Restart',mute:'Mute',
};
const defaults={
  keyboard:{
    left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],jump:['Space','KeyW','ArrowUp'],
    dash:['ShiftLeft','KeyX','ShiftRight'],pause:['Escape','KeyP'],restart:['KeyR'],mute:['KeyM'],
  },
  pad:{
    left:['a0-','b14'],right:['a0+','b15'],jump:['b0'],dash:['b2','b5'],
    pause:['b9'],restart:[],mute:['b6'],
  },
};
const padNames=['A','B','X','Y','LB','RB','LT','RT','View','Start','LS','RS','D-pad ↑','D-pad ↓','D-pad ←','D-pad →'];
const keyNames={
  Escape:'Esc',ShiftLeft:'L Shift',ShiftRight:'R Shift',Backspace:'Bksp',CapsLock:'Caps',
  ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',PageUp:'PgUp',PageDown:'PgDn',
  Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',
  Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',
};
export function inputName(code){
  if(!code)return '＋';
  if(/^b\d+$/.test(code))return padNames[+code.slice(1)]??'Btn '+code.slice(1);
  if(/^a\d[+-]$/.test(code)){
    const axis=+code[1],positive=code[2]==='+';
    return (axis<2?'LS ':'RS ')+(axis%2?(positive?'↓':'↑'):(positive?'→':'←'));
  }
  return keyNames[code]??code.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ');
}
export function validInput(device,code){
  if(typeof code!=='string')return false;
  if(device==='pad')return /^(b([0-9]|[1-5][0-9]|6[0-3])|a[0-3][+-])$/.test(code);
  return Object.hasOwn(keyNames,code) || /^(Key[A-Z]|Digit[0-9]|Space|Enter|Home|End|Insert|Delete|IntlBackslash|IntlRo|IntlYen|Numpad([0-9]|Add|Subtract|Decimal|Multiply|Divide|Enter|Equal|Comma))$/.test(code);
}
const required=action=>action!=='restart' && action!=='mute';
export function loadProfile(device,saved){
  const profile={},seen=new Set();
  const slots=device==='pad'?2:3;
  for(const action of Object.keys(actions)){
    const row=(saved??defaults[device])[action];
    // Reject the whole invalid device, so a fallback never duplicates a
    // binding on another row. Keep the other device and game save intact.
    if(!Array.isArray(row) || row.length>slots || (required(action) && !row.some(Boolean)))return loadProfile(device);
    profile[action]=Array.from({length:slots},(_,i)=>row[i]??null);
    for(const code of profile[action]){
      if(code===null)continue;
      if(!validInput(device,code) || seen.has(code))return loadProfile(device);
      seen.add(code);
    }
  }
  return profile;
}
export function actionFor(profile,code){
  return Object.keys(actions).find(action=>profile[action].includes(code));
}
export function bind(profile,action,index,code){
  const previous=profile[action][index];
  const other=code && actionFor(profile,code);
  const last=key=>required(key) && profile[key].filter(Boolean).length===1;
  if(!code && last(action))return {error:'Keep one control for '+actions[action]+'.'};
  if(other && other!==action && !previous && last(other))
    return {error:inputName(code)+' is the only control for '+actions[other]+'. Select a filled slot to swap.'};
  if(other)profile[other][profile[other].indexOf(code)]=previous;
  profile[action][index]=code;
  return {swapped:other && other!==action?other:null};
}
export function gameplayHints(profile){
  const primary=key=>profile[key].find(Boolean);
  const left=primary('left'),right=primary('right');
  const move=left==='a0-' && right==='a0+'?'Stick':inputName(left)+' / '+inputName(right);
  return [move,inputName(primary('jump')),inputName(primary('dash'))];
}
