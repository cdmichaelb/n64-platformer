import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfileStore,decodeProfile,encodeProfile,profileKey} from '../game/profile-store.js';

const mirror=profileKey+'.backup',previous=profileKey+'.previous';
const first={best:38,hard:true,wardrobe:{coins:29,owned:['gull']},collectedKites:[1,7],
  hardBests:{highScores:{3:26000}},veryHardBests:{acts:{'16-2':{time:146}}},
  patches:{earned:['flight'],pinned:['flight']},audio:{score:.65}};
const second={...first,best:34,continueAt:{id:2}};
function memory(initial){
  const entries=new Map(Object.entries(initial??{}));
  return {
    entries,
    getItem:key=>entries.get(key)??null,
    setItem:(key,raw)=>entries.set(key,raw),
    removeItem:key=>entries.delete(key),
  };
}
const open=store=>createProfileStore(()=>store);

test('legacy saves get a backup immediately and evolve without losing old records or settings',()=>{
  const legacy=JSON.stringify(first);
  const store=memory({[profileKey]:legacy});
  const profile=open(store);
  assert.deepEqual(profile.load(),first);
  assert.equal(store.getItem(mirror),legacy);
  assert.ok(profile.save(second));
  const raw=store.getItem(profileKey);
  assert.equal(JSON.parse(raw)._save.version,1);
  assert.equal(store.getItem(mirror),raw);
  assert.equal(store.getItem(previous),legacy);
  assert.ok(profile.save(second));
  assert.equal(store.getItem(previous),legacy,'Repeated saves retain the previous distinct snapshot');
  assert.deepEqual(open(store).load(),second);
  assert.equal(encodeProfile(Object.fromEntries(Object.entries(second).reverse())),raw);
});

test('missing, truncated, malformed and checksum-damaged primaries recover and repair automatically',()=>{
  for(const damaged of [null,'{','[]','null','{}','{"hardBests":42}','{"best":"oops"}','{"audio":{"score":"x"}}',
    '{"acts":{"16-2":[]}}',encodeProfile(second).replace('"best":34','"best":39')]){
    const store=memory({[profileKey]:damaged,[mirror]:encodeProfile(second),[previous]:encodeProfile(first)});
    const profile=open(store);
    assert.deepEqual(profile.load(),second);
    assert.equal(profile.status,'recovered');
    assert.equal(store.getItem(profileKey),encodeProfile(second));
    assert.equal(store.getItem(previous),encodeProfile(first));
    assert.deepEqual(open(store).load(),second);
  }
});

test('the last good generation remains usable when both current copies are corrupt',()=>{
  const store=memory({[profileKey]:'{',[mirror]:'1',[previous]:encodeProfile(first)});
  const profile=open(store);
  assert.deepEqual(profile.load(),first);
  assert.equal(profile.status,'recovered');
  assert.equal(store.getItem(mirror),encodeProfile(first));
  assert.equal(store.getItem(profileKey),encodeProfile(first));
});

test('startup autosaves never overwrite an unreadable profile or a future version',()=>{
  for(const [raw,status] of [['{','damaged'],['{"_save":{"version":2}}','newer']]){
    const store=memory({[profileKey]:raw});
    const profile=open(store);
    assert.deepEqual(profile.load(),{});
    assert.equal(profile.status,status);
    assert.equal(profile.save({introSeen:true}),false);
    assert.equal(store.getItem(profileKey),raw);
    if(status==='damaged'){
      assert.ok(profile.save({introSeen:true},{reset:true}));
      assert.deepEqual(open(store).load(),{introSeen:true});
    }else assert.equal(profile.save({introSeen:true},{reset:true}),false);
  }
});

test('a failed or silently truncated write cannot report success or destroy the backup',()=>{
  for(const mode of ['denied','truncated']){
    const store=memory({[profileKey]:encodeProfile(first)});
    const profile=open(store);
    profile.load();
    const write=store.setItem;
    store.setItem=(key,raw)=>{
      if(mode==='denied')throw new Error('Write denied');
      write(key,raw.slice(0,5));
    };
    assert.equal(profile.save(second),false);
    assert.equal(profile.status,'unavailable');
    assert.equal(store.getItem(mirror),encodeProfile(first));
    store.setItem=write;
    assert.deepEqual(open(store).load(),first);
  }
});

test('a blocked read cannot later overwrite existing progress, even after storage returns',()=>{
  const store=memory({[profileKey]:encodeProfile(first)});
  let blocked=true;
  const profile=createProfileStore(()=>{
    if(blocked)throw new Error('Blocked');
    return store;
  });
  assert.deepEqual(profile.load(),{});
  assert.equal(profile.status,'unavailable');
  assert.equal(profile.save(second),false);
  blocked=false;
  assert.equal(profile.save(second),false);
  assert.equal(profile.status,'conflict');
  assert.deepEqual(open(store).load(),first);
});

test('failed repair and subsequent failed reset keep the only recoverable copy',()=>{
  const store=memory({[profileKey]:'{',[mirror]:encodeProfile(first)});
  store.setItem=()=>{throw new Error('Read only');};
  const profile=open(store);
  assert.deepEqual(profile.load(),first);
  assert.equal(profile.status,'unavailable');
  assert.equal(profile.save({introSeen:true},{reset:true}),false);
  assert.equal(store.getItem(mirror),encodeProfile(first));
});

test('a locked backup does not hide a healthy primary, and a locked primary is never replaced',()=>{
  for(const locked of [mirror,profileKey]){
    const store=memory({[profileKey]:encodeProfile(second),[mirror]:encodeProfile(first)});
    const read=store.getItem;
    store.getItem=key=>{
      if(key===locked)throw new Error('Locked');
      return read(key);
    };
    const profile=open(store);
    if(locked===mirror){
      assert.deepEqual(profile.load(),second);
      assert.equal(profile.status,'no-backup');
      assert.ok(profile.save({...second,best:19}));
      assert.equal(decodeProfile(read(profileKey)).best,19);
    }else{
      assert.deepEqual(profile.load(),first);
      assert.equal(profile.status,'unavailable');
      assert.equal(profile.save(first,{reset:true}),false);
      assert.deepEqual(decodeProfile(read(profileKey)),second);
    }
    assert.deepEqual(decodeProfile(read(mirror)),first);
  }
});

test('a full disk prioritizes progress, warns about incomplete backups and retries on the next save',()=>{
  const store=memory({[profileKey]:encodeProfile(first),[previous]:encodeProfile({best:40})});
  const profile=open(store);
  profile.load();
  const write=store.setItem;
  store.setItem=(key,raw)=>{
    if(store.getItem(previous) || key===mirror)throw new DOMException('Full','QuotaExceededError');
    write(key,raw);
  };
  assert.ok(profile.save(second));
  assert.equal(profile.status,'no-backup');
  assert.equal(store.getItem(mirror),encodeProfile(first));
  assert.deepEqual(decodeProfile(store.getItem(profileKey)),second);
  store.setItem=write;
  assert.ok(profile.save(second));
  assert.equal(profile.status,'ok');
  assert.equal(store.getItem(mirror),encodeProfile(second));
});

test('stale tabs cannot overwrite progress or undo a confirmed reset by restoring old backups',()=>{
  const store=memory({[profileKey]:encodeProfile(first)});
  const active=open(store),stale=open(store);
  active.load();
  stale.load();
  assert.ok(active.save(second));
  assert.equal(stale.save(first,{reset:true}),false);
  assert.equal(stale.status,'conflict');
  assert.deepEqual(open(store).load(),second);
  const clean={introSeen:true,audio:first.audio};
  assert.ok(active.save(clean,{reset:true}));
  assert.equal(store.getItem(previous),null);
  assert.equal(stale.save(first),false);
  store.removeItem(profileKey);
  assert.deepEqual(open(store).load(),clean);
});
