import {copyFileSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildPages,desktopPage} from './pages.js';
import {prepareDepot} from './steam-depot.js';

export async function buildDeck(template){
  const parent=mkdtempSync(resolve('output/deck-'));
  const app=join(parent,'app');
  const {version}=JSON.parse(readFileSync('package.json','utf8'));
  await buildPages(desktopPage(template),join(app,'game'));
  for(const file of ['main.cjs','preload.cjs','slots.cjs'])
    copyFileSync(join('desktop/linux',file),join(app,file));
  copyFileSync('docs/store/Kitewake.png',join(app,'Kitewake.png'));
  writeFileSync(join(app,'package.json'),JSON.stringify({name:'kitewake',productName:'Kitewake',version,main:'main.cjs'})+'\n');
  const python=process.platform==='win32'?'python':'python3';
  const run=(...args)=>execFileSync(python,['tools/linux.py',app,...args],{stdio:'inherit',windowsHide:true});
  if(process.argv.includes('--linux')){
    run('package');
    const content=join(parent,'linux-x64');
    const manifest=prepareDepot({content,platform:'linux',check:true});
    console.log('Linux x64 depot check passed for '+manifest.files.length+' files.');
    run('archive');
  }else run('preview');
  console.log('Desktop app: '+app);
}
