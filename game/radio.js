// The first call belongs to a find. The second belongs to a later visit.
// Store each signal as soon as it arrives, but only mark it heard at the
// end of the last line. Unfinished calls can also be picked up at home.
export const stations=[
  {island:1,icon:'palm',calls:['brass','ferry'],titles:['Teeth marks','Coming home'],
    clue:'Jump above the coins on the first wooden pier in Bellwind Bay.'},
  {island:4,icon:'snowflake',kite:10,calls:['snow','pocket'],titles:['First Snow','The little pocket'],
    clue:'Catch the First Snow kite above the first spring in Frostbell Pass.'},
  {island:8,icon:'cake',kite:23,calls:['wish','slice'],titles:['Make a wish','Two forks'],
    clue:'Catch Wish Cake, the second kite in Confetti Cake.'},
];
export const foghorn={x:26.8,y:3.85};

export function loadRadio(prefs,collected){
  const log={};
  for(const {kite,calls:[first,last]} of stations){
    const known=id=>['found','heard'].includes(prefs.radio?.[id]);
    if(kite?collected.has(kite):known(first)){
      log[first]=prefs.radio?.[first]==='heard'?'heard':'found';
      if(log[first]==='heard' && known(last))log[last]=prefs.radio[last];
    }
  }
  return log;
}

export function listenForRadio(stage,log,receive){
  const station=stations.find(s=>s.island===stage.id);
  if(!station)return;
  const [first,last]=station.calls;
  const id=log[first]==='heard'?last:first;
  if(log[id]==='heard')return;
  let offered=false;
  function offer(){
    if(offered || log[id]==='heard')return;
    offered=true;
    const fresh=!log[id];
    log[id]='found';
    receive(id,fresh);
  }
  return {
    get showHorn(){return stage.id===1 && !log.brass;},
    catchKite(kite){
      if(id===first && kite===station.kite)offer();
    },
    tick(run){
      const {player:p,idleSeconds,wait}=run;
      if(p.won || wait>0 || log[id]==='heard')return;
      if(idleSeconds===0)offered=false;
      if(this.showHorn && Math.abs(p.x-foghorn.x)<.82 && Math.abs(p.y+.85-foghorn.y)<1.04){
        offer();
        return;
      }
      // The lighthouse is visible from the start and the bank opposite.
      // All three return visits can be heard before the race clock starts.
      const here=p.floor===stage.spans[0] || (stage.id===1 && p.x>=11 && p.x<=22);
      if(idleSeconds>=5 && (log[id] || (id===last && here)))offer();
    },
  };
}
