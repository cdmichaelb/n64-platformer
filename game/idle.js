// Start from rest, even when pushing against a wall would give zero speed.
// Leave enough room for the boots and curled tail on either side of Pip.
export function canRest({player:p,wait,projectile},input) {
  const span=p.floor;
  return !input.axis && !input.jump && !input.held && !input.dash &&
    wait<=0 && !projectile && !p.won && p.grounded && !p.vx && !p.vy &&
    !p.dash && p.buffer<=0 && !!span && span.mat!=='crust' && span.mat!=='ice' &&
    p.x-span.left>=.7 && span.right-p.x>=.7;
}

const smooth=(a,b,t)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
};

// All gestures are sampled from time at rest. No settling transition runs
// after the first input, and none of these offsets feed back into physics.
export function idlePose(t,island){
  const beat=(a,b,c,d)=>smooth(a,b,t)-smooth(c,d,t);
  const look=beat(2.7,3.35,4.75,5.4);
  const pan=look*(smooth(3.45,4.55,t)-.35);
  const check=beat(6,6.65,8.38,9);
  const tug=beat(6.7,6.9,7.03,7.28)+beat(7.49,7.72,7.88,8.19);
  const taste=island===8?beat(11,11.68,13.22,13.9):0;
  const lick=island===8?beat(11.79,12,12.09,12.3)+beat(12.45,12.67,12.76,12.98):0;
  const mist=island===4?beat(11,11.52,13.45,14):0;
  const playful=island!==4 && island!==8;
  const chase=playful?beat(10.8,11.54,13.15,13.83):0;
  const pounce=playful?beat(11.97,12.24,12.68,13.16):0;
  const nap=smooth(16,17.8,t);
  return {look,pan,check,tug,taste,lick,mist,chase,pounce,nap};
}
