// Steamworks Bulk Import/Export. Render the existing in-game patch artwork
// at the partner icon size, keeping the CSV and the API allowlist in sync.
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import {patchList} from '../game/patches.js';
import {patchArt} from '../game/patch-art.js';

const id=process.env.KITEWAKE_APP_ID||'kitewake';
if(id!=='kitewake' && !/^[1-9]\d{0,9}$/.test(id))throw new Error('Invalid KITEWAKE_APP_ID');
const out='output/steam-assets/';
mkdirSync(out,{recursive:true});
const definitions=[['api_name','setid','permission','spoiler','archived','progress_stat_name','progress_stat_min','progress_stat_max']];
const text=[['api_name','field','english']];
function csv(rows){
  return rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage();
  for(const patch of patchList){
    const {id,name,goal,clue}=patch;
    definitions.push([id,'','Client',Boolean(clue),false,'','','']);
    text.push([id,'name',name],[id,'description',goal]);
    const icons=await page.evaluate(async art=>{
      const image=new Image();
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art);
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      const context=canvas.getContext('2d');
      return [false,true].map(locked=>{
        context.filter=locked?'grayscale(1) brightness(.72)':'none';
        context.fillStyle='#143353';
        context.fillRect(0,0,256,256);
        context.drawImage(image,8,8,240,240);
        return canvas.toDataURL().split(',')[1];
      });
    },patchArt(patch));
    for(const [i,suffix] of ['ACHIEVED','UNACHIEVED'].entries()){
      const bytes=Buffer.from(icons[i],'base64');
      if(bytes.length<2000 || bytes.readUInt32BE(16)!==256 || bytes.readUInt32BE(20)!==256)
        throw new Error('Bad icon for '+id);
      writeFileSync(out+id+'_'+suffix+'.png',bytes);
    }
  }
  writeFileSync(out+id+'-achievements-definitions.csv',csv(definitions));
  writeFileSync(out+id+'-achievements-localization.csv',csv(text));
  console.log(patchList.length+' achievements, English text and '+patchList.length*2+' icons in '+out);
}finally{await browser.close();}
