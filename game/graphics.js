// Keep Auto identical to the original renderer. High supersamples smaller
// windows and caps large displays at a 4K pixel budget, including portrait.
function pixelRatio(resolution,width,height,coarse){
  const auto=Math.min(coarse?1.25:1.7,devicePixelRatio,1920/width);
  if(resolution==='low')return auto*2/3;
  if(resolution==='high')return Math.min(2,devicePixelRatio*1.5,3840/Math.max(width,height),
    Math.sqrt(3840*2160/(width*height)));
  return auto;
}

export function createGraphics(prefs,save,scene){
  const panel=document.getElementById('graphics');
  panel.innerHTML=`
    <div id="displayModes" class="options" role="group" aria-label="Display">
      <span>Display</span>
      <div>
        <button id="displayWindowed">Windowed</button>
        <button id="displayFullscreen">Fullscreen</button>
      </div>
    </div>
    <div id="displayNotice" role="status" hidden></div>
    <div id="resolutionModes" class="options" role="group" aria-label="Resolution">
      <span>Resolution</span>
      <div>
        <button id="resolutionLow" value="low">Low</button>
        <button id="resolutionAuto" value="auto">Auto</button>
        <button id="resolutionHigh" value="high">High</button>
      </div>
    </div>
    <p id="renderSize" aria-live="polite"></p>
    <div id="shadowModes" class="options" role="group" aria-label="Shadows">
      <span>Shadows</span>
      <div>
        <button id="shadowsOff">Off</button>
        <button id="shadowsOn">On</button>
      </div>
    </div>`;
  const rows=Array.from(panel.querySelectorAll('.options'),group=>Array.from(group.querySelectorAll('button')));
  const [display,resolutions,shadows]=rows;
  function select(row,current){
    for(const button of row)button.setAttribute('aria-pressed',String(button===current));
  }

  // Fullscreen is a browser session state and requires a user gesture.
  // Escape and browser controls can change it independently of this menu.
  const notice=document.getElementById('displayNotice');
  const [windowed,fullscreen]=display;
  const root=document.documentElement;
  fullscreen.disabled=!document.fullscreenEnabled || !root.requestFullscreen;
  function syncDisplay(message=''){
    select(display,document.fullscreenElement?fullscreen:windowed);
    notice.textContent=fullscreen.disabled?'Fullscreen unavailable here.':message;
    notice.hidden=!notice.textContent;
  }
  for(const button of display)button.onclick=async event=>{
    const enter=button===fullscreen;
    if(enter===!!document.fullscreenElement)return syncDisplay();
    try{
      if(enter)await root.requestFullscreen();
      else await document.exitFullscreen();
      syncDisplay();
    }catch{
      syncDisplay(!event.isTrusted && enter?'Click or tap Fullscreen to allow it.':
        'Your browser blocked the display change.');
    }
  };
  document.addEventListener('fullscreenchange',()=>syncDisplay());
  syncDisplay();

  const coarse=matchMedia('(pointer: coarse)').matches;
  const options={
    resolution:resolutions.find(button=>button.value===prefs.graphics?.resolution)?.value??'auto',
    shadows:typeof prefs.graphics?.shadows==='boolean'?prefs.graphics.shadows:!coarse,
  };
  let dirty=false;
  function resize(){
    const w=Math.max(innerWidth,1),h=Math.max(innerHeight,1);
    scene.setGraphics(w,h,pixelRatio(options.resolution,w,h,coarse),options.shadows);
    const canvas=scene.renderer.domElement;
    document.getElementById('renderSize').textContent='Rendering at '+canvas.width+' × '+canvas.height;
    dirty=true;
  }
  function apply(){
    select(resolutions,resolutions.find(button=>button.value===options.resolution));
    select(shadows,shadows[Number(options.shadows)]);
    resize();
  }
  for(const button of [...resolutions,...shadows])button.onclick=()=>{
    if(button.getAttribute('aria-pressed')==='true')return;
    if(shadows.includes(button))options.shadows=button===shadows[1];
    else options.resolution=button.value;
    prefs.graphics=options;
    apply();
    save();
  };
  addEventListener('resize',resize);
  apply();
  // A resized canvas needs a fresh frame even behind a paused menu.
  return {rows,changed(){
    const refresh=dirty;
    dirty=false;
    return refresh;
  }};
}
