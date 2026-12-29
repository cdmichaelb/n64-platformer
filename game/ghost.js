import {TICKS_PER_SECOND} from './run.js';

const ground=1,left=2,dashing=4,ice=8,waiting=16,jumpShift=5;
const tickOf=run=>Math.round(run.raceClock*TICKS_PER_SECOND);
const poseOf=(p,wait)=>(p.grounded?ground:0) | (p.facing<0?left:0) |
  (p.dash>0?dashing:0) | (p.floor?.mat==='ice'?ice:0) | (wait>0?waiting:0) | (p.jump<<jumpShift);
function snapshot({player,wait},tick){
  const {x,y,vx,vy}=player;
  return {tick,x,y,vx,vy,pose:poseOf(player,wait)};
}

// One sample every six physics ticks, plus exact pose changes. Collapse
// constant-speed stretches (including long stops) to their two endpoints.
const interval=6, maxFrames=65536;
function sample(frames,current,previous,won){
  const {tick,x,y,vx,vy,pose}=current;
  const last=frames.at(-1);
  const changed=last.pose!==pose || Math.abs(vy-last.vy)>2 || Math.abs(vx-last.vx)>4;
  if(!changed && ((pose & waiting) || tick-last.tick<interval) && !won)return;
  // Preserve both sides of an impulse so the replay doesn't lean into a
  // launch, hard landing or dash before the actual takeoff tick.
  const a=frames.at(-2);
  if(changed && !(last.pose & waiting) && tick-last.tick>1)frames.push(previous);
  else if(a && tick-a.tick<=65535 && a.pose===pose && last.pose===pose &&
    a.vx===vx && last.vx===vx && a.vy===vy && last.vy===vy &&
    Math.abs(x-a.x-vx*(tick-a.tick)/TICKS_PER_SECOND)<.001 &&
    Math.abs(y-a.y-vy*(tick-a.tick)/TICKS_PER_SECOND)<.001)frames.pop();
  frames.push(current);
}

// Store integer tick deltas, positions in 1/256 world units, quarter-unit
// velocities and packed pose bits. Split times keep full tick precision.
const width=11;
function encode(frames){
  const bytes=new Uint8Array(frames.length*width),data=new DataView(bytes.buffer);
  let previous=0,i=0;
  for(const {tick,x,y,vx,vy,pose} of frames){
    data.setUint16(i,tick-previous);
    data.setInt32(i+2,Math.round(x*256));
    data.setInt16(i+6,Math.round(y*256));
    data.setInt8(i+8,Math.round(vx*4));
    data.setInt8(i+9,Math.round(vy*4));
    data.setUint8(i+10,pose);
    previous=tick;
    i+=width;
  }
  let binary='';
  for(let j=0;j<bytes.length;j+=8192)binary+=String.fromCharCode(...bytes.subarray(j,j+8192));
  return btoa(binary);
}

function decode(raw,stage){
  const {ticks,flags,scarf,trail}=JSON.parse(raw);
  if(!Number.isSafeInteger(ticks) || ticks<=0 || !Array.isArray(flags) ||
     flags.length!==stage.flags.length || flags.some((t,i)=>!Number.isInteger(t) ||
       t<=(flags[i-1]??0) || t>=ticks) || typeof trail!=='string' ||
     trail.length>Math.ceil(maxFrames*width/3)*4)return;
  const data=new DataView(Uint8Array.from(atob(trail),c=>c.charCodeAt(0)).buffer);
  if(data.byteLength<width*2 || data.byteLength%width)return;
  const frames=[];
  let tick=0,segment=0;
  for(let i=0;i<data.byteLength;i+=width){
    const delta=data.getUint16(i),pose=data.getUint8(i+10);
    const x=data.getInt32(i+2)/256,y=data.getInt16(i+6)/256;
    if((i===0?delta!==0:!delta) || x < -6 || x>stage.finish+.01 || y < -4 || (pose>>jumpShift)>2)return;
    tick+=delta;
    if((frames.at(-1)?.pose & waiting) && !(pose & waiting))segment++;
    frames.push({tick,x,y,vx:data.getInt8(i+8)/4,vy:data.getInt8(i+9)/4,pose,segment});
  }
  if(tick!==ticks || frames[0].x!==0 || frames.at(-1).x<stage.finish-.1)return;
  return {ticks,flags,frames,scarf:typeof scarf==='string'?scarf:undefined};
}

// Playback is a read-only lookup. It has no Run, colliders or event emitter.
function playback(target,tick){
  if(!target || !tick || tick>=target.ticks)return null;
  const {frames,scarf}=target;
  let lo=0,hi=frames.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(frames[mid].tick<=tick)lo=mid;
    else hi=mid;
  }
  const a=frames[lo],b=frames[hi],{pose,segment}=a;
  // Hold the last position as it fades. Never interpolate back to a flag.
  const fading=pose & waiting;
  const opacity=fading?Math.max(0,1-(tick-a.tick)/16):1;
  if(!opacity)return null;
  const u=fading?0:(tick-a.tick)/(b.tick-a.tick);
  const mix=key=>a[key]+u*(b[key]-a[key]);
  return {x:mix('x'),y:mix('y'),vx:mix('vx'),vy:mix('vy'),time:tick/TICKS_PER_SECOND,
    grounded:!!(pose & ground),facing:pose & left?-1:1,dash:pose & dashing?1:0,
    jump:pose>>jumpShift,floor:pose & ice?{mat:'ice'}:null,opacity,scarf,segment};
}

export function createGhostStore(storage=()=>localStorage,profileId){
  // Replay trails stay local, scoped to the same account as the profile.
  // Keep the original unscoped key for existing browser saves.
  const prefix=profileId===undefined?'kitewake.ghost.1.':'kitewake.ghost.desktop.'+profileId+'.';
  // Keep trails out of the progress save. Blocked storage and quota errors
  // still allow instant rematches for the rest of this session.
  const session=new Map();
  function start(run,difficulty,scarf,syncedBest){
    const {stage}=run;
    const key=prefix+stage.id+'.'+(stage.act??0)+'.'+difficulty;
    let target;
    try{
      const raw=session.get(key)??storage().getItem(key);
      if(raw)target=decode(raw,stage);
    }catch{} // Missing, unreadable or damaged trails start fresh.
    // Cloud sync can replace a record or reset progress without touching the
    // local trail. Compare at physics tick precision, including faster modes.
    const time=syncedBest?.time;
    const bestTicks=Number.isFinite(time) && time>0?Math.round(time*run.speed*TICKS_PER_SECOND):undefined;
    if(syncedBest && target?.ticks!==bestTicks)target=undefined;
    // A tie can rebuild a missing trail. Preserve an existing matching ghost.
    const limit=target?target.ticks-1:bestTicks??Infinity;
    let previous=snapshot(run,0);
    const frames=[previous],flags=[];
    const race={
      target,
      time:target?target.ticks/(TICKS_PER_SECOND*run.speed):null,
      pose:r=>r.player.won?null:playback(target,tickOf(r)),
      split:(r,index)=>target?(tickOf(r)-(target.flags[index]??target.ticks))/(TICKS_PER_SECOND*r.speed):null,
    };
    run.onStep=r=>{
      const ticks=tickOf(r);
      if(r.cheats?.used || ticks>limit || frames.length>=maxFrames-1){
        r.onStep=null;
        return;
      }
      if(r.checkpoint===stage.flags[flags.length])flags.push(ticks);
      const current=snapshot(r,ticks);
      sample(frames,current,previous,r.player.won);
      previous=current;
      if(!r.player.won)return;
      r.onStep=null;
      const raw=JSON.stringify({ticks,flags,scarf,trail:encode(frames)});
      try{
        storage().setItem(key,raw);
        session.delete(key);
        race.saved='local';
      }catch{
        session.set(key,raw);
        race.saved='session';
      }
    };
    return race;
  }
  function clear(){
    session.clear();
    try{
      const store=storage();
      for(const key of Object.keys(store))if(key.startsWith(prefix))store.removeItem(key);
    }catch{}
  }
  return {start,clear};
}
