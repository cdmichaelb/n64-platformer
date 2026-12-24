import {stations} from './radio.js';
import script from '../bank/secrets.json';

const $=id=>document.getElementById(id);

// A little brass horn, then a lower, softer two-note reply across the bay.
// Schedule all four blasts against one clock, including the silent caption mode.
function ferry(audio,answer,end){
  const c=audio.ctx,master=audio.gain(audio.effects,.34),start=c.currentTime+.04;
  const notes=[];
  for(const time of [0,.47,1.68,2.39]){
    const far=time>1,at=start+time,length=far?.57:.32;
    const gain=audio.gain(master,0);
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(far?.4:.76,at+.045);
    gain.gain.setTargetAtTime(0,at+length-.07,far?.085:.04);
    for(const [ratio,level] of [[1,.56],[1.5,.25],[2,.12],[3,.07]]){
      const osc=c.createOscillator(),hz=(far?146.83:293.66)*ratio;
      osc.frequency.setValueAtTime(.94*hz,at);
      osc.frequency.exponentialRampToValueAtTime(hz,at+.045);
      osc.connect(audio.gain(gain,level));
      osc.start(at);
      osc.stop(at+length+(far?.29:.89));
      notes.push(osc);
    }
  }
  notes[7].onended=answer;
  notes.at(-1).onended=()=>{master.disconnect();end();};
  return ()=>{
    notes[7].onended=notes.at(-1).onended=null;
    master.disconnect();
    for(const osc of notes)osc.stop();
  };
}

export function createRadio(stages,audio,markHeard,onHorn){
  const dialog=$('radio'),tabs=$('stations'),episodes=$('episodes'),body=$('transcript');
  const play=$('playCall'),horn=$('callFerry'),status=$('radioStatus'),back=$('closeRadio');
  let log,station,index=0,stopHorn;
  const id=()=>station.calls[index];
  const isPlaying=()=>!!audio.story;
  const stationButtons=stations.map((s,i)=>{
    const button=document.createElement('button');
    button.innerHTML='<svg aria-hidden="true"><use href="#'+s.icon+'"/></svg>'+stages[s.island-1].name;
    button.onclick=()=>tune(i);
    tabs.append(button);
    return button;
  });
  const callButtons=[0,1].map(i=>{
    const button=document.createElement('button');
    button.onclick=()=>choose(i);
    episodes.append(button);
    return button;
  });
  function controls(){
    const focused=document.activeElement;
    play.hidden=!log[id()] || (!isPlaying() && !audio.canSpeak() && log[id()]==='heard');
    play.textContent=isPlaying()?'Stop':!audio.canSpeak()?'Mark as read':'Play call';
    horn.hidden=station.island!==1 || !log.brass;
    if(dialog.open && (focused===play || focused===horn) && focused.hidden)callButtons[index].focus();
    horn.textContent=stopHorn?'Stop horn':'Call the ferry';
    if(!stopHorn)status.textContent=log[id()] && !audio.canSpeak()?'Voice off':'';
    $('callCount').textContent=Object.keys(log).length+' / '+Object.keys(script.clips).length;
    stationButtons.forEach((button,i)=>{
      button.toggleAttribute('data-new',stations[i].calls.some(key=>log[key]==='found'));
    });
    for(const [i,button] of callButtons.entries()){
      const key=station.calls[i];
      button.setAttribute('aria-pressed',String(index===i));
      button.textContent=(i+1)+' · '+(log[key]?station.titles[i]:'???');
      button.toggleAttribute('data-new',log[key]==='found');
    }
  }
  function stop(){
    if(isPlaying())audio.hush();
    stopHorn?.();
    stopHorn=null;
    controls();
  }
  function choose(i){
    if(stopHorn || isPlaying())stop();
    index=i;
    controls();
    body.replaceChildren();
    if(log[id()]){
      for(const {speaker,text} of script.clips[id()]){
        const line=document.createElement('p'),name=document.createElement('b');
        name.textContent=speaker;
        line.append(name,document.createTextNode(text));
        body.append(line);
      }
    }else{
      const hint=document.createElement('div');
      const needFirst=log[station.calls[0]]!=='heard';
      const clue=!i?station.clue:needFirst?'Listen to the first call or mark it as read to uncover the next clue.':
        'Visit '+stages[station.island-1].name+' again. Wait five seconds '+
        (station.island===1?'in sight of the lighthouse, at the start or across the first gap.':'on the starting platform.');
      hint.innerHTML='<svg aria-hidden="true"><use href="#'+station.icon+'"/></svg><b>Where to tune in</b>';
      hint.append(document.createTextNode(clue));
      body.append(hint);
    }
  }
  function tune(i){
    station=stations[i];
    stationButtons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    $('dial').style.setProperty('--needle',((i+.5)*100/3)+'%');
    choose(log[station.calls[1]]?1:0);
  }
  function markLine(i){
    [...body.children].forEach((p,j)=>p.classList.toggle('speaking',i===j));
  }
  play.onclick=()=>{
    if(isPlaying())return stop();
    stop();
    if(!audio.canSpeak()){
      markHeard(id());
      controls();
      return;
    }
    audio.unlock();
    audio.conversation(id(),complete=>{
      if(complete)markHeard(id());
      markLine(-1);
      controls();
    },markLine);
    controls();
  };
  horn.onclick=()=>{
    if(stopHorn)return stop();
    stop();
    audio.unlock();
    status.textContent='Two short blasts…';
    onHorn();
    stopHorn=ferry(audio,()=>{status.textContent='The ferry answers!';},()=>{
      stopHorn=null;
      controls();
    });
    controls();
  };
  function open(stage,data){
    log=data;
    const current=stations.findIndex(s=>s.island===stage.id);
    const pending=stations.findIndex(s=>s.calls.some(key=>log[key]==='found'));
    const i=pending>=0?pending:Math.max(0,current);
    tune(i);
    dialog.showModal();
    stationButtons[i].focus();
    audio.play('open');
  }
  function close(){
    stop();
    dialog.close();
    audio.play('click');
  }
  back.onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  function move(dx,dy){
    const rows=[[back],stationButtons,callButtons,[play,horn].filter(b=>!b.hidden)].filter(row=>row.length);
    const active=document.activeElement;
    const row=Math.max(0,rows.findIndex(r=>r.includes(active)));
    const col=Math.max(0,rows[row].indexOf(active));
    const next=rows[(row+dy+rows.length)%rows.length];
    // Moving between rows should preserve the current call and its playback.
    const button=dy?next.find(b=>b.getAttribute('aria-pressed')==='true')??next[0]:
      next[(col+dx+next.length)%next.length];
    button.focus();
    if(button.getAttribute('aria-pressed')==='false')button.click();
    audio.play('click');
  }
  function confirm(){
    const active=document.activeElement;
    if(!dialog.contains(active))return;
    if(active.getAttribute('aria-pressed')==='true'){
      if(!play.hidden)play.click();
    }else active.click();
  }
  function keydown(e){
    const k=e.code;
    if(k==='Tab')return;
    e.preventDefault();
    if(k==='ArrowUp'||k==='ArrowDown')move(0,k==='ArrowUp'?-1:1);
    else if(k==='ArrowLeft'||k==='ArrowRight')move(k==='ArrowLeft'?-1:1,0);
    else if(!e.repeat){
      if(k==='KeyR'||k==='Escape')close();
      else if(k==='Enter'||k==='Space')confirm();
    }
  }
  return {open,close,move,confirm,keydown,controls};
}
