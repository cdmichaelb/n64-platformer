import {completed} from './progress.js';

export const cheatList=[
  {id:'fluff',name:'Maximum Fluff',detail:'Give Pip an enormous tail.'},
  {id:'moon',name:'Moon Boots',detail:'Jump higher and fall slower.'},
  {id:'disco',name:'Disco Mode',detail:'Add rainbow lights and dance music.'},
  {id:'invisible',name:'Invisible Pip',detail:'Leave just the scarf and kite.'},
  {id:'bigHead',name:'Big Head',detail:'Make Pip’s head and ears huge.'},
  {id:'gale',name:'Gale Mode',detail:'Hear Gale call the action.'},
  {id:'cakes',name:'Oops, All Cakes',detail:'Turn falling hazards into cupcakes.'},
  {id:'chaos',name:'Chaos Mode',detail:'Cycle effects every ten seconds.'},
];
export const cheatName=id=>cheatList.find(cheat=>cheat.id===id)?.name;

// Recheck the same save on the winning frame and after a reset. Active
// effects last for this session only.
export function createCheats(prefs){
  const enabled=new Set();
  return {
    get unlocked(){return completed(prefs);},
    enabled,shadow:prefs.landingShadow!==false,
    toggle(id){
      if(!this.unlocked || !cheatName(id))return;
      if(!enabled.delete(id))enabled.add(id);
    },
    allOff(){enabled.clear();},
  };
}

const rotation=cheatList.filter(cheat=>cheat.id!=='chaos').map(cheat=>cheat.id);

// Take a copy at the start and on pause-menu changes. Eligibility is a
// one-way latch for this attempt, including checkpoint returns.
export class RunCheats {
  enabled=new Set();
  used=false;
  shadow=true;
  remaining=10;
  apply({enabled,shadow=true}){
    const continuing=this.enabled.has('chaos') && enabled.has('chaos');
    this.enabled=new Set(enabled);
    this.shadow=shadow;
    if(enabled.size)this.used=true;
    if(!continuing){
      this.current=enabled.has('chaos')?this.nextAfter():null;
      this.remaining=10;
    }
    this.next=this.current?this.nextAfter(this.current):null;
  }
  active(id){
    return this.enabled.has(id) || this.current===id;
  }
  nextAfter(id){
    const start=rotation.indexOf(id)+1;
    for(let i=0;i<rotation.length;i++){
      const effect=rotation[(start+i)%rotation.length];
      if(!this.enabled.has(effect))return effect;
    }
    return rotation[start%rotation.length];
  }
  tick(seconds,grounded){
    if(!this.current)return;
    this.remaining=Math.max(0,this.remaining-seconds);
    if(this.remaining>1e-9)return;
    if(!grounded && !this.enabled.has('moon') && (this.current==='moon'||this.next==='moon'))return;
    this.current=this.next;
    this.next=this.nextAfter(this.current);
    this.remaining=10;
  }
}
