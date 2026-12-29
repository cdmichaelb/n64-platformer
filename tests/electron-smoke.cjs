'use strict';
const {app,powerMonitor,dialog}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {setTimeout:delay}=require('node:timers/promises');

const root=process.env.KITEWAKE_TEST_PATH;
app.setPath('userData',root);
app.setPath('sessionData',root);
app.commandLine.appendSwitch('mute-audio');
// The test window is never shown. Keep animation frames running while hidden.
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
if(process.env.CI)app.commandLine.appendSwitch('enable-unsafe-swiftshader');
function fail(error){console.error(error);app.exit(1);}
dialog.showErrorBox=(title,message)=>fail(title+': '+message);
dialog.showMessageBox=()=>fail('Unexpected confirmation dialog');
process.on('uncaughtException',fail);
process.on('unhandledRejection',fail);
setTimeout(()=>fail('Electron smoke timed out'),85000).unref();

async function smoke(win){
  const web=win.webContents;
  if(!process.env.CI)win.show=()=>{};
  web.setBackgroundThrottling(false);
  web.on('preload-error',(_event,_file,error)=>fail(error));
  web.on('console-message',(_event,details)=>{
    if(details.level==='error')console.error(details.message);
  });
  const js=source=>web.executeJavaScript(source,true);
  async function until(expression){
    for(let i=0;i<350;i++){
      if(await js(expression))return;
      await delay(80);
    }
    throw new Error('Timed out on '+expression+' in '+await js("JSON.stringify([location.href,document.body?.dataset.mode,document.querySelector('#loading')?.innerText])"));
  }
  const mode=name=>until("document.body?.dataset.mode==='"+name+"'");
  const click=id=>js("document.getElementById('"+id+"').click()");
  await new Promise(resolve=>web.once('did-finish-load',resolve));
  // System reduced-motion preferences may skip the opening entirely.
  await until("['intro','title'].includes(document.body?.dataset.mode)");
  assert.equal(await js('window.kitewakeDesktop.handheld && window.kitewakeDesktop.fullscreen'),true);
  assert.equal(await js('typeof window.require'), 'undefined');
  assert.equal(await js("document.getElementById('debug').hidden"),true);
  assert.equal(await js("fetch('./unlisted.txt').then(r=>r.status)"),403);
  assert.equal(await js("(()=>{try{window.kitewakeHost.files.Read('../progress.json');return false;}catch{return true;}})()"),true);
  if(await js("document.body.dataset.mode==='intro'"))await click('skipIntro');
  await mode('title');
  await click('titleSettings');
  await click('graphicsTab');
  await click('displayWindowed');
  await until('!window.kitewakeDesktop.fullscreen');
  await click('resolutionLow');
  await click('resume');
  await click('startGame');
  await mode('map');
  await click('playStage');
  await mode('run');
  powerMonitor.emit('suspend');
  await mode('paused');
  powerMonitor.emit('resume');
  assert.equal(await js("document.body.dataset.mode"),'paused');
  const file=path.join(root,'Profiles/guest/progress.json');
  const good=fs.readFileSync(file,'utf8');
  fs.writeFileSync(file,'damaged');
  await new Promise(resolve=>{web.once('did-finish-load',resolve);web.reload();});
  await mode('title');
  assert.equal(fs.readFileSync(file,'utf8'),good);
  assert.equal(await js("document.getElementById('resolutionLow').getAttribute('aria-pressed')"),'true');
  // Both the native close event and the renderer acknowledgement must run.
  let attempts=0;
  win.on('close',()=>attempts++);
  win.on('closed',()=>{
    assert.equal(attempts,2);
    fs.writeFileSync(path.join(root,'result'),'passed');
  });
  win.close();
}
app.once('browser-window-created',(_event,win)=>smoke(win).catch(fail));
require(path.join(process.env.KITEWAKE_TEST_APP,'main.cjs'));
