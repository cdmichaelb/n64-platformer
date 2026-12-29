// A fresh profile, one document, every bell in order. Unlike progression.js
// there is no debug mode, saved profile injection, replay, restart or reload.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {buildSync} from 'esbuild';
import {chromium} from 'playwright-core';
import {islandKites} from '../game/collection.js';
import {decodeProfile,profileKey} from '../game/profile-store.js';
import {bestFor,unlockedThrough} from '../game/progress.js';
import {duration} from '../game/voyage-log.js';
import {openMap,checkAccess} from './map-controls.js';

const mode=process.argv.includes('--realtime')?'realtime':
  process.argv.includes('--benchmark')?'benchmark':'fast';
const viewport=mode==='fast'?{width:832,height:468}:{width:1920,height:1080};
const adapter=process.env.KITEWAKE_ADAPTER_LUID;
const args=[];
if(adapter){
  assert.equal(process.platform,'win32','Adapter LUID selection requires Windows');
  assert.match(adapter,/^-?\d{1,10},\d{1,10}$/,'Expected an adapter LUID in high,low form');
  args.push('--use-angle=d3d11','--use-adapter-luid='+adapter);
}else if(mode==='fast')args.push('--enable-unsafe-swiftshader');
const driver=buildSync({entryPoints:['tests/campaign-driver.js'],bundle:true,
  format:'iife',globalName:'campaign',write:false}).outputFiles[0].text;
const islands=Array.from({length:16},(_,i)=>i+1);
const courses=islands.flatMap(id=>id<=8?[{id}]:[{id,act:1},{id,act:2}]);
const kites=islands.flatMap(islandKites);
const file='output/Kitewake.html',hash=createHash('sha256');
for await(const chunk of createReadStream(file))hash.update(chunk);
const buildSha256=hash.digest('hex');

function pacing(intervals){
  assert.ok(intervals.length>0,'No real-time frames measured');
  const sorted=intervals.toSorted((a,b)=>a-b);
  const percentile=p=>+sorted[Math.ceil(p*sorted.length)-1].toFixed(2);
  const ms=sorted.reduce((sum,t)=>sum+t,0);
  return {samples:sorted.length,fps:+(1000*sorted.length/ms).toFixed(2),
    p50Ms:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),worstMs:percentile(1),
    overBudget:sorted.filter(t=>t>1000/60).length,over25Ms:sorted.filter(t=>t>25).length};
}

const browser=await chromium.launch({channel:'chrome',headless:true,args});
try{
  const page=await browser.newPage({viewport,reducedMotion:'no-preference'});
  const start=performance.now(),errors=[],results=[];
  let navigations=0,coins=0,playSeconds=0;
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations++;});
  page.on('pageerror',error=>{errors.push(error.message);console.error(error);});
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.addInitScript({content:driver+'\ncampaign.start('+JSON.stringify(mode)+');'});
  await page.goto(pathToFileURL(file).href,{timeout:90000});
  await openMap(page);
  await checkAccess(page,1);
  assert.equal(await page.isVisible('#debugToggle'),false);
  const gpu=await page.evaluate(()=>{
    const gl=document.querySelector('#bay').getContext('webgl2');
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    return info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  });
  console.log(mode,viewport,browser.version(),gpu);
  for(const [i,course] of courses.entries()){
    const {id,act}=course;
    const next=courses[i+1];
    await page.click(i?'#next':'#playStage');
    await page.waitForSelector('body[data-mode="run"]',{state:'attached'});
    const state=next?'won':'summary';
    await page.waitForSelector('body[data-mode="'+state+'"]',{state:'attached',timeout:
      (mode==='realtime'?300000:60000)+(next?0:100000)});
    const {raw,backup,ghosts,result}=await page.evaluate(key=>({
      raw:localStorage.getItem(key),
      backup:localStorage.getItem(key+'.backup'),
      ghosts:Object.keys(localStorage).filter(key=>key.startsWith('kitewake.ghost.1.')),
      result:window.__kitewakeTest.result(),
    }),profileKey);
    const save=decodeProfile(raw);
    assert.ok(save,'Unreadable primary profile');
    assert.equal(raw,backup,'The backup must match the most recent clear');
    const {intervals,ending,retired,...stats}=result;
    assert.equal(navigations,1);
    assert.deepEqual(errors,[]);
    assert.equal(stats.id,id);
    assert.equal(stats.act,act);
    assert.equal(stats.bells,1);
    assert.equal(stats.flags,stats.totalFlags);
    assert.equal(stats.rings,stats.totalCoins);
    assert.equal(stats.kites,3);
    assert.equal(stats.hits+stats.falls,0);
    assert.ok(stats.peakCalls>0 && stats.peakTriangles>0);
    assert.ok(stats.firstFrameMs>0);
    if(i>=2){
      results[i-2].retiredGeometries=retired[i-2];
      assert.ok(retired[i-2]>0,'No geometry released for '+results[i-2].name+' after two transitions');
    }
    coins+=stats.rings;
    playSeconds+=stats.elapsed;
    assert.equal(save.difficulty,'normal');
    assert.ok(!save.unlockAll && !save.assistedClears?.length);
    assert.equal(unlockedThrough(save),next?.id??16);
    assert.deepEqual(save.continueAt,next??course);
    assert.deepEqual(save.collectedKites,kites.slice(0,3*(i+1)));
    assert.equal(save.wardrobe.coins,coins);
    assert.ok(Math.abs(save.playSeconds-playSeconds)<1e-6);
    assert.equal(ghosts.length,i+1);
    assert.ok(ghosts.includes('kitewake.ghost.1.'+id+'.'+(act??0)+'.normal'));
    results.push(stats);
    for(const record of results)
      assert.deepEqual(bestFor(save,record),{time:record.elapsed,score:record.score});
    if(mode!=='fast')Object.assign(stats,pacing(intervals));
    console.log(i+1,stats.name,act??'',stats.rings,'coins',stats.frames,'frames',
      mode==='fast'?'':stats.fps+' fps, p95 '+stats.p95Ms+' ms');
    if(next)continue;
    assert.deepEqual(ending,['home','credits','festival']);
    assert.equal(save.encoreSeen,true);
    for(const patch of ['flight','sky','world'])assert.ok(save.patches.earned.includes(patch),patch);
    assert.equal(await page.textContent('#allKites'),'72 / 72');
    assert.equal(await page.textContent('#playTime'),duration(playSeconds));
    assert.equal(await page.textContent('#bestTotals tbody tr:first-child td'),'24 / 24');
    await page.click('#finishEnding');
  }
  await page.waitForSelector('body[data-mode="map"] #playStage');
  await checkAccess(page,16);
  assert.equal(await page.textContent('#mapRibbon'),'KITE FESTIVAL');
  assert.equal(await page.textContent('#collectionCount'),'72 / 72');
  assert.equal(navigations,1);
  assert.deepEqual(errors,[]);
  const path='output/campaign-'+mode+(adapter?'-'+adapter.replace(',','-'):'')+'.json';
  const report={mode,buildSha256,viewport,chrome:browser.version(),adapter,gpu,playSeconds,coins,
    wallSeconds:(performance.now()-start)/1000,courses:results};
  if(mode!=='fast'){
    report.lowestCourseFps=Math.min(...results.map(row=>row.fps));
    report.highestCourseP95Ms=Math.max(...results.map(row=>row.p95Ms));
    console.log('Lowest course average',report.lowestCourseFps,'fps, worst p95',report.highestCourseP95Ms,'ms');
  }
  writeFileSync(path,JSON.stringify(report,null,2)+'\n');
  console.log('24 bells, 72 kites, 24 ghosts,',coins,'coins,',duration(playSeconds),'played.',path);
}finally{await browser.close();}
