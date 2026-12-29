'use strict';
const {app,BrowserWindow,protocol,ipcMain,powerMonitor,dialog,session,screen}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const {profileFiles,atomicWrite,read,handheld,gameAsset}=require('./slots.cjs');

const entry='kitewake://local/index.html';
app.setName('Kitewake');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{scheme:'kitewake',privileges:{
  standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,
}}]);

function detectDeck(){
  let product='';
  if(process.platform==='linux'){
    try{product=fs.readFileSync('/sys/class/dmi/id/product_name','utf8');}catch{}
  }
  return process.argv.includes('--handheld')||handheld(process.env,product);
}

async function launch(){
  const deck=detectDeck();
  const root=app.getPath('userData');
  const files=profileFiles(root);
  const display=path.join(root,'display.json');
  const {width,height}=screen.getPrimaryDisplay().workAreaSize;
  let saved;
  try{saved=JSON.parse(read(display));}catch{}
  const size=(n,low,max,def)=>Math.min(max,Number.isInteger(n)?Math.max(low,n):def);
  const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
    '.mp3':'audio/mpeg','.pcm':'application/octet-stream'};
  protocol.handle('kitewake',async request=>{
    const file=gameAsset(request.url);
    if(!file||request.method!=='GET')return new Response(null,{status:403});
    try{
      const bytes=await fs.promises.readFile(path.join(__dirname,'game',file));
      return new Response(bytes,{headers:{'Content-Type':mime[path.extname(file)],'X-Content-Type-Options':'nosniff'}});
    }catch{return new Response(null,{status:404});}
  });
  const ses=session.defaultSession;
  ses.setPermissionRequestHandler((_web,_permission,callback)=>callback(false));
  ses.setPermissionCheckHandler(()=>false);
  ses.on('will-download',event=>event.preventDefault());
  ses.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},
    (_details,callback)=>callback({cancel:true}));

  const win=new BrowserWindow({
    title:'Kitewake',icon:path.join(__dirname,'Kitewake.png'),backgroundColor:'#113351',show:false,
    useContentSize:true,width:size(saved?.width,640,width,1280),height:size(saved?.height,400,height,800),
    minWidth:640,minHeight:400,fullscreen:typeof saved?.fullscreen==='boolean'?saved.fullscreen:deck,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,
      nodeIntegration:false,devTools:false,webSecurity:true,autoplayPolicy:'no-user-gesture-required'},
  });
  win.removeMenu();
  const web=win.webContents;
  web.setWindowOpenHandler(()=>({action:'deny'}));
  web.on('will-navigate',event=>event.preventDefault());
  web.on('will-attach-webview',event=>event.preventDefault());
  web.on('did-start-loading',()=>{ready=false;});
  const trusted=e=>e.sender===web && e.senderFrame===web.mainFrame && e.senderFrame?.url===entry;
  ipcMain.on('profile',(e,op,key,value)=>{
    try{
      if(!trusted(e))throw new Error('Unexpected sender');
      const data=op==='display'?{handheld:deck,fullscreen:win.isFullScreen()}:files(op,key,value);
      e.returnValue={ok:true,data};
    }catch{e.returnValue={ok:false};}
  });

  let ready=false,closing=false,sleeping=false,timeout,confirming=false;
  const notify=state=>{if(ready&&!closing&&!web.isDestroyed())web.send('state',state);};
  const signalPower=()=>notify(sleeping?'suspend':'resume');
  powerMonitor.on('suspend',()=>{sleeping=true;signalPower();});
  powerMonitor.on('resume',()=>{sleeping=false;signalPower();});
  let normal={width:win.getContentSize()[0],height:win.getContentSize()[1]};
  function remember(){
    if(!win.isFullScreen()&&!win.isMaximized()&&!win.isMinimized()){
      const [width,height]=win.getContentSize();
      normal={width,height};
    }
    try{atomicWrite(display,JSON.stringify({...normal,fullscreen:win.isFullScreen()}));}catch{}
  }
  for(const event of ['enter-full-screen','leave-full-screen']){
    win.on(event,()=>{remember();notify(win.isFullScreen()?'fullscreen':'windowed');});
  }
  function finish(){
    clearTimeout(timeout);
    closing=true;
    win.close();
  }
  async function unsaved(){
    if(closing||confirming||!timeout)return;
    clearTimeout(timeout);
    confirming=true;
    const {response}=await dialog.showMessageBox(win,{type:'warning',buttons:['Keep playing','Quit anyway'],
      defaultId:0,cancelId:0,message:'Progress could not be saved. Quit and lose unsaved changes?'});
    confirming=false;
    timeout=null;
    if(response===1)finish();
    else signalPower();
  }
  win.on('close',event=>{
    if(closing||!ready){remember();return;}
    event.preventDefault();
    if(!timeout){
      timeout=setTimeout(unsaved,5000);
      notify('closing');
    }
  });
  ipcMain.on('window',(e,command)=>{
    if(closing||!trusted(e))return;
    switch(command){
      case 'ready':
        ready=true;
        notify(win.isFullScreen()?'fullscreen':'windowed');
        if(sleeping)signalPower();
        break;
      case 'fullscreen': case 'windowed': win.setFullScreen(command==='fullscreen');break;
      case 'quit': finish();break;
      case 'unsaved': unsaved();break;
    }
  });
  web.on('render-process-gone',(_event,info)=>{
    if(closing)return;
    ready=false;
    dialog.showErrorBox('Kitewake','The game stopped ('+info.reason+'). Restart to load your last save.');
    finish();
  });
  await win.loadURL(entry);
  win.show();
}
if(!app.requestSingleInstanceLock())app.quit();
else{
  app.on('second-instance',()=>{
    const win=BrowserWindow.getAllWindows()[0];
    if(win){if(win.isMinimized())win.restore();win.focus();}
  });
  app.on('window-all-closed',()=>app.quit());
  app.whenReady().then(launch).catch(error=>{
    dialog.showErrorBox('Kitewake','Unable to start the game. '+error.message);
    app.exit(1);
  });
}
