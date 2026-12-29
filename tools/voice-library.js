// Run node tools/voice-library.js after rebuilding the dialogue banks.
// The resulting HTML plays offline and keeps every take sample-exact.
import assert from 'node:assert/strict';
import {readFileSync, mkdirSync, createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {Dispatch} from '../game/dispatch.js';
import {stations} from '../game/radio.js';
import {patchById} from '../game/patches.js';
import {dialogue} from '../game/ending-music.js';

const read=path=>readFileSync(path,'utf8');
const keys=['bay','hollow','neon','frost','cinder','desert','jungle','cake',
  'haunt','orbit','ridge','lantern','reef','clock','dragon','picnic'];
const islands=await Promise.all(keys.map(async key=>{
  const module=await import('../game/'+(key==='bay'?'':key+'-')+'stage.js');
  return module[key].name;
}));
const categories={radio:'Secret radio',patch:'Patch reactions',mode:'Gale Mode',ending:'Ending'};
const titles={finishbay:'Finish',finishhollow:'Finish',sea:'First splash',pond:'First splash',tide:'Second splash',
  again:'Another fall',back:'Backtracking',reverse:'Backtracking',flag:'Checkpoint',clean:'Clean sweep',
  haul:'Full haul',win:'Finish',perfect:'Perfect collection',pair:'Double lift',triple:'Triple lift',
  quad:'Quadruple lift',five:'Five lifts',six:'Six lifts',chain:'Lift chain',long:'Long lift chain',
  zone:'Change of scenery',home:'Homecoming',festival:'Kite Festival'};
const title=key=>titles[key]||key[0].toUpperCase()+key.slice(1);
function stageCue(key){
  const prefix=keys.find(k=>key.startsWith(k));
  const id=keys.indexOf(prefix)+1;
  const stages=id?[id]:key.startsWith('voyage')?[11,12,13,14,15,16]:
    ['spring','sea','tide','finishBay'].includes(key)?[1]:
    ['branch','mushroom','bloom','chain','pond','finishHollow'].includes(key)?[2]:[1,2];
  const suffix=key.slice(prefix?.length??(key.startsWith('voyage')?6:0));
  const place=stages.length===1?islands[stages[0]-1]:'Islands '+stages[0]+'–'+stages.at(-1);
  return {key,place,title:suffix?title(suffix.toLowerCase()):'Opening',tags:stages.map(String)};
}

const groups=[],lines=[],audio=[];
const rate=24000;
for(const bank of ['dispatch','voyage','secrets']){
  const index=JSON.parse(read('bank/'+bank+'.json')),pcm=readFileSync('bank/'+bank+'.pcm');
  assert.equal(index.rate,rate);
  let cursor=0;
  function add(clip,role,parent=null,gap=0){
    const {offset,frames,text,speaker=role==='Reply'?'Pip':'Gale'}=clip;
    assert.equal(offset,cursor,bank+' at '+text);
    cursor+=frames;
    audio.push(pcm.subarray(2*offset,2*cursor));
    return lines.push({group:groups.length-1,parent,role,speaker,frames,text,gap})-1;
  }
  if(bank!=='secrets'){
    for(const [key,calls] of Object.entries(index.clips)){
      groups.push(stageCue(key));
      for(const call of calls){
        // Use the game's timing without its random variation or skipped replies.
        const d=new Dispatch(()=>.5);
        d.lastEnd=0;
        d.planReply(key,call,0);
        const a=add(call,'Call'),pause=d.reply.due+.055;
        for(const reply of call.replies){
          const b=add(reply,'Reply',a,pause);
          d.planComeback(reply,0);
          for(const last of reply.comebacks)add(last,'Comeback',b,d.reply.due+.055);
        }
      }
    }
  }else{
    for(const [section,tag] of Object.entries({clips:'radio',reactions:'patch',commentary:'mode',ending:'ending'})){
      for(const [key,clips] of Object.entries(index[section])){
        const station=stations.find(s=>s.calls.includes(key));
        const name=station?.titles[station.calls.indexOf(key)]??patchById.get(key)?.name??title(key);
        const place=categories[tag]+(station?' · '+islands[station.island-1]:'');
        groups.push({key,place,title:name,tags:station?[tag,String(station.island)]:[tag]});
        let parent=null;
        for(const [i,clip] of clips.entries()){
          if(tag==='mode'){add(clip,'Solo');continue;}
          const start=c=>dialogue.find(d=>d.clip.offset===c.offset).start;
          const gap=tag==='ending'&&i?start(clip)-start(clips[i-1])-clips[i-1].frames/rate:.335;
          parent=add(clip,'Line '+(i+1),parent,Math.max(0,gap));
        }
      }
    }
  }
  assert.equal(cursor*2,pcm.length,bank+' coverage');
}

const game=read('game/index.html');
const logo=game.match(/<h1 aria-label="Kitewake">\s*(<svg[\s\S]*?<\/svg>)/)[1].replace('WORLD MAP','RADIO');
const fox=game.match(/<svg class="fox"[^>]*>([\s\S]*?)<\/svg>/)[1];
const art=[...game.matchAll(/<linearGradient id="(?:ice|sun)"[^>]*>.*?<\/linearGradient>|<symbol id="(?:receiver|play)"[\s\S]*?<\/symbol>/g)]
  .map(m=>m[0]).join('')+'<symbol id="fox" viewBox="0 0 40 36">'+fox+'</symbol>';
const font=(name,weight)=>readFileSync('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+weight+'-normal.woff2').toString('base64');
const notices=['fredoka','nunito'].map(name=>read('node_modules/@fontsource/'+name+'/LICENSE')).join('\n');
const template=read('tools/voice-library.html').replace('FREDOKA',font('fredoka',700)).replace('NUNITO',font('nunito',800))
  .replace('<!--LOGO-->',()=>logo).replace('<!--ART-->',()=>art).replace('<!--LICENSES-->',()=>notices)
  .replace('/*DATA*/',()=>JSON.stringify({rate,islands,categories,groups,lines}).replaceAll('<','\\u003c'));
function* page(){
  const [head,tail]=template.split('<!--AUDIO-->');
  yield head;
  // Keep audio out of the JavaScript parser. Decode only the current selection.
  for(const [i,pcm] of audio.entries())yield '<script type="application/octet-stream" id="pcm'+i+'">'+pcm.toString('base64')+'</script>\n';
  yield tail;
}
mkdirSync('output',{recursive:true});
const output='output/Kitewake-Radio.html';
await pipeline(page(),createWriteStream(output));
console.log(output+' · '+lines.length+' recordings in '+groups.length+' groups');
