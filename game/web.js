import {preload} from './web-bank.js';

const stage=new URLSearchParams(location.search).get('stage');
if (/^([1-9]|1[0-5])$/.test(stage)) document.body.dataset.stage=stage;
const loader=document.querySelector('#loading');
const progress=document.querySelector('#transfer');
try {
  await preload(progress);
  await import('./main.js');
  document.body.dataset.mode='title';
  loader.remove();
} catch (error) {
  console.error(error);
  progress.remove();
  loader.querySelector('label').textContent='Kitewake couldn’t load. Check your connection and WebGL support.';
  const retry=document.querySelector('#retry');
  retry.hidden=false;
  retry.onclick=()=>location.reload();
}
