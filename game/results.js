import {COIN_POINTS,KITE_POINTS} from './run.js';
import {clock} from './voyage-log.js';

const $=id=>document.getElementById(id);
const stagger=160,duration=460,settle=2*stagger+duration;

export function createResults(points){
  const panel=$('victory'),columns=[$('coinPoints'),$('kitePoints'),$('timePoints')];
  let amounts,start;

  // The bell saves everything immediately. Wait for the results panel to
  // open before starting the tally, even when the ending plays in between.
  function prepare(run,{high,record,time,score,patches,newKites,festival}){
    $('coinTally').textContent=run.rings+' / '+run.stage.rings.length;
    $('kiteTally').textContent=run.kites+' / 3';
    $('deposit').textContent='+'+points.format(run.rings);
    $('resultWardrobe').toggleAttribute('data-earned',run.rings>0);
    $('resultPatches').toggleAttribute('data-earned',patches>0);
    $('highScore').toggleAttribute('data-new',high);
    $('record').toggleAttribute('data-new',record);
    if(run.cheats.used){
      amounts=null;
      $('record').textContent='Cheats used · No time, score or ghost saved';
      $('highScore').textContent=$('totalScore').textContent='';
      for(const column of columns)column.textContent='';
    }else{
      amounts=[run.rings*COIN_POINTS,run.kites*KITE_POINTS,run.timeBonus];
      $('highScore').textContent=high?'New high score!':'High score  '+points.format(score);
      $('record').textContent=clock(run.elapsed)+(record?'  ·  New best!':'  ·  Best '+clock(time));
    }
    const reward=festival?'Kite Festival':newKites?newKites+' new kite'+(newKites>1?'s':''):'';
    $('mapReward').textContent=reward?' · '+reward:'';
    $('mapReward').toggleAttribute('data-earned',newKites>0);
  }

  function show(reduced){
    panel.scrollTop=0;
    panel.toggleAttribute('data-animate',!reduced);
    panel.style.setProperty('--tally-time',(amounts?settle:0)+'ms');
    panel.toggleAttribute('data-counting',!!amounts && !reduced);
    start=amounts && !reduced?performance.now():null;
    if(amounts)paint(reduced?settle:0);
  }

  function paint(elapsed){
    // Sum the visible awards so the score always matches, even mid-count.
    let total=0;
    for(const [i,amount] of amounts.entries()){
      const t=Math.max(0,Math.min(1,(elapsed-i*stagger)/duration));
      const value=Math.round(amount*t*(2-t));
      columns[i].textContent='+'+points.format(value);
      total+=value;
    }
    $('totalScore').textContent=points.format(total);
  }

  function draw(){
    if(start===null)return;
    const elapsed=performance.now()-start;
    paint(elapsed);
    if(elapsed>=settle){
      start=null;
      panel.removeAttribute('data-counting');
    }
  }

  return {prepare,show,draw};
}
