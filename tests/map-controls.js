import assert from 'node:assert/strict';

// Use the same map controls as a player, including in the recording tools.
export async function openMap(page) {
  // Fresh profiles play the movie. Reloads and reduced motion start at the title.
  await page.waitForSelector('#skipIntro:visible, #startGame:visible');
  if(await page.isVisible('#skipIntro'))await page.click('#skipIntro');
  await page.click('#startGame');
  await page.waitForSelector('body[data-mode=map] #playStage');
}

export async function unlockAll(page) {
  await page.click('#debugToggle');
  await page.click('#unlockAll');
  assert.equal(await page.isVisible('#unlockAll'),false);
  await checkAccess(page,16);
  assert.equal(await page.locator('#choice button[data-fog]').count(),0);
}

export async function resetAll(page) {
  await page.click('#debugToggle');
  await page.click('#resetAll');
  assert.ok(await page.isVisible('#confirmReset'));
  await page.click('#confirmReset');
  assert.equal(await page.isVisible('#confirmReset'),false);
  await checkAccess(page,1);
  assert.equal(await page.locator('#choice button[data-fog]').count(),15);
}

export async function checkAccess(page,unlocked) {
  const enabled=await page.locator('#choice button').evaluateAll(buttons=>buttons.map(b=>!b.disabled));
  assert.deepEqual(enabled,Array.from({length:16},(_,i)=>i<unlocked));
  if(await page.isVisible('#choice')){
    assert.equal(await page.locator('#choice button:visible').count(),unlocked);
  }
  for(const button of ['#previousStage','#followingStage'])
    assert.equal(await page.isDisabled(button),unlocked===1);
}

export async function selectForCapture(page,id) {
  await openMap(page);
  await page.evaluate(()=>document.fonts.ready);
  if(id>1){
    await unlockAll(page);
    await page.hover('#start'+id);
  }
  assert.equal(await page.getAttribute('body','data-stage'),String(id));
}
