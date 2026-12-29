// Observe the real Gamepad API. Never install a virtual controller, send inputs
// or modify a player's profile. See docs/controller-qa.md for the test route.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const probe=process.argv.includes('--probe');
const browser=await chromium.launch({channel:'chrome',headless:probe});
const report={started:new Date().toISOString(),chrome:browser.version(),devices:[],timeline:[],errors:[]};
const expected=[...Array.from({length:16},(_,i)=>'b'+i),'a0-','a0+','a1-','a1+','a2-','a2+','a3-','a3+'];
try{
  const page=await browser.newPage({viewport:null});
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('crash',()=>{report.errors.push('Renderer crashed');page.close().catch(()=>{});});
  await page.exposeFunction('observeController',event=>{
    if(event.device){
      const {id,mapping,rumble}=event.device;
      let device=report.devices.find(item=>item.id===id && item.mapping===mapping);
      if(!device){
        device={id,mapping,rumble,observed:[],missing:[...expected]};
        report.devices.push(device);
        console.log('Detected',id,mapping || '(unmapped)');
      }
      for(const code of event.inputs){
        if(!device.observed.includes(code))device.observed.push(code);
        device.missing=device.missing.filter(input=>input!==code);
      }
      return;
    }
    report.timeline.push(event);
    console.log(event.time,event.mode,event.event,event.dialog);
  });
  await page.addInitScript(()=>{
    const record=event=>window.observeController({
      time:new Date().toISOString(),event,mode:document.body?.dataset.mode,
      dialog:[...document.querySelectorAll('dialog[open]')].at(-1)?.id??'',
    });
    for(const event of ['blur','focus','gamepadconnected','gamepaddisconnected'])
      addEventListener(event,e=>record(e.gamepad?event+' slot '+e.gamepad.index:event));
    const seen=new Map();
    let previous;
    function sample(){
      const view=[document.body?.dataset.mode,...Array.from(document.querySelectorAll('dialog[open]'),d=>d.id)].join('/');
      if(view && view!==previous)record(view);
      previous=view;
      for(const pad of navigator.getGamepads()){
        if(!pad?.connected)continue;
        const {id,mapping}=pad,key=JSON.stringify([id,mapping]);
        const held=[];
        pad.buttons.forEach((button,i)=>{if(button.pressed || button.value>.5)held.push('b'+i);});
        pad.axes.forEach((axis,i)=>{if(Math.abs(axis)>.7)held.push('a'+i+(axis<0?'-':'+'));});
        const inputs=held.filter(code=>!seen.get(key)?.has(code));
        if(!seen.has(key) || inputs.length){
          const rumble=!!(pad.vibrationActuator||pad.hapticActuators?.length);
          window.observeController({device:{id,mapping,rumble},inputs});
          seen.set(key,new Set([...(seen.get(key)??[]),...inputs]));
        }
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await page.goto(pathToFileURL('output/Kitewake.html').href,{timeout:90000});
  await page.waitForFunction(()=>['intro','title'].includes(document.body.dataset.mode));
  if(probe)await page.waitForTimeout(1000);
  else{
    console.log('Use a physical controller, then close the window to save the observations.');
    await page.waitForEvent('close',{timeout:0});
  }
}finally{
  await browser.close();
}
if(!report.devices.length)console.log('No controller visible to Chrome. Press a button while the game has focus.');
if(!probe){
  const path='output/controller-'+report.started.replace(/[:.]/g,'-')+'.json';
  writeFileSync(path,JSON.stringify(report,null,2)+'\n');
  console.log('Observed inputs and screen changes saved to',path);
}
if(report.errors.length){
  console.error(report.errors);
  process.exitCode=1;
}
