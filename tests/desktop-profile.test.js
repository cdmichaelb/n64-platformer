import test from 'node:test';
import assert from 'node:assert/strict';
import {desktopProfile,achievementSync} from '../desktop/profile.js';
import {createProfileStore,profileKey,encodeProfile,decodeProfile} from '../game/profile-store.js';
import {patchList} from '../game/patches.js';

const backup=profileKey+'.backup',previous=profileKey+'.previous';
const progress={
  best:31,hardBests:{highScores:{1:21000}},difficulty:'hard',introSeen:true,
  collectedKites:[1,2],wardrobe:{coins:40},continueAt:{id:2},patches:{earned:['flight']},
};
const settings={
  audio:{master:.9,muted:true},graphics:{resolution:'low',shadows:false},
  controls:{keyboard:{jump:['Space']}},deadZone:20,vibration:25,galeTips:false,
  reduced:true,weather:'dynamic',ghostMode:'race',landingShadow:false,
};
const profile={...progress,...settings};

// The native ProfileFiles object exposes just one account's directory.
function files(account='guest',entries=new Map()){
  const path=key=>account+'/'+key;
  return {
    Read:key=>entries.get(path(key))??null,
    Write:(key,raw)=>entries.set(path(key),raw),
    Remove:key=>entries.delete(path(key)),
  };
}
function open(host){
  const adapter=desktopProfile(host);
  return createProfileStore(()=>adapter);
}

test('only account progress travels via Auto-Cloud, retaining local settings on both machines',()=>{
  const pcA=files('123'),pcB=files('123');
  const first=open(pcA);
  first.load();
  assert.ok(first.save(profile));
  assert.deepEqual(decodeProfile(pcA.Read(profileKey)),progress);
  assert.deepEqual(decodeProfile(pcA.Read('settings')),settings);
  assert.deepEqual(decodeProfile(pcA.Read(backup)),profile);
  const other={audio:{master:.4},graphics:{resolution:'high'},deadZone:35};
  pcB.Write('settings',encodeProfile(other));
  pcB.Write(profileKey,pcA.Read(profileKey));
  const second=open(pcB);
  assert.deepEqual(second.load(),{...progress,...other});
  const written=[],write=pcB.Write;
  pcB.Write=(key,raw)=>{written.push(key);write(key,raw);};
  assert.ok(second.save({...progress,...other,best:24}));
  assert.ok(!written.includes('settings'),'Unchanged options need no host write');
  pcA.Write(profileKey,pcB.Read(profileKey));
  assert.deepEqual(open(pcA).load(),{...profile,best:24});
});

test('desktop reads exclude debug flags, Cloud machine settings and local progression edits',()=>{
  const host=files();
  host.Write(profileKey,encodeProfile({...progress,unlockAll:true,codes:['test'],vibration:0}));
  host.Write('settings',encodeProfile({...settings,best:1,unlockAll:true}));
  assert.deepEqual(open(host).load(),profile);
});

test('a corrupt primary restores the latest backup, then the previous generation if needed',()=>{
  const host=files(),session=open(host);
  session.load();
  assert.ok(session.save(profile));
  const updated={...profile,best:26};
  assert.ok(session.save(updated));
  assert.deepEqual(decodeProfile(host.Read(previous)),profile);
  host.Write(profileKey,'{');
  const recovered=open(host);
  assert.deepEqual(recovered.load(),updated);
  assert.equal(recovered.status,'recovered');
  assert.deepEqual(decodeProfile(host.Read(profileKey)),{...progress,best:26});
  host.Write(profileKey,'{}');
  assert.deepEqual(open(host).load(),updated,'A blank file must not be mistaken for an options-only save');
  host.Write(profileKey,'!oversize');
  host.Write(backup,'[]');
  assert.deepEqual(open(host).load(),profile);
  assert.deepEqual(decodeProfile(host.Read(profileKey)),progress);
});

test('damaged local settings recover without rolling back newly synced progress',()=>{
  const host=files('123');
  host.Write(profileKey,encodeProfile({...progress,best:22}));
  host.Write('settings','{');
  host.Write(backup,encodeProfile(profile));
  const session=open(host);
  assert.deepEqual(session.load(),{...profile,best:22});
  assert.ok(session.save({...profile,best:20}));
  assert.deepEqual(decodeProfile(host.Read('settings')),settings);
  assert.deepEqual(decodeProfile(host.Read(profileKey)),{...progress,best:20});
});

test('guest and signed-in profiles keep independent settings, resets and backups',()=>{
  const disk=new Map(),guest=files('guest',disk),player=files('76561190000000001',disk);
  const guestSession=open(guest),playerSession=open(player);
  guestSession.load();
  playerSession.load();
  const local={best:55,graphics:{resolution:'auto'}};
  assert.ok(guestSession.save(local));
  assert.ok(playerSession.save(profile));
  assert.deepEqual(open(guest).load(),local);
  assert.deepEqual(open(player).load(),profile);
  assert.deepEqual(open(files('76561190000000002',disk)).load(),{});
  assert.ok(guestSession.save({introSeen:true},{reset:true}));
  assert.deepEqual(decodeProfile(guest.Read(backup)),{introSeen:true});
  assert.deepEqual(decodeProfile(player.Read(backup)),profile);
  assert.deepEqual(playerSession.load(),profile);
});

for(const failure of ['settings','progress','rollback','silent']){
  test('a failed '+failure+' write can be retried without reloading or losing progress',()=>{
    const host=files(),session=open(host);
    session.load();
    assert.ok(session.save(profile));
    const updated={...profile,best:19,audio:{master:.6}};
    const write=host.Write;
    let failed=false;
    host.Write=(key,raw)=>{
      if(failure==='silent' && key===profileKey)return;
      if(key===(failure==='settings'?'settings':profileKey) || (failed && failure==='rollback')){
        failed=true;
        throw new Error('Disk full');
      }
      write(key,raw);
    };
    assert.equal(session.save(updated),false);
    assert.equal(session.status,'unavailable');
    assert.deepEqual(decodeProfile(host.Read(profileKey)),progress);
    assert.deepEqual(decodeProfile(host.Read(backup)),profile);
    if(failure!=='rollback')assert.deepEqual(decodeProfile(host.Read('settings')),settings);
    host.Write=write;
    assert.ok(session.save(updated));
    assert.equal(session.status,'ok');
    assert.deepEqual(open(host).load(),updated);
    assert.deepEqual(decodeProfile(host.Read(previous)),profile);
  });
}

test('achievement handoff ignores unknown IDs, retries failures and submits each earned patch once',()=>{
  const attempts=[];
  const sync=achievementSync(ids=>{
    attempts.push(ids);
    if(attempts.length===1)throw new Error('Unavailable');
    if(attempts.length===2)return false;
  });
  for(const invalid of [undefined,'flight',{},['unknown']])sync(invalid);
  assert.deepEqual(attempts,[]);
  for(let i=0;i<4;i++)sync(['world','flight','unknown','flight']);
  assert.deepEqual(attempts,[['flight','world'],['flight','world'],['flight','world']]);
  const all=patchList.map(p=>p.id);
  sync(all);
  sync(all);
  assert.deepEqual(attempts.slice(3),[all.filter(id=>id!=='world' && id!=='flight')]);
  const replay=[];
  achievementSync(ids=>replay.push(ids))(all);
  assert.deepEqual(replay,[all],'The next session reconciles all local awards');
});
