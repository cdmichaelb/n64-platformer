// In selection order for H / Y. Normal records predate difficulty settings
// and live at the top level of the save.
export const difficulties={
  normal:   {label:'Normal',    speed:1,   records:null},
  hard:     {label:'Hard',      speed:1.2, records:'hardBests'},
  veryHard: {label:'Very Hard', speed:1.4, records:'veryHardBests'},
};

export function savedDifficulty(prefs){
  if(Object.hasOwn(difficulties,prefs.difficulty))return prefs.difficulty;
  return prefs.hard===true?'hard':'normal';
}
