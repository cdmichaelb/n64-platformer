import {difficulties} from './difficulty.js';

// Observe the same fixed steps as the course. Ghost recording can finish
// early, so movement challenges have their own independent step observer.
export function trackPatches(run,{award,race,outfit={},onSpore}){
  const {stage,player:p}=run;
  const {id,act}=stage;
  const earned=new Set();
  function earn(key){
    if(earned.has(key))return;
    earned.add(key);
    award(key);
  }

  const shelves=new Set();
  let air=0,backwards=0,lastX=p.x,lastRings=0,coasting=0;
  let guides=0,boosts=0,crust,hasAirKite=false,manualDash=false;
  let boosted=false,riding=false,chain=0,haunted=false,behind=false;

  // Count contacts, not the rings cleared automatically by a checkpoint.
  run.onGuideCoin=()=>{
    if(++guides===10)earn('blue');
  };
  run.onPatchStep=(dt,input)=>{
    const seconds=dt/run.speed;
    if(!run.cheats?.used && race?.target && run.raceClock>0)earn('copy');
    if(id===8 && run.idleSeconds>=12)earn('quality');
    if(!run.raceClock && run.idleSeconds>=18)earn('nap');

    // A boost or dash can glide along the deck with the grounded bit off.
    const onDeck=p.dash>0 && stage.floorAt(p.x)?.top===p.y;
    air=run.wait>0 || p.grounded || onDeck?0:air+seconds;
    if(air>=5)earn('frequent-flyer');
    backwards=run.wait<=0 && p.x<lastX && input.axis<0?backwards+seconds:0;
    if(backwards>=5)earn('wrong-way');
    lastX=p.x;
    if(p.grounded || onDeck)hasAirKite=false;
    if(id===3 && p.vx<=0)boosts=0;
    if(id===4){
      const coast=p.grounded && p.floor.mat==='ice' && !input.axis && !input.jump && !input.dash && !input.held;
      coasting=coast?coasting+run.rings-lastRings:0;
      lastRings=run.rings;
      if(coasting>=3)earn('no-paws');
    }
    if(id===5 && p.grounded && run.wait<=0){
      // A crack counts only on reaching another ledge safely.
      if(crust && crust!==p.floor){
        shelves.add(crust);
        if(shelves.size===5)earn('lava');
      }
      crust=p.floor.mat==='crust'?p.floor:null;
    }

    // The boost in the picnic precedes a small stretch of solid ground.
    // Keep it armed until the spring, then require one unbroken flight.
    if(input.jump || (id===16 && input.dash))boosted=riding=false;
    if(riding && p.grounded){
      if(id===11 && chain===6)earn('flowers');
      if(id===16 && chain===8)earn('bees');
      riding=false;
    }
  };

  function event(type,x){
    switch(type){
      case 'dash':
        manualDash=true;
        break;
      case 'kite':
        hasAirKite=true;
        if(manualDash && p.dash>0 && stage.floorAt(p.x)?.top!==p.y)earn('needle');
        break;
      case 'boost':
        manualDash=false;
        if(id===3 && ++boosts===3)earn('afterburner');
        if(id===16 && act===2 && x>=stage.boosts.at(-1))boosted=true;
        break;
      case 'spring':
        air=0;
        hasAirKite=false;
        if(act===2 && run.checkpoint===stage.flags.at(-1)){
          riding=id===11 || (id===16 && boosted);
          boosted=false;
          chain=0;
        }
        break;
      case 'bloom':
        if(id===2)onSpore();
        if(id===9 && act===2 && run.spentSpores.size===5)haunted=true;
        if(riding)chain=run.spentSpores.size;
        break;
      case 'flag':
        if(!run.cheats?.used && race?.target && x===stage.flags.at(-1))behind=race.split(run,stage.flags.length-1)>0;
        break;
      case 'hit':
        // Every falling hazard is preceded by a red target, even on mute.
        earn('gale');
        if(id===8 && outfit.hat==='cupcake')earn('occupational');
        break;
      case 'splash':
        if(hasAirKite)earn('meant');
        if(id===16 && run.spentSpores.size>=7)earn('kidding');
        break;
      case 'return':
        guides=boosts=coasting=0;
        shelves.clear();
        crust=null;
        boosted=riding=haunted=false;
        break;
    }
  }

  function finish({record,high,previousTime,previousScore}){
    if(id===1 && !run.falls)earn('dry-socks');
    if(id===5 && run.equippedKite===10)earn('snowball');
    if(id===8 && run.equippedKite===23 && outfit.hat==='cupcake')earn('wish');
    if(id===10 && run.equippedKite===29 && outfit.outfit==='astronaut')earn('ground-control');
    if(!run.falls && run.kites===3)earn('net');
    if(run.rings===stage.rings.length){
      earn('golden-paws');
      if(!run.falls && run.kites===3)earn('perfect');
    }
    if(run.cheats?.used)return;
    if(id===1 && run.difficulty===difficulties.veryHard && run.elapsed<16)earn('blink');
    if(id===14 && Math.floor(Math.round(run.elapsed*100)/100)===179)earn('second');
    // The first clear sets both records but doesn't beat a previous run.
    if(record && previousTime>0){
      earn('yesterday');
      if(high && previousScore>0)earn('double');
    }
    if(!race?.target)return;
    const delta=race.split(run);
    if(delta>60)earn('late');
    if(delta<0){
      if(delta>-.1)earn('photo');
      if(run.falls>run.hits)earn('odds');
      if(behind)earn('comeback');
      if(haunted)earn('haunted');
    }
  }
  return {event,finish};
}
