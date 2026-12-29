import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {decodeProfile,profileKey} from '../game/profile-store.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(key=>{
    if(sessionStorage.getItem('seeded'))return;
    sessionStorage.setItem('seeded','yes');
    localStorage.setItem(key,JSON.stringify({
      introSeen:true,best:29,hard:true,collectedKites:[1],wardrobe:{coins:37},audio:{muted:true},
    }));
  },profileKey);
  const read=key=>page.evaluate(key=>localStorage.getItem(key),key);
  const title=()=>page.waitForSelector('body[data-mode=title] #startGame');
  const reset=async()=>{
    await page.click('#titleExtras');
    await page.click('#resetProgress');
    await page.click('#confirmReset');
  };
  await page.goto(pathToFileURL('output/Kitewake.html').href,{timeout:90000});
  await title();
  assert.match(await page.textContent('#continueCourse'),/Stage 2/);
  const before=await read(profileKey);
  assert.equal(await read(profileKey+'.backup'),before);
  assert.equal(decodeProfile(before).wardrobe.coins,37);
  // Even a syntactically valid edit must fail the stored checksum.
  await page.evaluate(key=>{
    const data=JSON.parse(localStorage.getItem(key));
    data.wardrobe.coins=0;
    localStorage.setItem(key,JSON.stringify(data));
  },profileKey);
  await page.reload({timeout:90000});
  await title();
  assert.equal(await page.getAttribute('#saveStatus','data-status'),'recovered');
  assert.equal(await read(profileKey),before);
  assert.equal(await page.getAttribute('body','data-difficulty'),'hard');
  assert.match(await page.textContent('#continueCourse'),/Stage 2/);
  await page.evaluate(()=>{
    localStorage.setItem('kitewake.ghost.1.1.0.hard','existing');
    window.write=Storage.prototype.setItem;
    Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};
  });
  await reset();
  assert.equal(await page.getAttribute('#saveStatus','data-status'),'unavailable');
  assert.ok(await page.isVisible('#continueGame'));
  assert.equal(await read(profileKey),before);
  assert.equal(await read('kitewake.ghost.1.1.0.hard'),'existing');
  await page.evaluate(()=>{Storage.prototype.setItem=window.write;});
  await reset();
  const clean=decodeProfile(await read(profileKey));
  assert.equal(clean.best,undefined);
  assert.equal(clean.wardrobe,undefined);
  assert.equal(clean.difficulty,'hard');
  assert.equal(await read('kitewake.ghost.1.1.0.hard'),null);
  assert.equal(await read(profileKey+'.previous'),null);
  assert.deepEqual(decodeProfile(await read(profileKey+'.backup')),clean);
  assert.ok(!await page.isVisible('#continueGame'));
  assert.ok(!await page.isVisible('#saveStatus'));
  assert.deepEqual(errors,[]);
  console.log('Legacy migration, automatic recovery, reset failure and clean backups passed');
}finally{await browser.close();}
