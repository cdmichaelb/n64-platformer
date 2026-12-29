import {preload} from './web-bank.js';
import {connectedPads,createGamepads} from './gamepad.js';

const stage=new URLSearchParams(location.search).get('stage');
if (/^([1-9]|1[0-6])$/.test(stage)) document.body.dataset.stage=stage;
const loader=document.querySelector('#loading');
const progress=document.querySelector('#transfer');
try {
  await preload(progress);
  await import('./main.js');
  loader.remove();
} catch (error) {
  console.error(error);
  progress.remove();
  loader.querySelector('label').textContent=window.kitewakeDesktop
    ? "Kitewake could not load. Check the game files and graphics driver."
    : 'Kitewake couldn’t load. Check your connection and WebGL support.';
  const retry=document.querySelector('#retry');
  retry.hidden=false;
  retry.onclick=()=>location.reload();
  retry.focus();
  // The normal input loop hasn't started if the preload failed.
  const pads=createGamepads();
  pads.poll(connectedPads(),performance.now());
  function checkRetry(now){
    const pad=pads.poll(connectedPads(),now);
    if(pad.connected && (pad.button(0) || pad.button(9)))retry.click();
    else requestAnimationFrame(checkRetry);
  }
  requestAnimationFrame(checkRetry);
}
