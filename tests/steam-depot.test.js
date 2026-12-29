import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,unlinkSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {prepareDepot} from '../tools/steam-depot.js';

// Synthetic headers let the packaging checks run on any OS without Valve binaries.
function pe(steam=false,subsystem=2){
  const bytes=Buffer.alloc(256);
  bytes.write('MZ');
  bytes.writeUInt32LE(64,60);
  bytes.write('PE',64);
  bytes.writeUInt16LE(0x8664,68);
  bytes.writeUInt16LE(subsystem,156);
  if(steam)bytes.write('KitewakeSteam.dll',192);
  return bytes;
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function fixture(t,platform='windows',steam=true){
  const root=mkdtempSync(join(tmpdir(),'kitewake depot '));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const content=join(root,'source build'),out=join(root,'output');
  const file=name=>join(content,name);
  function put(name,data='fixture'){
    mkdirSync(dirname(file(name)),{recursive:true});
    writeFileSync(file(name),data,{mode:0o755});
  }
  const game=platform==='windows'?'game/':'resources/app/game/';
  function asset(name,ext,bytes){
    const filename=name+'-'+hash(bytes).slice(0,12)+'.'+ext;
    put(game+filename,bytes);
    return filename;
  }
  const track=asset('score','mp3','music'),impulse=asset('ir-bay','pcm','impulse');
  const bundle=asset('kitewake','js',JSON.stringify([track,impulse]));
  put(game+'index.html','<script type="module" src="./'+bundle+'"></script>');
  if(platform==='windows'){
    put('Kitewake.exe',pe(steam));
    for(const name of ['Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.Wpf.dll','WebView2Loader.dll'])
      put(name,pe());
    if(steam)for(const name of ['KitewakeSteam.dll','steam_api64.dll'])put(name,pe());
  }else{
    const elf=Buffer.alloc(64);
    elf.set([0x7f,0x45,0x4c,0x46,2,1]);
    elf.writeUInt16LE(62,18);
    put('kitewake',elf);
    for(const name of ['LICENSE','LICENSES.chromium.html','version','chrome-sandbox','chrome_crashpad_handler',
      'chrome_100_percent.pak','chrome_200_percent.pak','icudtl.dat','libEGL.so','libGLESv2.so',
      'libffmpeg.so','resources.pak','v8_context_snapshot.bin','locales/en-US.pak','locales/zh-CN.pak',
      'libvk_swiftshader.so','libvulkan.so.1','vk_swiftshader_icd.json','snapshot_blob.bin',
      'resources/app/main.cjs','resources/app/preload.cjs','resources/app/slots.cjs','resources/app/Kitewake.png'])put(name);
    put('resources/app/package.json','{"main":"main.cjs"}');
  }
  const options={platform,content,appId:'1000',depotId:'1001'};
  return {root,options,out,file,put,track,run:overrides=>prepareDepot({...options,...overrides},out)};
}

test('Windows preview uses isolated content, exact file mappings and verifiable hashes',t=>{
  const {run,put}=fixture(t);
  const result=run();
  const dir=dirname(result.script);
  const app=readFileSync(result.script,'utf8'),depot=readFileSync(join(dir,'depot_build_1001.vdf'),'utf8');
  assert.match(app,/"AppID" "1000"/);
  assert.match(app,/"Preview" "1"/);
  assert.match(app,/"1001" "depot_build_1001\.vdf"/);
  assert.match(app,/"ContentRoot" "content"/);
  assert.match(app,/"BuildOutput" "cache"/);
  assert.doesNotMatch(app+depot,/SetLive|[?*]|source build|password|steam_appid|manifest\.json/i);
  assert.match(depot,/"DepotID" "1001"/);
  assert.match(depot,/"LocalPath" "game\/index.html"\s+"DepotPath" "game\/"/);
  const manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
  assert.equal(manifest.preview,true);
  assert.equal(manifest.steamBuild,true);
  assert.deepEqual(manifest.files.map(f=>f.name),[...depot.matchAll(/"LocalPath" "([^"]+)"/g)].map(m=>m[1]));
  assert.equal(manifest.files.length,10);
  put('Kitewake.exe',pe(false));
  for(const {name,sha256} of manifest.files)assert.equal(hash(readFileSync(join(dir,'content',name))),sha256);
  put('Kitewake.exe',pe(true));
  assert.notEqual(run().script,result.script);
});

test('local Windows check is read-only and cannot stage a guest build',t=>{
  const {run,out,put}=fixture(t,'windows',false);
  assert.equal(run({check:true,appId:undefined,depotId:undefined}).steamBuild,false);
  assert.throws(()=>run(),/KitewakeSteam.dll/);
  put('KitewakeSteam.dll',pe());
  assert.throws(()=>run({check:true}),/steam_api64.dll/);
  put('steam_api64.dll',pe());
  assert.throws(()=>run(),/disagree/);
  put('Kitewake.exe',pe(true,3));
  assert.throws(()=>run(),/smoke test/);
  put('Kitewake.exe',pe(true));
  put('WebView2Loader.dll','incorrect architecture');
  assert.throws(()=>run(),/Windows x64/);
  assert.equal(existsSync(out),false);
});

test('unknown platform, malformed IDs and overlapping destination fail before staging',t=>{
  const {run,options,out}=fixture(t);
  assert.throws(()=>run({platform:'other'}),/platform/);
  for(const value of [undefined,'','0','-1','01','123.5','4294967296','x" "SetLive" "beta','1\n']){
    assert.throws(()=>run({appId:value}),/App ID/);
    assert.throws(()=>run({depotId:value}),/Depot ID/);
  }
  assert.throws(()=>prepareDepot(options,join(options.content,'cache')),/outside/);
  assert.equal(existsSync(out),false);
});

test('credentials, debug files, foreign or damaged assets never enter the preview',t=>{
  const {out,run,file,put,track}=fixture(t);
  for(const name of ['steam_appid.txt','config.vdf','.env','Kitewake.pdb','game/preload.cjs',
    'game/score-0123456789ab.mp3','game/index.html.bak','game/Steam_AppId.txt']){
    put(name);
    assert.throws(()=>run(),/Unexpected file/);
    unlinkSync(file(name));
  }
  put('game/'+track,'modified');
  assert.throws(()=>run(),/hash mismatch/);
  unlinkSync(file('game/'+track));
  assert.throws(()=>run(),/Missing build file/);
  assert.equal(existsSync(out),false);
});

test('reject directory links even if the target looks like a valid package',t=>{
  const {root,run,options}=fixture(t);
  const link=join(root,'alias');
  try{
    symlinkSync(options.content,link,process.platform==='win32'?'junction':'dir');
  }catch(error){
    if(error.code!=='EPERM')throw error;
    // Restricted Windows sessions can inspect junctions but cannot create them.
    t.diagnostic('Simulating a linked directory because the OS denied junction creation.');
    mkdirSync(link);
    t.mock.method(Object.getPrototypeOf(lstatSync(link)),'isSymbolicLink',()=>true,{times:1});
  }
  assert.throws(()=>run({content:link}),/Linked path/);
});

test('Linux x64 preview stays explicitly experimental and local-only',t=>{
  const {run,put}=fixture(t,'linux');
  const result=run();
  assert.equal(result.steamBuild,false);
  const app=readFileSync(result.script,'utf8');
  assert.match(app,/experimental local-only/);
  assert.match(app,/"Preview" "1"/);
  const depot=readFileSync(join(dirname(result.script),'depot_build_1001.vdf'),'utf8');
  assert.match(depot,/"LocalPath" "resources\/app\/game\/index.html"\s+"DepotPath" "resources\/app\/game\/"/);
  put('resources/default_app.asar');
  assert.throws(()=>run(),/Unexpected file/);
  put('resources/app/package.json','{"main":"other.cjs"}');
  assert.throws(()=>run(),/main.cjs/);
});

test('CLI uses numeric environment IDs, rejects upload flags, and requires a Linux executable',t=>{
  const {root,options,put}=fixture(t,'linux');
  const tool=fileURLToPath(new URL('../tools/steam-depot.js',import.meta.url));
  const cli=(...args)=>spawnSync(process.execPath,[tool,'--platform','linux','--content',options.content,...args],
    {cwd:root,encoding:'utf8',env:{...process.env,KITEWAKE_APP_ID:'2000',KITEWAKE_DEPOT_ID:'2001'}});
  const result=cli();
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/app_build_2000.vdf/);
  assert.notEqual(cli('--upload').status,0);
  put('kitewake',pe());
  assert.match(cli('--check').stderr,/ELF x86-64/);
});
