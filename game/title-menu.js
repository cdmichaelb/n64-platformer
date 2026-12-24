import {focusItem,navigate} from './menu-nav.js';
import {continueTarget,completed} from './progress.js';
import {kiteCount} from './collection.js';

const $=id=>document.getElementById(id);
const extras=$('extras'),start=$('startGame'),resume=$('continueGame');
const rows=[[resume],[start],[$('titleExtras'),$('titleSettings')],[$('titleCredits'),$('quitGame')]];
const bonusButtons=[...extras.querySelectorAll('button')];
function bonusRows(){
  // In short landscape windows Extras has two columns.
  const groups=[];
  for(const button of bonusButtons){
    if(button.hidden)continue;
    const row=groups.at(-1);
    if(row && Math.abs(row[0].offsetTop-button.offsetTop)<button.offsetHeight/2)row.push(button);
    else groups.push([button]);
  }
  return groups;
}

export function createTitleMenu({prefs,courses,audio,begin,intro,ending,credits,quit}){
  let target;
  function update(kites){
    target=continueTarget(prefs,courses);
    resume.hidden=!target;
    start.classList.toggle('action',!target);
    start.querySelector('use').setAttribute('href',target?'#foldedMap':'#play');
    start.querySelector('span').textContent=target?'World map':'Start';
    if(target){
      $('continueCourse').textContent='Stage '+target.id+' · '+target.name+(target.act?' · Act '+target.act:'');
    }
    $('replayEnding').hidden=!completed(prefs);
    $('replayEnding').querySelector('span').textContent=kites===kiteCount?'Extended Ending':'Replay Ending';
    return target?resume:start;
  }
  resume.onclick=()=>{if(target)begin(target);};
  $('titleExtras').onclick=()=>{
    audio.unlock();
    audio.play('open');
    extras.showModal();
    focusItem($('replayIntro'));
  };
  function back(){
    extras.close();
    audio.play('click');
  }
  $('closeExtras').onclick=back;
  extras.oncancel=e=>{e.preventDefault();back();};
  $('replayIntro').onclick=()=>{extras.close();intro();};
  $('replayEnding').onclick=()=>{extras.close();ending();};
  $('titleCredits').onclick=credits;
  $('quitGame').onclick=quit;

  function move(input){
    const {confirm,x,y,menu}=input;
    if(extras.open){
      if(input.back || menu)return back();
      navigate(bonusRows(),$('replayIntro'),input,true);
    }else{
      const primary=target?resume:start;
      if(menu)return primary.click();
      // Sound sits outside the grid. Reach it sideways from either full-width row.
      const active=document.activeElement;
      if(active===$('sound') && y)return focusItem(primary);
      if(active===$('sound') || (x && (active===start || active===resume || !$('titleActions').contains(active)))){
        navigate([[active===start?start:primary,$('sound')]],primary,input);
      }else navigate(rows,primary,input,true);
    }
    if(!confirm && (x || y)){audio.unlock();audio.play('click');}
  }
  function keydown(e){
    const k=e.code;
    const x=Number(k==='ArrowRight')-Number(k==='ArrowLeft');
    const y=Number(k==='ArrowDown')-Number(k==='ArrowUp');
    const confirm=k==='Enter'||k==='Space';
    const back=extras.open && k==='Escape';
    if(!confirm && !x && !y && !back)return;
    e.preventDefault();
    if(!e.repeat)move({x,y,confirm,back});
  }
  return {update,move,keydown};
}
