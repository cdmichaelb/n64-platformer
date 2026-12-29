'use strict';
const fs=require('node:fs');
const path=require('node:path');

// The renderer can never select an account or choose a filesystem path.
const slots=new Map([
  ['kitewake.1','progress.json'],['kitewake.1.backup','backup.json'],
  ['kitewake.1.previous','previous.json'],['settings','settings.json'],
]);
const limit=1024*1024;

function read(file){
  try{
    const meta=fs.lstatSync(file);
    if(!meta.isFile())throw new Error('Expected a regular profile file');
    if(meta.size>limit)return '!oversize';
    return fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
  }catch(error){
    if(error.code==='ENOENT')return null;
    throw error;
  }
}
function atomicWrite(file,text){
  if(typeof text!=='string'||!text||Buffer.byteLength(text)>limit)throw new Error('Invalid save size');
  if(read(file)===text)return;
  const dir=path.dirname(file);
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const tmp=file+'.tmp';
  // Only one instance uses this profile. Remove abandoned writes, never
  // follow an existing staging link or overwrite the last good save in place.
  fs.rmSync(tmp,{force:true});
  fs.writeFileSync(tmp,text,{mode:0o600,flag:'wx',flush:true});
  fs.renameSync(tmp,file);
  if(process.platform==='linux'){
    const fd=fs.openSync(dir,'r');
    try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  }
}
function profileFiles(root){
  const dir=path.join(root,'Profiles','guest');
  return (op,key,value)=>{
    if(!slots.has(key))throw new Error('Unknown save slot');
    const file=path.join(dir,slots.get(key));
    if(op==='read')return read(file);
    if(op==='write')return atomicWrite(file,value);
    if(op==='remove' && (key==='kitewake.1.backup'||key==='kitewake.1.previous'))
      return fs.rmSync(file,{force:true});
    throw new Error('Invalid save operation');
  };
}

function handheld(env,product){
  return env.SteamDeck==='1'||/^(Jupiter|Galileo)$/.test(product.trim());
}
function gameAsset(url){
  // Every packaged asset is a flat, content-addressed file.
  const match=/^kitewake:\/\/local\/(index\.html|[a-zA-Z0-9_-]+-[a-f0-9]{12}\.(?:js|mp3|pcm))$/.exec(url);
  return match?.[1];
}
module.exports={profileFiles,atomicWrite,read,handheld,gameAsset};
