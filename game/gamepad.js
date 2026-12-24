export const defaultDeadZone=18;

export function connectedPads(){
  // A browser embed may block access to the Gamepad API.
  try{return navigator.getGamepads?.()??[];}catch{return [];}
}

// Use the last active slot, even when the first controller has gone away.
// Gamepad objects may be replaced every poll. Keep our own edges per slot.
export function createGamepads(){
  let slots=new Map(),active,direction='',nextRepeat=0;
  const blocked=new Set();
  function suppress(){
    // Opening a menu or a course consumes the inputs used to enter it.
    for(const code of slots.get(active)?.values.keys()??[])blocked.add(code);
    nextRepeat=Infinity;
  }
  function poll(pads,now,deadZone=defaultDeadZone){
    const next=new Map();
    let latest;
    for(let i=0;i<pads.length;i++){
      const pad=pads[i];
      if(!pad || pad.connected===false)continue;
      const old=slots.get(i),values=new Map(),held=new Set(),pressed=new Set();
      function sample(code,value,on){
        if(value)values.set(code,value);
        if(on){
          held.add(code);
          if(!old?.held.has(code))pressed.add(code);
        }
      }
      for(let j=0;j<Math.min(64,pad.buttons.length);j++){
        const button=pad.buttons[j];
        if(button?.pressed || button?.value>.5)sample('b'+j,1,true);
      }
      for(let j=0;j<Math.min(4,pad.axes.length);j++){
        const axis=pad.axes[j],amount=Math.abs(axis);
        if(!(amount>deadZone/100))continue;
        const code='a'+j+(axis<0?'-':'+');
        // Separate engage/release thresholds keep a tilted stick from
        // chattering on menus or firing repeated jumps and dashes.
        const threshold=old?.held.has(code) ? .35 : .55;
        sample(code,amount,amount>threshold);
      }
      if(pressed.size || (latest===undefined && values.size && !slots.get(active)?.values.size))latest=i;
      next.set(i,{values,held,pressed});
    }
    const disconnected=slots.has(active) && !next.has(active);
    slots=next;
    if((latest!==undefined && latest!==active) || disconnected){
      active=latest;
      blocked.clear();
      direction='';
    }
    active??=slots.keys().next().value;
    const pad=slots.get(active);
    if(!pad)return {connected:false,disconnected};
    const {values,held,pressed}=pad;
    for(const code of blocked)if(!values.has(code))blocked.delete(code);
    const amount=code=>blocked.has(code)?0:values.get(code)??0;
    const down=code=>held.has(code) && !blocked.has(code);
    const hit=code=>pressed.has(code) && !blocked.has(code);
    const button=i=>hit('b'+i);
    let x=Number(down('b15'))-Number(down('b14'));
    let y=Number(down('b13'))-Number(down('b12'));
    if(!x && !y){
      x=Number(down('a0+'))-Number(down('a0-'));
      y=Number(down('a1+'))-Number(down('a1-'));
    }
    if(x && y){
      if(Math.max(amount('a0+'),amount('a0-'))>Math.max(amount('a1+'),amount('a1-')))y=0;
      else x=0;
    }
    const token=x?('x'+x):y?('y'+y):'';
    if(token!==direction){
      direction=token;
      nextRepeat=now+390;
    }else if(token && now>=nextRepeat)nextRepeat=now+115;
    else x=y=0;
    return {
      connected:true,controller:pads[active],disconnected,button,hit,down,amount,x,y,
      scroll:amount('a3+')-amount('a3-'),
      capture:[...pressed].filter(hit).sort((a,b)=>amount(b)-amount(a))[0],
    };
  }
  return {poll,suppress};
}
