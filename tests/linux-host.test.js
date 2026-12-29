import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {profileFiles,gameAsset,handheld} from '../desktop/linux/slots.cjs';
import {desktopProfile} from '../desktop/profile.js';
import {createProfileStore,profileKey,decodeProfile} from '../game/profile-store.js';

function fixture(t){
  const root=mkdtempSync(join(tmpdir(),'Kitewake-profile-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const call=profileFiles(root);
  const open=()=>createProfileStore(()=>adapter);
  const adapter=desktopProfile({
    Read:key=>call('read',key),Write:(key,data)=>call('write',key,data),Remove:key=>call('remove',key),
  });
  return {call,open,dir:join(root,'Profiles','guest')};
}

test('Linux guest save recovers from truncated progress and stale staging files',t=>{
  const {call,open,dir}=fixture(t);
  const run=open();
  assert.deepEqual(run.load(),{});
  const progress={best:22,continueAt:{id:2}};
  const settings={graphics:{resolution:'low'}};
  const profile={...progress,...settings};
  assert.ok(run.save(profile));
  const file=join(dir,'progress.json');
  assert.deepEqual(decodeProfile(readFileSync(file,'utf8')),progress);
  assert.deepEqual(decodeProfile(call('read','settings')),settings);
  writeFileSync(file+'.tmp','interrupted');
  writeFileSync(file,'broken');
  const next=open();
  assert.deepEqual(next.load(),profile);
  assert.equal(next.status,'recovered');
  assert.equal(existsSync(file+'.tmp'),false);
  assert.deepEqual(decodeProfile(readFileSync(file,'utf8')),progress);
  assert.ok(next.save({...profile,best:21}));
  assert.deepEqual(decodeProfile(call('read',profileKey+'.previous')),profile);
});

test('Linux host rejects unknown file operations, oversized writes and primary deletion',t=>{
  const {call,dir}=fixture(t);
  for(const slot of ['../../settings','constructor','__proto__','progress.json',null,[]]){
    assert.throws(()=>call('write',slot,'test'));
    assert.throws(()=>call('read',slot));
  }
  call('write',profileKey,'original');
  assert.throws(()=>call('write',profileKey,''));
  assert.throws(()=>call('write',profileKey,'é'.repeat(524289)));
  assert.throws(()=>call('remove',profileKey));
  assert.throws(()=>call('rename',profileKey));
  assert.equal(call('read',profileKey),'original');
  writeFileSync(join(dir,'progress.json'),Buffer.alloc(1048577));
  assert.equal(call('read',profileKey),'!oversize');
  call('write',profileKey+'.backup','ok');
  call('remove',profileKey+'.backup');
  assert.equal(call('read',profileKey+'.backup'),null);
});

test('Linux local protocol accepts only the game document and hashed assets',()=>{
  const base='kitewake://local/';
  for(const name of ['index.html','ir-bay-123456abcdef.pcm','kitewake-000000123def.js','clock-123456abcabc.mp3'])
    assert.equal(gameAsset(base+name),name);
  for(const uri of ['https://local/index.html','kitewake://other/index.html','file:///etc/passwd',
    ...['../app','index.html?debug=1','music.mp3','other/index.html','%2e%2e%2fmain.cjs','preload.cjs'].map(n=>base+n)])
    assert.equal(gameAsset(uri),undefined);
});

test('Deck detection works without Steam and does not mistake a desktop for a handheld',()=>{
  assert.equal(handheld({SteamDeck:'1'},''),true);
  for(const name of ['Jupiter\n','Galileo'])assert.ok(handheld({},name));
  for(const name of ['','Desktop','Generic handheld'])assert.equal(handheld({SteamDeck:'0'},name),false);
});
