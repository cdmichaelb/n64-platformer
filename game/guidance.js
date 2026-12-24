// Follow the actual route. A first-time player can listen to Gale for as
// long as they like. Moving past a lesson never blocks the next one.
function bellwind(run,learned,[move,jump,dash]){
  const {player:p,projectile,hazard}=run;
  const {x}=p;
  if(Math.abs(x)<=.35 && !learned.has('move'))return 'Use <b>'+move+'</b> to move';
  learned.add('move');
  if(p.grounded && x>=11.1)learned.add('cross');
  if(x<11.1 && !learned.has('cross'))return 'Hold <b>'+jump+'</b> at the edge to follow the coins';
  if((x>10 && x<12 || projectile?.x===19) && !learned.has('dodge'))
    return 'Dodge the '+hazard+'! Stay off the <b>red target</b>';
  // The safe length of pier is *before* the first high kite. Give the
  // double jump priority at the approach, even if the player skipped dash.
  if((x>=19 && x<27 || x>=40 && x<47) && !learned.has('dash') && p.available)
    return 'Press <b>'+dash+'</b> to dash along the pier';
  if((x>=27 && x<37 || x>=93 && x<102.5) && !learned.has('sail'))
    return 'Press <b>'+jump+'</b> again in the air for the high kite';
  if((x>=49 && x<58 || x>=106 && x<114) && !learned.has('spring'))
    return 'Run onto the <b>spring</b> and let it launch you';
  if(x>=164 && x<175.1 && !learned.has('final')){
    if(p.jump<2)return 'Jump twice with <b>'+jump+'</b> for the last kite';
    if(p.available)return 'Need more reach? Dash with <b>'+dash+'</b>';
  }
  if(x>=175.1 && !p.won)return 'Run to the <b>bell</b> to bank your coins';
  return '';
}

// A fall can end far beyond the takeoff. The last platform under Pip
// identifies the missed crossing even when he falls between distant lifts.
function obstacle(run,type,x){
  const {stage,player:{floor}}=run;
  if(type==='hit'){
    const [trigger]=stage.strikes.find(([,target])=>target===x);
    return {key:x,at:trigger,end:x+1,kind:'strike'};
  }
  const at=floor.right;
  const next=stage.spans[stage.spans.indexOf(floor)+1];
  const end=next?.left??at;
  const onDeck=pos=>pos>=floor.left && pos<=at;
  const spring=stage.springs.some(onDeck);
  const lifts=stage.spores.some(p=>p.x>at && p.x<end);
  const kind=stage.boosts?.some(onDeck)?'boost':
    lifts?(spring?'springLift':'lift'):
    spring?'spring':end-at>11?'long':floor.mat==='crust'?'crust':'gap';
  return {key:floor,at,end,kind};
}

const tips={
  strike:[
    'Mind the red target, Pip.',
    'The target stays put. Watch the ground.',
    'Wait on safe ground away from the target.',
    'Let it land, then run past the target.',
  ],
  crust:[
    'That orange rock won’t hold for long.',
    'Keep moving when the cracks appear.',
    'Dash across the shelf as soon as you land.',
    'Dash on landing, then jump from the far edge.',
  ],
  boost:[
    'Those arrows can carry you.',
    'Keep your boots on the arrows.',
    'Jumping over the strip skips the boost.',
    'Run straight over the strip. Let it carry you across.',
  ],
  spring:[
    'The spring can give you a hand.',
    'Run right onto the spring.',
    'Let the spring launch you before you jump.',
    'Ride the bounce, then jump again near the top.',
  ],
  springLift:[
    'The spring lines you up with the lifts.',
    'Run onto the spring and keep going right.',
    'Let the spring carry you to the first lift.',
    'Hold right through the lifts. Save your jump for the last one.',
  ],
  lift:[
    'Those lifts can catch you.',
    'Aim for the first lift from the edge.',
    'Every lift gives you another jump and dash.',
    'Hold right through the lifts. Jump off the last one if needed.',
  ],
  gap:[
    'Nearly there, Pip. One more go.',
    'Try jumping closer to the edge.',
    'Hold jump a little longer for height.',
    'Jump from the edge, then jump again in midair.',
  ],
  long:[
    'Quite a stretch, that one.',
    'Take a running jump at the very edge.',
    'Save the second jump until you start to fall.',
    'Jump twice, then dash as you come down.',
  ],
};

export function createGuidance(run,teach,enabled=true){
  const learned=new Set(),misses=new Map();
  let retry;
  function clear(){
    misses.clear();
    retry=null;
  }
  function enable(value){
    enabled=value;
    if(!value)clear();
  }
  function event(type,x){
    if(teach){
      if(type==='dash'||type==='spring'||type==='sail')learned.add(type);
      if(type==='impact' && x===19)learned.add('dodge');
      if(type==='dash' && x>=164)learned.add('final');
    }
    if(!enabled)return;
    if(type==='flag'||type==='win')clear();
    if(type==='splash'||type==='hit'){
      const spot=obstacle(run,type,x);
      const n=misses.get(spot.key)??0;
      const text=tips[spot.kind][n];
      // Four prompts at most. There is no fifth step or forced replay.
      retry=text?{...spot,text,until:0}:null;
      if(text)misses.set(spot.key,n+1);
    }
    if(type==='return' && retry)retry.until=run.elapsed+3.2;
  }
  function advice(){
    if(!retry)return '';
    const {player:p,wait}=run;
    const passed=retry.kind==='strike'?p.x>retry.end && !run.projectile:
      p.grounded && p.x>=retry.end && p.floor!==retry.key;
    if(!wait && passed){
      misses.delete(retry.key);
      retry=null;
      return '';
    }
    // Show the thought on respawn and again on the approach if the flag
    // is a long way back. Leave the rest of the route's tips unobscured.
    const nearby=retry.kind==='strike'?p.x>=retry.at-3:p.floor===retry.key && p.x>=retry.at-12;
    if(wait || (run.elapsed<retry.until && Math.abs(p.x-run.checkpoint)<1) || (nearby && p.x<retry.end+1))
      return '<b>Gale</b> &nbsp;'+retry.text;
    return '';
  }
  return {enable,event,advice,lesson:keys=>teach?bellwind(run,learned,keys):undefined};
}
