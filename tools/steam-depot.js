// Prepare a SteamPipe preview offline. Never invoke SteamCMD or select a live branch.
import {createHash} from 'node:crypto';
import {copyFileSync,lstatSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const windows=['Kitewake.exe','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.Wpf.dll','WebView2Loader.dll'];
const steam=['KitewakeSteam.dll','steam_api64.dll'];
const linux=[
  'kitewake','LICENSE','LICENSES.chromium.html','version','chrome-sandbox','chrome_crashpad_handler',
  'chrome_100_percent.pak','chrome_200_percent.pak','icudtl.dat','libEGL.so','libGLESv2.so',
  'libffmpeg.so','resources.pak','v8_context_snapshot.bin','locales/en-US.pak',
  'resources/app/main.cjs','resources/app/slots.cjs','resources/app/preload.cjs','resources/app/package.json',
  'resources/app/Kitewake.png',
];
const electronExtras=['libvk_swiftshader.so','libvulkan.so.1','vk_swiftshader_icd.json','snapshot_blob.bin'];
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

function validateId(value,label){
  if(typeof value!=='string' || !/^[1-9]\d{0,9}$/.test(value) || Number(value)>0xffffffff)
    throw new Error('Provide a positive 32-bit decimal '+label+' from Steamworks.');
}

function validateWindows(file,bytes){
  const offset=bytes.length>=64?bytes.readUInt32LE(60):0;
  // The two managed assemblies use AnyCPU. Only the native DLLs and host must be AMD64.
  if(bytes.toString('ascii',0,2)!=='MZ' || offset<64 || offset+94>bytes.length ||
     bytes.readUInt32LE(offset)!==0x4550 ||
     (!file.startsWith('Microsoft.') && bytes.readUInt16LE(offset+4)!==0x8664))
    throw new Error('Expected a Windows x64 build. Check '+file);
  // The smoke test uses a console executable with a hidden game window.
  if(file==='Kitewake.exe' && bytes.readUInt16LE(offset+92)!==2)
    throw new Error('Use a retail Kitewake.exe, not a smoke test.');
}

function validateLinux(bytes,mode){
  if(bytes.length<64 || bytes.readUInt32LE(0)!==0x464c457f || bytes[4]!==2 || bytes[5]!==1 ||
     bytes.readUInt16LE(18)!==62)throw new Error('Expected an ELF x86-64 kitewake executable.');
  if(process.platform!=='win32' && !(mode&0o111))throw new Error('Missing execute permission on kitewake.');
}

// Keep both VDF values and content paths independent of the user's source directory.
// Resolve the web payload from the actual HTML and bundle. Anything else is stale.
function inspect(content,platform,check){
  const win=platform==='windows';
  const game=win?'game/':'resources/app/game/';
  const dirs=new Set(win?['game']:['locales','resources','resources/app','resources/app/game']);
  const files=new Set();
  function visit(relative){
    const path=join(content,relative);
    const info=lstatSync(path);
    if(info.isSymbolicLink())throw new Error('Linked path in build: '+relative);
    if(info.isDirectory()){
      if(relative && !dirs.has(relative))throw new Error('Unexpected directory: '+relative);
      for(const name of readdirSync(path).sort())visit(relative?relative+'/'+name:name);
    }else if(!relative || !info.isFile() || !info.size){
      throw new Error('Expected a nonempty regular file: '+relative);
    }else files.add(relative);
  }
  visit('');
  function requireFile(name){
    if(!files.has(name))throw new Error('Missing build file: '+name);
    return join(content,name);
  }
  const required=new Set(win?windows:linux);
  const steamBuild=win && (!check || steam.some(file=>files.has(file)));
  if(steamBuild)for(const file of steam)required.add(file);
  for(const file of required)requireFile(file);
  if(!win){
    if(JSON.parse(readFileSync(requireFile('resources/app/package.json'),'utf8')).main!=='main.cjs')
      throw new Error('Expected main.cjs as the Electron entry point.');
    for(const name of files)if(electronExtras.includes(name) || /^locales\/[A-Za-z0-9-]+\.pak$/.test(name))
      required.add(name);
  }
  required.add(game+'index.html');
  const html=readFileSync(requireFile(game+'index.html'),'utf8');
  const script=html.match(/<script\b[^>]*\bsrc="\.\/(kitewake-[a-f0-9]{12}\.js)"/)?.[1];
  if(!script)throw new Error('Missing Kitewake module in index.html.');
  required.add(game+script);
  const bundle=readFileSync(requireFile(game+script),'utf8');
  const media=bundle.match(/[a-z][a-z0-9-]*-[a-f0-9]{12}\.(?:mp3|pcm)\b/g);
  if(!media?.some(name=>name.endsWith('.mp3')) || !media.some(name=>name.endsWith('.pcm')))
    throw new Error('The game bundle is missing the split audio bank.');
  for(const name of media){
    requireFile(game+name);
    required.add(game+name);
  }
  for(const name of files)if(!required.has(name))throw new Error('Unexpected file: '+name);
  const records=[];
  for(const name of files){
    const path=join(content,name);
    const bytes=readFileSync(path);
    if(win && !name.startsWith(game)){
      validateWindows(name,bytes);
      if(name==='Kitewake.exe' && bytes.includes('KitewakeSteam.dll')!==steamBuild)
        throw new Error('Steam DLLs and Kitewake.exe disagree. Rebuild with npm run desktop:steam.');
    }
    if(name==='kitewake')validateLinux(bytes,lstatSync(path).mode);
    const sha256=digest(bytes);
    if(name.startsWith(game) && name!==game+'index.html' && !name.includes('-'+sha256.slice(0,12)+'.'))
      throw new Error('Content hash mismatch: '+name);
    records.push({name,bytes:bytes.length,sha256});
  }
  return {platform,steamBuild,files:records};
}

function writeScripts(dir,appId,depotId,manifest){
  const depot='depot_build_'+depotId+'.vdf';
  const app='app_build_'+appId+'.vdf';
  const label=manifest.steamBuild?'Windows x64 preview':'Linux x64 experimental local-only preview';
  // Explicit, nonrecursive mappings keep files added after validation out of the depot.
  const mappings=manifest.files.map(({name})=>{
    const folder=name.slice(0,name.lastIndexOf('/')+1)||'.';
    return '  "FileMapping"\n  {\n    "LocalPath" "'+name+'"\n    "DepotPath" "'+folder+'"\n    "Recursive" "0"\n  }';
  });
  writeFileSync(join(dir,depot),['"DepotBuild"','{','  "DepotID" "'+depotId+'"',...mappings,'}',''].join('\n'));
  writeFileSync(join(dir,app),[
    '"AppBuild"','{','  "AppID" "'+appId+'"','  "Desc" "Kitewake '+label+'"','  "Preview" "1"',
    '  "ContentRoot" "content"','  "BuildOutput" "cache"','  "Depots"','  {',
    '    "'+depotId+'" "'+depot+'"','  }','}','',
  ].join('\n'));
  return join(dir,app);
}

export function prepareDepot({platform,content,appId,depotId,check=false},output=resolve('output')){
  if(!['windows','linux'].includes(platform))throw new Error('Specify --platform windows or --platform linux.');
  if(!content)throw new Error('Specify --content pointing to a packaged build directory.');
  if(!check || appId!==undefined)validateId(appId,'App ID');
  if(!check || depotId!==undefined)validateId(depotId,'Depot ID');
  const manifest=inspect(resolve(content),platform,check);
  if(check)return manifest;
  const root=resolve(output);
  if((root+sep).startsWith(resolve(content)+sep))throw new Error('Keep SteamPipe output outside the source build.');
  mkdirSync(root,{recursive:true});
  const dir=mkdtempSync(join(root,'steampipe-'+platform+'-'));
  mkdirSync(join(dir,'cache'));
  for(const {name,sha256} of manifest.files){
    const target=join(dir,'content',name);
    mkdirSync(dirname(target),{recursive:true});
    copyFileSync(join(content,name),target);
    if(digest(readFileSync(target))!==sha256)throw new Error('Source changed while staging: '+name);
  }
  writeFileSync(join(dir,'manifest.json'),JSON.stringify({appId,depotId,preview:true,...manifest},null,2)+'\n');
  const script=writeScripts(dir,appId,depotId,manifest);
  return {...manifest,script};
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const {values}=parseArgs({options:{
      platform:{type:'string'},content:{type:'string'},check:{type:'boolean'},
      'app-id':{type:'string'},'depot-id':{type:'string'},
    }});
    const result=prepareDepot({
      platform:values.platform,content:values.content,check:values.check,
      appId:values['app-id']??process.env.KITEWAKE_APP_ID,depotId:values['depot-id']??process.env.KITEWAKE_DEPOT_ID,
    });
    const label=result.platform==='linux'?'Experimental Linux x64, local only':
      result.steamBuild?'Windows x64 with Steam DLLs':'Windows x64, local only';
    console.log(label+' — '+result.files.length+' files checked.');
    if(result.script)console.log('Preview only. No upload. Script: '+result.script);
  }catch(error){
    console.error(error.message);
    process.exitCode=1;
  }
}
