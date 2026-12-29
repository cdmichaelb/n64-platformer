// Minimize, task switching, page caching and the desktop overlay can overlap.
// A focus event must not undo a still-active system suspension (or vice versa).
export function createLifecycle(interrupt,wake){
  const reasons=new Set();
  let previous,wall;
  function set(reason,blocked){
    const wasSuspended=reasons.size>0;
    if(blocked)reasons.add(reason);
    else reasons.delete(reason);
    if(wasSuspended===(reasons.size>0))return;
    previous=wall=undefined;
    if(blocked)interrupt();
    else wake();
  }
  const watch=(target,reason,off,on)=>{
    target.addEventListener(off,()=>set(reason,true));
    target.addEventListener(on,()=>set(reason,false));
  };
  watch(window,'focus','blur','focus');
  watch(window,'cache','pagehide','pageshow');
  watch(document,'frozen','freeze','resume');
  watch(document.getElementById('bay'),'graphics','webglcontextlost','webglcontextrestored');
  const visibility=()=>set('hidden',document.hidden);
  document.addEventListener('visibilitychange',visibility);
  visibility();
  window.kitewakeDesktop?.onSuspended?.(value=>set('desktop',value));
  return {
    get suspended(){return reasons.size>0;},
    tick(now){
      if(reasons.size)return null;
      // Some systems send no visibility events and stop the performance
      // clock during sleep. Never spend that gap on physics or a cutscene.
      const time=Date.now();
      if(time-wall>5000){
        interrupt();
        wake();
        previous=undefined;
      }
      wall=time;
      const dt=Math.min(.12,Math.max(0,(now-(previous??now))*.001));
      previous=now;
      return dt;
    },
  };
}
