import {bay, clamp01} from './stage.js';
import {updateProjectile} from './hazards.js';
import {nearby} from './nearby.js';
import {difficulties} from './difficulty.js';
import {canRest} from './idle.js';
import {RunCheats} from './cheats.js';

export const TICKS_PER_SECOND=120;
const step=1/TICKS_PER_SECOND;
const runSpeed=8.55;
export const COIN_POINTS=100, KITE_POINTS=2500;

function spawn(stage,x) {
  const floor = stage.floorAt(x);
  return {x, y:floor.top, vx:0, vy:0, facing:1, dash:0, available:true, jump:0,
    floor, grounded:true, grace:.1, buffer:0, stride:0, held:0, lock:0, won:false};
}

// All motion, pickups and sounds are driven by a 120 Hz simulation.
export class Run {
  constructor(emit,stage=bay,difficulty='normal') {
    this.stage=stage;
    this.cheats=new RunCheats();
    this.pickupsAt=nearby(stage.items,.79);
    this.spansAt=nearby(stage.spans,.16);
    this.difficulty=difficulties[difficulty];
    this.speed=this.difficulty.speed;
    this.accumulator=0;
    this.spentSpores=new Set();
    this.crumbling=new Map();
    this.projectile=null;
    this.emit = emit;
    this.player = spawn(stage,0);
    this.taken = new Set();
    this.guideCoins = new Set();
    this.raceClock = 0;
    this.idleSeconds=0;
    this.clock = this.rings = this.kites = this.checkpoint = this.falls = this.hits = this.wait = 0;
  }
  // Convert timed simulation steps back to real playing seconds.
  get elapsed() {
    return this.raceClock/this.speed;
  }
  get hazard() {
    return this.cheats.active('cakes')?'cupcake':this.stage.hazard;
  }
  // At ordinary running pace the time bonus is 10,000 points. Scale
  // by distance so a longer course doesn't penalize the same pace.
  get timeBonus() {
    const distance=this.stage.finish;
    return this.player.won ? Math.round(20000*distance/(distance+this.elapsed*runSpeed)) : 0;
  }
  get score() {
    return this.rings*COIN_POINTS+this.kites*KITE_POINTS+this.timeBonus;
  }
  advance(seconds,readInput) {
    // Run more fixed steps per frame so arcs, friction and collisions stay
    // in sync with the authored routes, including the shortest boost gaps.
    this.accumulator+=seconds*this.speed;
    // At 1.4x five 60 Hz frames span exactly 14 ticks. Allow for rounding
    // at this boundary so the last tick isn't deferred to the next frame.
    while(this.accumulator>=step-1e-12 && !this.player.won) {
      this.tick(step,readInput(this));
      this.accumulator=Math.max(0,this.accumulator-step);
    }
  }
  isBroken(span) {
    return this.crumbling.get(span)>=this.stage.breakAfter;
  }
  tick(dt, input) {
    if (this.player.won) return;
    this.clock+=dt;
    this.cheats.tick(dt/this.speed,this.player.grounded && this.wait<=0);
    // Keep the simulation running through the opening call. Only gameplay
    // starts the race, so holding the menu's confirm button doesn't count.
    if (this.raceClock>0 || input.axis || input.jump || input.dash) this.raceClock+=dt;
    this.move(dt,input);
    this.idleSeconds=canRest(this,input)?this.idleSeconds+dt/this.speed:0;
    this.onPatchStep?.(dt,input);
    this.radio?.tick(this);
    // Observe the completed step, including hits and the exact return tick.
    if(this.raceClock)this.onStep?.(this);
  }
  move(dt,input) {
    const {floorAt, flags, finish, springs, spores}=this.stage;
    const p=this.player;
    const event=(type,strength=1,x=p.x,y=p.y+.45)=>this.emit(type,x,y,strength);
    if (this.wait>0) {
      this.wait -= dt;
      if (this.wait<=0) {
        this.spentSpores.clear();
        this.crumbling.clear();
        // Read the death position before moving back to the flag. Missed
        // coins keep their original value and never need a guide.
        this.guideCoins.clear();
        for (const item of this.taken) {
          if (item.kind==='ring' && item.x>this.checkpoint && item.x<=p.x)
            this.guideCoins.add(item);
        }
        Object.assign(p,spawn(this.stage,this.checkpoint));
        event('return');
      }
      return;
    }
    // Start on contact and keep counting after takeoff. Rebuild only
    // when the platform cannot reappear through a returning player.
    for (const [s,age] of this.crumbling) {
      const next=age+dt;
      if (next>=this.stage.rebuildAfter &&
          (p.x<s.left-.2 || p.x>s.right+.2 || p.y>s.top+.15)) {
        this.crumbling.delete(s);
        continue;
      }
      this.crumbling.set(s,next);
      if (age<this.stage.breakAfter && next>=this.stage.breakAfter) {
        if(p.grounded && p.floor===s) p.grounded=false;
        event('crumble',1,(s.left+s.right)/2,s.top);
      }
    }
    if (input.jump) p.buffer=.129;
    if (p.grounded) p.grace=.103;
    p.lock-=dt;
    if (p.dash<=0) {
      const ax=input.axis;
      if (ax) p.facing=Math.sign(ax);
      // Ice builds speed, coasts when released and bites harder when braking.
      // Once airborne, normal air control takes over immediately.
      const ice=p.grounded && p.floor.mat==='ice';
      const dv=ax*(ice?10.25:runSpeed)-p.vx;
      const accel=ice ? (!ax?7.5:ax*p.vx<0?24:16) : p.grounded ? (ax?60:72) : (ax?38:18);
      p.vx+=Math.sign(dv)*Math.min(Math.abs(dv),accel*dt);
      if (p.buffer>0 && p.lock<=0 && p.jump<2) {
        p.jump=(p.grounded||p.grace>0)?1:2;
        event(p.jump===1?'jump':'sail');
        p.vy=p.jump===1?13.1:12.4;
        p.buffer=p.grace=0;
        p.held=.17;
        p.grounded=false;
      }
      if (input.dash && p.available) {
        p.dash=.16;
        p.available=false;
        p.grounded=false;
        p.vy=0;
        event('dash');
      }
    }
    p.buffer-=dt;
    p.grace-=dt;
    if (p.dash>0) {
      p.vx=p.facing*20;
      p.dash=Math.max(0,p.dash-dt);
      if (!p.dash) p.vx=p.facing*9.1;
    } else {
      if (p.held>0 && !input.held) {
        p.held=0;
        if (p.vy>6.75) p.vy=6.75;
      }
      p.held-=dt;
      const gravity=(p.vy<0?36:31)*(this.cheats.active('moon') ? .44 : 1);
      p.vy=Math.max(-25,p.vy-gravity*dt);
    }
    const lastY=p.y;
    const lastX=p.x;
    p.x=Math.min(finish,Math.max(-6,p.x+p.vx*dt));
    p.y+=p.vy*dt;
    let ground;
    for (const s of this.spansAt(p.x)) {
      if (p.x<s.left-.16 || p.x>s.right+.16 || this.isBroken(s)) continue;
      if (lastY>=s.top-.0001 && p.y<=s.top && p.vy<=0) {
        ground=s;
        p.y=s.top;
      } else if (lastY<s.top-.0001 && (s.mat!=='wood'||lastY>s.top-.49)) {
        if (lastX<s.left-.16) {p.x=s.left-.161; p.vx=0;}
        if (lastX>s.right+.16) {p.x=s.right+.161; p.vx=0;}
      }
    }
    // A powered strip takes over only at deck height. A running start
    // or a manual dash through the arrows both work. Jumping bypasses it.
    if (p.vx>0 && this.stage.boosts?.some(x=>lastX<x && p.x>=x)) {
      const deck=floorAt(p.x);
      if (deck && Math.abs(p.y-deck.top)<.15 && p.vy<=0) {
        p.y=deck.top;
        p.dash=.605;
        p.vy=p.buffer=p.grace=p.held=0;
        p.available=p.grounded=false;
        p.jump=1;
        event('boost');
      }
    }
    if (ground && !p.dash) {
      this.spentSpores.clear();
      if (ground.mat==='crust' && !this.crumbling.has(ground)) {
        this.crumbling.set(ground,0);
        event('crack',1,p.x,p.y);
      }
      if (!p.grounded && p.vy<-4) {
        event('land-'+ground.mat,.47+.58*clamp01(-p.vy/17),p.x,p.y);
        p.stride=0;
      }
      p.floor=ground;
      p.grounded=p.available=true;
      p.jump=p.vy=0;
      const phase=p.stride%Math.PI;
      p.stride+=dt*Math.abs(p.vx)*(ground.mat==='ice'?.84:1.885);
      if (phase>p.stride%Math.PI) event('step-'+ground.mat,.52+.48*Math.abs(p.vx)/runSpeed,p.x,p.y);
      if (springs.some(x=>Math.abs(x-p.x)<.56)) {
        p.grounded=false;
        p.jump=1; p.held=p.grace=p.buffer=0;
        p.lock=.18;
        p.vy=19.45;
        event('spring');
      }
    } else {
      p.grounded=false;
    }
    // An aerial lift triggers at torso height. Landing or respawning resets the chain.
    for (const spore of spores) {
      if (p.grounded || this.spentSpores.has(spore) || Math.abs(p.x-spore.x)>.72 ||
          Math.abs(p.y+.84-spore.y)>1.32) continue;
      this.spentSpores.add(spore);
      p.vy=13.1;
      p.jump=1;
      p.dash=p.grace=p.held=p.buffer=0;
      p.available=true;
      p.lock=.1;
      event('bloom',1,spore.x,spore.y);
    }
    const fell=p.y<-3.38;
    const hit=!fell && updateProjectile(this,lastX,dt);
    if (hit || fell) {
      this.projectile=null;
      this.wait=.78;
      this.falls++;
      if (hit) {
        this.hits++;
        event('hit',1,hit.x,hit.y);
      } else event('splash',1,p.x,-3.26);
      return;
    }
    for (const item of this.pickupsAt(p.x)) {
      if (Math.abs(p.x-item.x)>.79 || Math.abs(p.y+.85-item.y)>1.09) continue;
      if (this.taken.has(item)) {
        if(this.guideCoins.delete(item))this.onGuideCoin?.();
        continue;
      }
      this.taken.add(item);
      if (item.kind==='kite') this.kites++;
      else this.rings++;
      this.emit(item.kind,item.x,item.y,1,item);
    }
    for (const x of flags) {
      if (p.x>=x && x>this.checkpoint) {
        this.checkpoint=x;
        this.guideCoins.clear();
        event('flag',1,x,floorAt(x).top+1.5);
      }
    }
    if (p.x>=finish-.08 && p.grounded) {
      this.projectile=null;
      p.won=true;
      p.vx=p.dash=0;
      event('win');
    }
  }
}
