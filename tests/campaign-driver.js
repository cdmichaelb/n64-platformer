import {route as bay} from './route.js';
import {route as hollow} from './hollow-route.js';
import {route as neon} from './neon-route.js';
import {route as frost} from './frost-route.js';
import {route as cinder} from './cinder-route.js';
import {route as desert} from './desert-route.js';
import {route as jungle} from './jungle-route.js';
import {route as cake} from './cake-route.js';
import {actRoute} from './act-route.js';

const routes=[null,bay,hollow,neon,frost,cinder,desert,jungle,cake];

// Loaded before the game script. Never seed storage, move Pip or set won.
// The same route supplies every 120 Hz input, even between drawn frames.
export function start(mode){
  let current,drive,stats,last,startSample,clicked,watched;
  const ending=[],retired=[],seen=new WeakSet();
  document.addEventListener('click',event=>{
    if(event.target.closest('#playStage,#next'))clicked=performance.now();
  },true);
  // Observe a celebration frame, outside the timing window. Count releases
  // of newly seen geometry without holding references to past environments.
  function watchRetirement(renderer){
    const i=retired.push(0)-1;
    const released=()=>retired[i]++;
    const render=renderer.render;
    renderer.render=function(scene,...args){
      renderer.render=render;
      scene.traverse(({geometry})=>{
        if(!geometry || seen.has(geometry))return;
        seen.add(geometry);
        geometry.addEventListener('dispose',released);
      });
      return render.call(this,scene,...args);
    };
  }
  function input(run){
    if(run!==current){
      current=run;
      const {id,act,name}=run.stage;
      drive=act?actRoute(run.stage):routes[id]();
      stats={id,act,name,flags:0,bells:0,frames:0,peakCalls:0,peakTriangles:0,intervals:[],resolutions:{}};
      startSample=last=undefined;
      watched=false;
    }
    return drive(run);
  }
  window.__kitewakeTest={
    input,
    event(type){
      if(type==='flag')stats.flags++;
      if(type==='win')stats.bells++;
    },
    frame(run,state,audio,{renderer}){
      if(state==='ending'){
        const part=document.getElementById('ending').dataset.part;
        if(part && part!==ending.at(-1))ending.push(part);
      }
      if(state!=='run' || run!==current)return;
      if(run.player.won){
        if(!watched)watchRetirement(renderer);
        watched=true;
        return;
      }
      const now=performance.now();
      if(!stats.frames)stats.firstFrameMs=+(now-clicked).toFixed(2);
      const {render,memory}=renderer.info;
      stats.frames++;
      stats.peakCalls=Math.max(stats.peakCalls,render.calls);
      stats.peakTriangles=Math.max(stats.peakTriangles,render.triangles);
      stats.geometries=memory.geometries;
      stats.textures=memory.textures;
      // Sample at normal speed in the middle of each course. Measure actual
      // time between completed JS frames, never simulated time or menu waits.
      if(mode==='realtime' || (mode==='benchmark' && run.player.x>=run.stage.finish*.4)){
        startSample??=now;
        const elapsed=now-startSample;
        if(mode==='realtime' || elapsed<4000){
          if(mode==='realtime' || elapsed>=1000){
            if(last!==undefined)stats.intervals.push(now-last);
            last=now;
            const {width,height}=renderer.domElement;
            const resolution=width+'x'+height;
            stats.resolutions[resolution]=(stats.resolutions[resolution]??0)+1;
            stats.shadows=renderer.shadowMap.enabled;
          }
          return;
        }
      }
      run.advance(2,input);
    },
    result(){
      const {stage,rings,kites,hits,falls,score,elapsed}=current;
      return {...stats,rings,kites,hits,falls,score,elapsed,ending,retired,
        totalCoins:stage.rings.length,totalFlags:stage.flags.length};
    },
  };
}
