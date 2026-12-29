'use strict';
const {contextBridge,ipcRenderer}=require('electron');
function call(op,key,value){
  const reply=ipcRenderer.sendSync('profile',op,key,value);
  if(!reply?.ok)throw new Error('Kitewake could not access the local profile');
  return reply.data;
}
const initial=call('display');
contextBridge.exposeInMainWorld('kitewakeHost',{
  handheld:initial.handheld,
  files:{
    Account:()=>'guest',IsGuestFallback:()=>false,IsFullscreen:()=>initial.fullscreen,
    Read:key=>call('read',key),
    Write:(key,value)=>call('write',key,value),
    Remove:key=>call('remove',key),
  },
  postMessage:message=>ipcRenderer.send('window',message),
  onMessage:callback=>{
    ipcRenderer.on('state',(_event,value)=>callback(value));
  },
});
