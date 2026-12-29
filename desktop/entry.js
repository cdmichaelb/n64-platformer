import {achievementSync,desktopProfile} from './profile.js';

// Only the fixed game operations are exposed by either desktop host.
const host=window.kitewakeHost;
const webview=host??window.chrome.webview;
const files=host?.files??webview.hostObjects.sync.kitewake;
const profileId=files.Account();
let fullscreen=files.IsFullscreen(),displayChanged,suspend,suspended=false,save;
window.kitewakeDesktop={
  profileId,
  handheld:host?.handheld??files.IsHandheld(),
  profile:desktopProfile(files),
  get fullscreen(){return fullscreen;},
  setFullscreen:enter=>webview.postMessage(enter?'fullscreen':'windowed'),
  onDisplayChanged:callback=>{displayChanged=callback;},
  onClosing:callback=>{save=callback;webview.postMessage('ready');},
  onSuspended:callback=>{suspend=callback;if(suspended)suspend(true);},
  syncAchievements:profileId==='guest'?()=>{}:
    achievementSync(ids=>webview.postMessage('earned:'+ids.join(','))),
  quit:()=>webview.postMessage('quit'),
};
function receive(data){
  if(data==='closing'){
    // The native window's Close button and Alt+F4 bypass the title menu.
    // Commit playtime before WebView2 can discard the document.
    suspend?.(true);
    webview.postMessage(save?.()?'quit':'unsaved');
  }
  if(data==='suspend' || data==='resume'){
    suspended=data==='suspend';
    suspend?.(suspended);
  }
  if(data==='fullscreen' || data==='windowed'){
    fullscreen=data==='fullscreen';
    displayChanged?.();
  }
}
if(host)host.onMessage(receive);
else webview.addEventListener('message',event=>receive(event.data));
if(files.IsGuestFallback()){
  const notice=document.createElement('div');
  notice.id='guestNotice';
  notice.textContent='Steam unavailable. Playing with a separate local guest save.';
  document.body.append(notice);
}
// Finish installing the host before evaluating any game or save code.
await import('../game/web.js');
