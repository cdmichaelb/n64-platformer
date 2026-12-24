import {kiteCount} from './collection.js';
import {createEndingScene} from './ending-scene.js';
import {creditsAt,festivalAt,curtain,dialogue,hornTimes,prepareEndingMusic,playEndingMusic,
  playHarbour,speechLevel} from './ending-music.js';
import {createSummary} from './completion.js';
import {navigate} from './menu-nav.js';

const $=id=>document.getElementById(id);
const credits=[
  ['A game by','cdmichaelb','Kitewake'],
  ['Starring','Pip','Kite chaser · Occasional swimmer'],
  ['On the radio','Gale','Guide · Weather forecaster · Cook'],
  ['With','The islanders','From Bay gulls to Picnic bees'],
  ['Voices','Pip & Gale','Performed with Kokoro'],
  ['Music','Two Blasts for Home','The First Gust · Sails at Sunrise'],
  ['Made with','Three.js','Lettering in Fredoka and Nunito'],
  ['Special thanks','You','For bringing Pip home.'],
];

export function createEnding({stages,courses,renderer,audio,state,leave,save}){
  const movie=$('ending'),pause=$('pauseEnding'),skip=$('skipEnding');
  let view,log,last,elapsed,extended,stop,paused,card,done,opening;
  const summary=createSummary({courses,audio,replay:()=>start(log),leave(target){
    silence();
    leave(target);
  }});
  function silence(){
    last=undefined;
    stop?.();
    stop=null;
  }
  function setPaused(value){
    paused=value;
    silence();
    const label=(value?'Resume ':'Pause ')+(log.creditsOnly?'credits':'ending');
    pause.setAttribute('aria-label',label);
    pause.title=label+' (P)';
    pause.querySelector('use').setAttribute('href',value?'#play':'#pause');
    movie.toggleAttribute('data-paused',paused);
  }
  function start(options,encoreOnly=false){
    log=options;
    extended=!log.creditsOnly && log.kites===kiteCount;
    elapsed=log.creditsOnly?creditsAt:encoreOnly && extended?festivalAt:0;
    movie.setAttribute('aria-label',log.creditsOnly?'Credits':'Pip’s homecoming');
    card=-1;
    done=false;
    opening=true;
    setPaused(false);
    state('ending');
    audio.unlock();
    view??=createEndingScene(stages);
    view.setOutfit(log.outfit);
    // Reserve the automatic encore once per collection. Replay from
    // the title always includes it, even if the player skipped the film.
    if(extended && log.prefs.encoreSeen!==true){
      log.prefs.encoreSeen=true;
      save();
    }
  }
  function finish(natural=false){
    silence();
    audio.caption('');
    if(log.creditsOnly)return leave('title');
    done=true;
    elapsed=creditsAt+2;
    $('summary').toggleAttribute('data-curtain',natural && !log.reduced);
    state('summary');
    summary.open(log);
  }
  function skipScene(){
    if(done)return;
    if(extended && elapsed>=creditsAt && elapsed<festivalAt){
      elapsed=festivalAt;
      setPaused(false);
    }else finish();
  }
  pause.onclick=e=>{setPaused(!paused);if(e.detail)pause.blur();};
  skip.onclick=skipScene;
  function titles(t){
    const index=t>=creditsAt && t<festivalAt?Math.floor((t-creditsAt)/4):-1;
    const part=index>=0?'credits':t>=festivalAt?'festival':'home';
    if(movie.dataset.part!==part){
      movie.dataset.part=part;
      $('credits').hidden=index<0;
      skip.querySelector('span').textContent=index>=0?'Skip credits':part==='festival'?'Skip scene':'Skip ending';
    }
    if(index<0)return;
    if(card!==index){
      card=index;
      const [role,name,note]=credits[index];
      $('creditRole').textContent=role;
      $('creditName').textContent=name;
      $('creditNote').textContent=note;
      for(const [i,label] of [...$('creditIslands').children].entries())
        label.textContent=stages[index*2+i].name;
    }
    const u=(t-creditsAt)%4;
    const alpha=log.reduced?1:Math.min(1,u*3.5,(4-u)*3.5);
    $('credits').style.opacity=alpha;
    $('creditIslands').style.opacity=log.reduced?1:Math.max(0,Math.min(1,(Math.min(u,4-u)-.42)*4));
    $('creditCard').style.transform=log.reduced?'':`translateY(${(1-alpha)*(u<2?28:-28)}%)`;
  }
  function draw(now,dt,device){
    if(document.hidden)return;
    const key=skip.querySelector('kbd');
    const shortcut=device!=='pad'?'Esc':document.activeElement===pause || document.activeElement===$('sound')?'Start':'A';
    if(key.textContent!==shortcut)key.textContent=shortcut;
    if(done){
      if(!stop && audio.ctx?.state==='running')stop=playHarbour(audio);
      elapsed+=dt;
      view.draw(renderer,elapsed,dt,{reduced:log.reduced,summary:true});
      return;
    }
    // Use visible seconds. Simulation speed and the cap on physics steps
    // must never change the duration of a shot or its spoken lines.
    if(opening){
      opening=false;
      prepareEndingMusic(audio);
    }else if(!paused){
      elapsed+=(now-(last??now))*.001;
      last=now;
    }
    const end=extended?curtain:festivalAt;
    if(elapsed>=end){
      finish(true);
      if(!log.creditsOnly)view.draw(renderer,elapsed,dt,{reduced:log.reduced,summary:true});
      return;
    }
    if(last!==undefined && !paused && !stop && audio.ctx?.state==='running')stop=playEndingMusic(audio,elapsed,extended);
    titles(elapsed);
    const line=dialogue.find(({start,end})=>elapsed>=start && elapsed<end);
    const horn=hornTimes.findIndex(t=>elapsed>=t && elapsed<t+.74);
    const text=line?.clip.text??(horn<0?'':horn===2?'[A third blast]':'[Ferry horn]');
    const speaker=line?.clip.speaker;
    const caption=audio.config.captions?text:'';
    if($('subtitle').textContent!==caption)audio.caption(caption,speaker?speaker.toLowerCase():'ferry');
    const cuts=[8,creditsAt,festivalAt,end];
    const dist=Math.min(...cuts.map(t=>Math.abs(t-elapsed)));
    $('endingFade').style.opacity=log.reduced?0:Math.max(0,1-dist/.37);
    view.draw(renderer,elapsed,paused?0:dt,{
      reduced:log.reduced,speaking:speaker,level:speechLevel(audio,line,elapsed),
    });
  }
  function keydown(e){
    if(done)return summary.keydown(e);
    const k=e.code;
    if(k==='KeyP' || k==='Escape' || ((k==='Space'||k==='Enter') && e.target!==$('sound') && e.target!==pause)){
      e.preventDefault();
      if(!e.repeat){
        if(k==='KeyP')setPaused(!paused);
        else skipScene();
      }
    }
  }
  function gamepad({confirm,back,menu,xPressed,x,y}){
    if(done){
      if(back || menu)summary.back();
      else if(confirm)summary.confirm();
      else if(x || y)summary.move(x,y);
    }else if(menu || back)skipScene();
    else if(xPressed)setPaused(!paused);
    else navigate([[$('sound'),pause,skip]],skip,{confirm,x:x||y});
  }
  return {start,draw,keydown,gamepad,silence};
}
