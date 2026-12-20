import assert from 'node:assert/strict';

const ranges=[[1,6],[7,12],[13,16]];
export const mapPageFor=id=>ranges.findIndex(([first,last])=>id>=first && id<=last)+1;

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
    const current=mapPageFor(Number(await page.getAttribute('body','data-stage')));
    const pages=await page.locator('#mapPages > button').evaluateAll(buttons=>
      buttons.map(b=>[b.id,b.textContent.trim(),b.disabled,b.getAttribute('aria-pressed')]));
    assert.deepEqual(pages,ranges.map(([first,last],i)=>
      ['mapPage'+(i+1),first+'–'+last,first>unlocked,String(i+1===current)]));
    const shown=await page.locator('#choice button').evaluateAll(buttons=>buttons.map(b=>!b.hidden));
    assert.deepEqual(shown,enabled.map((_,i)=>mapPageFor(i+1)===current));
    const [first,last]=ranges[current-1];
    assert.equal(await page.locator('#choice button:visible').count(),Math.min(last,unlocked)-first+1);
  }
  for(const button of ['#previousStage','#followingStage'])
    assert.equal(await page.isDisabled(button),unlocked===1);
}

export async function showStagePage(page,id) {
  const number=mapPageFor(id);
  const tab='#mapPage'+number;
  if(await page.getAttribute(tab,'aria-pressed')==='true')return;
  assert.ok(await page.isEnabled(tab),'Page for stage '+id+' should be unlocked');
  await page.click(tab);
  assert.equal(await page.getAttribute('body','data-mode'),'map');
  assert.equal(await page.getAttribute(tab,'aria-pressed'),'true');
  assert.equal(await page.getAttribute('body','data-stage'),String(ranges[number-1][0]));
}

export async function selectForCapture(page,id) {
  await openMap(page);
  await page.evaluate(()=>document.fonts.ready);
  if(id>1){
    await unlockAll(page);
    await showStagePage(page,id);
    await page.hover('#start'+id);
  }
  assert.equal(await page.getAttribute('body','data-stage'),String(id));
}
