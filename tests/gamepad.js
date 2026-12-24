// Install before navigation. Leave earlier slots empty, as when a pad has
// been unplugged, and let the real animation loop sample every transition.
export async function installPad(page,slot=2){
  await page.addInitScript(slot=>{
    const pads=Array(4).fill(null);
    navigator.getGamepads=()=>pads;
    window.setPad=(held,axes)=>{
      pads[slot]=held===null?null:{
        id:'Test controller',index:slot,connected:true,mapping:'standard',
        axes:[0,1,2,3].map(i=>axes[i]??0),
        buttons:Array.from({length:17},(_,i)=>({
          pressed:held.includes(i),value:Number(held.includes(i)),
        })),
      };
    };
    window.setPad([],[]);
  },slot);
  const set=(held=[],axes=[])=>page.evaluate(async ([held,axes])=>{
    window.setPad(held,axes);
    await new Promise(requestAnimationFrame);
  },[held,axes]);
  const release=()=>set();
  const tap=async button=>{await set([button]);await release();};
  return {set,release,tap,disconnect:()=>set(null)};
}
