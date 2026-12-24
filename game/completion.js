import {clock,courseRecords,duration} from './voyage-log.js';
import {kiteCount} from './collection.js';
import {patchList} from './patches.js';
import {difficulties} from './difficulty.js';

const $=id=>document.getElementById(id);
const points=n=>n.toLocaleString('en-US');
const time=n=>n?clock(n):'—',score=n=>n?points(n):'—';

function fill(id,rows){
  $(id).querySelector('tbody').replaceChildren(...rows.map(row=>{
    const tr=document.createElement('tr');
    row.forEach((value,i)=>{
      const cell=document.createElement(i?'td':'th');
      if(!i)cell.scope='row';
      cell.textContent=value;
      tr.append(cell);
    });
    return tr;
  }));
}

export function createSummary({courses,audio,replay,leave}){
  const front=$('logFront'),records=$('recordPages'),scroll=$('recordScroll');
  const finish=$('finishEnding'),results=$('showResults'),again=$('watchAgain'),more=$('showRecords');
  let data,difficulty,fromRun;
  const tabs=Object.values(difficulties).map(({label},i)=>{
    const tab=document.createElement('button');
    tab.textContent=label;
    tab.onclick=()=>select(i);
    $('recordTabs').append(tab);
    return tab;
  });
  function select(i){
    difficulty=(i+tabs.length)%tabs.length;
    tabs.forEach((tab,j)=>tab.setAttribute('aria-pressed',String(j===difficulty)));
    const group=data[difficulty];
    $('courseRecords').setAttribute('aria-label',group.label+' records');
    fill('courseRecords',group.rows.map(({stage:s,time:t,score:b})=>[
      s.name+(s.act?' · '+s.act:''),time(t),score(b),
    ]));
    scroll.scrollTop=0;
    tabs[difficulty].focus();
    audio.play('click');
  }
  function close(){
    records.hidden=true;
    front.hidden=false;
    more.focus();
    audio.play('click');
  }
  more.onclick=()=>{
    records.hidden=false;
    front.hidden=true;
    select(difficulty);
  };
  $('closeRecords').onclick=close;
  finish.onclick=()=>leave(fromRun?'map':'title');
  results.onclick=()=>leave('won');
  again.onclick=replay;
  function open({prefs,patches,kites,course}){
    fromRun=Boolean(course);
    data=courseRecords(prefs,courses);
    difficulty=Object.keys(difficulties).indexOf(prefs.difficulty);
    front.hidden=false;
    records.hidden=true;
    const full=kites===kiteCount,left=kiteCount-kites;
    $('summary').toggleAttribute('data-full',full);
    $('playTime').textContent=(prefs.partialPlaytime?'≥ ':'')+duration(prefs.playSeconds);
    $('timeNote').hidden=!prefs.partialPlaytime;
    $('allKites').textContent=kites+' / '+kiteCount;
    $('allPatches').textContent=patches+' / '+patchList.length;
    fill('bestTotals',data.map(row=>[row.label,row.count+' / '+courses.length,time(row.time),score(row.score)]));
    $('endingHint').textContent=full?'All 72 kites home · Prismatic Butterfly earned':
      'Find '+left+' more kite'+(left===1?'':'s')+' for the extended ending.';
    finish.textContent=fromRun?'World map':'Title screen';
    results.hidden=!fromRun;
    results.textContent=course?.act?'Act results':'Stage results';
    again.textContent=full?'Replay extended ending':'Replay ending';
    $('logBook').scrollTop=0;
    finish.focus({preventScroll:!document.body.hasAttribute('data-pad')});
  }
  function move(x,y){
    if(!records.hidden){
      if(x)select(difficulty+x);
      if(y){
        const bottom=scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-1;
        if(document.activeElement===$('closeRecords'))tabs[difficulty].focus();
        else if(y>0 && bottom || y<0 && scroll.scrollTop===0)$('closeRecords').focus();
        else scroll.scrollTop+=y*scroll.clientHeight*.72;
      }
      return;
    }
    const items=[finish,results,again,$('endingReward'),more].filter(button=>!button.hidden);
    const index=Math.max(0,items.indexOf(document.activeElement));
    items[(index+x+y+items.length)%items.length].focus();
    audio.play('click');
  }
  function back(){
    if(records.hidden)finish.click();
    else close();
  }
  function confirm(){
    if(!records.hidden)close();
    else if(front.contains(document.activeElement))document.activeElement.click();
    else finish.click();
  }
  function keydown(e){
    const k=e.code;
    // Holding the skip key through the cut must not also leave the log.
    if(e.repeat && (k==='Enter'||k==='Space')){
      e.preventDefault();
      return;
    }
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)){
      e.preventDefault();
      move(Number(k==='ArrowRight')-Number(k==='ArrowLeft'),Number(k==='ArrowDown')-Number(k==='ArrowUp'));
    }else if(k==='Escape'){
      e.preventDefault();
      if(!e.repeat)back();
    }else if((k==='Enter'||k==='Space') && !(e.target instanceof HTMLButtonElement)){
      e.preventDefault();
      confirm();
    }
  }
  return {open,move,confirm,back,keydown};
}
