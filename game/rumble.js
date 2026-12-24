// The event with the most weight wins if several arrive on the same tick.
// Keep vibration optional even when the platform advertises an actuator but
// refuses the effect (a disconnected device or a background tab, for example).
export const defaultVibration=50;
const kite={duration:65,weak:.48,strong:.08,priority:2};
const dash={duration:76,weak:.64,strong:.23,priority:1};
const meteor={duration:170,weak:.46,strong:.87,priority:4};
const bell={duration:265,weak:.73,strong:.9,priority:5};

function cue(type,x,strength,run){
  if(type==='kite')return kite;
  if(type==='dash')return dash;
  if(type==='win')return bell;
  if(type.startsWith('land-') && strength>=.98)
    return {duration:105,weak:.2,strong:.78*strength,priority:3};
  if((type==='impact'||type==='hit') && run.hazard==='meteor' && Math.abs(run.player.x-x)<6)
    return meteor;
}

function attempt(action){
  try{action()?.catch?.(()=>{});}catch{} // Vibration must never interrupt play.
}

export function createRumble(){
  let controller,active,until=0,priority=0;
  function stop(){
    if(active)attempt(()=>active.reset?active.reset():active.pulse?.(0,0));
    active=null;
    until=priority=0;
  }
  function connect(pad){
    if(controller?.index!==pad?.index || controller?.id!==pad?.id)stop();
    controller=pad;
  }
  function play(type,x,strength,run,level,now=performance.now()){
    if(!controller || !level)return;
    const effect=cue(type,x,strength,run);
    if(!effect || (now<until && priority>=effect.priority))return;
    const {duration,weak,strong}=effect,scale=level/100;
    attempt(()=>{
      const motor=controller.vibrationActuator??controller.hapticActuators?.[0];
      if(!motor)return;
      active=motor;
      priority=effect.priority;
      until=now+duration;
      if(motor.playEffect)return motor.playEffect('dual-rumble',{
        startDelay:0,duration,weakMagnitude:weak*scale,strongMagnitude:strong*scale,
      });
      return motor.pulse?.(Math.max(weak,strong)*scale,duration);
    });
  }
  return {connect,play,stop};
}
