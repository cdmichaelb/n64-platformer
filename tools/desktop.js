import {copyFileSync,existsSync,mkdtempSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {patchList} from '../game/patches.js';
import {buildPages,desktopPage} from './pages.js';

function run(command,args,options={}){
  execFileSync(command,args,{windowsHide:true,stdio:'inherit',...options});
}

function sdkFiles(steam){
  const sdk=process.env.WEBVIEW2_SDK;
  const managed=['Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.Wpf.dll'];
  const loader='WebView2Loader.dll';
  if(sdk)return [...managed.map(name=>join(sdk,'lib/net462',name)),join(sdk,'runtimes/win-x64/native',loader)];
  // Local development only. A Steam depot must use the standalone SDK.
  if(!steam){
    for(const edition of ['Community','Professional','Enterprise']){
      const path=join(process.env.ProgramFiles,'Microsoft Visual Studio/2022',edition,'Common7/IDE/PrivateAssemblies');
      const files=[...managed,loader].map(name=>join(path,name));
      if(files.every(existsSync))return files;
    }
  }
  throw new Error('Set WEBVIEW2_SDK to the extracted Microsoft.Web.WebView2 NuGet directory.');
}

function buildSteam(out){
  const sdk=process.env.STEAMWORKS_SDK,id=process.env.KITEWAKE_APP_ID;
  if(!sdk || !existsSync(join(sdk,'public/steam/steam_api.h')) ||
      !/^[1-9]\d{0,9}$/.test(id) || Number(id)>0xffffffff)
    throw new Error('Set STEAMWORKS_SDK to the Steamworks sdk directory and KITEWAKE_APP_ID to your app ID.');
  const lib=resolve(sdk,'redistributable_bin/win64');
  const temp=mkdtempSync(resolve('output/steam-build-'));
  writeFileSync(join(temp,'achievements.h'),'static const std::set<std::string> allowed = {' +
    patchList.map(p=>JSON.stringify(p.id)).join(',')+'};\n');
  run('cl.exe',['/nologo','/LD','/std:c++17','/O2','/MT','/EHsc','/DKITEWAKE_APP_ID='+id+'u',
    '/I'+resolve(sdk,'public'),'/I'+temp,resolve('desktop/Steam.cpp'),join(lib,'steam_api64.lib'),
    '/link','/OUT:'+join(out,'KitewakeSteam.dll'),'/IMPLIB:'+join(temp,'KitewakeSteam.lib')],{cwd:temp});
  copyFileSync(join(lib,'steam_api64.dll'),join(out,'steam_api64.dll'));
}

export async function buildDesktop(template){
  if(process.platform!=='win32')throw new Error('The desktop build needs Windows x64.');
  const steam=process.argv.includes('--steam'),smoke=process.argv.includes('--smoke');
  if(steam && smoke)throw new Error('Smoke tests always run offline.');
  const files=sdkFiles(steam);
  const out=mkdtempSync(resolve('output/'+(steam?'steam-':smoke?'smoke-':'desktop-')));
  if(steam)buildSteam(out);
  const framework=join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319');
  for(const file of files)copyFileSync(file,join(out,file.split(/[\\/]/).at(-1)));
  const exe=join(out,'Kitewake.exe');
  run(join(framework,'csc.exe'),['/nologo','/target:'+(smoke?'exe':'winexe'),'/platform:x64','/optimize+','/out:'+exe,
    ...['WindowsBase','PresentationCore','PresentationFramework'].map(name=>'/r:'+join(framework,'WPF',name+'.dll')),
    '/win32icon:'+resolve('docs/store/Kitewake.ico'),
    '/r:System.Xaml.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll',...files.slice(0,2).map(file=>'/r:'+file),
    ...(steam?['/define:STEAM']:[]),...(smoke?['/define:SMOKE',resolve('tests/DesktopSmoke.cs')]:[]),
    ...['ProfileFiles.cs','Steam.cs','Kitewake.cs'].map(name=>resolve('desktop',name))]);
  await buildPages(desktopPage(template),join(out,'game'));
  console.log('Windows x64: '+exe);
  if(smoke)run(exe,[],{timeout:90000});
}
