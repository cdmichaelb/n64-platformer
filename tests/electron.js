// Use a separate Electron process and profile, never the player's directory.
// The same harness runs on Windows against the staged app and in Linux CI.
import {execFileSync} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {decodeProfile} from '../game/profile-store.js';

const exe=process.env.KITEWAKE_ELECTRON;
const app=resolve(process.argv[2]??'');
if(!exe || !existsSync(exe) || !existsSync(join(app,'main.cjs')))
  throw new Error('Set KITEWAKE_ELECTRON to the Electron executable and pass the built app directory.');
const dir=mkdtempSync(resolve('output/electron-qa-'));
const env={...process.env,KITEWAKE_TEST_PATH:dir,KITEWAKE_TEST_APP:app,SteamDeck:'1'};
delete env.ELECTRON_RUN_AS_NODE;
execFileSync(exe,['--user-data-dir='+dir,'--enable-logging=file','--log-file='+join(dir,'engine.log'),
  resolve('tests/electron-smoke.cjs')],{env,stdio:'inherit',windowsHide:true,timeout:100000});
assert.equal(readFileSync(join(dir,'result'),'utf8'),'passed');
const progress=join(dir,'Profiles/guest/progress.json');
const data=decodeProfile(readFileSync(progress,'utf8'));
assert.ok(data?.continueAt && !data.graphics);
assert.equal(decodeProfile(readFileSync(join(dir,'Profiles/guest/settings.json'),'utf8')).graphics.resolution,'low');
assert.equal(JSON.parse(readFileSync(join(dir,'display.json'),'utf8')).fullscreen,false);
console.log('Electron startup, local assets, guest saves, recovery, power events and save-on-close passed.');
