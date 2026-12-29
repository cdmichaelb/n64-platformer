import test from 'node:test';
import assert from 'node:assert/strict';
import {actionFor,bind,gameplayHints,loadProfile,validInput} from '../game/bindings.js';
import {createGamepads} from '../game/gamepad.js';

test('binding swaps preserve essential actions and allow optional shortcuts to be cleared',()=>{
  const pad=loadProfile('pad');
  assert.ok(bind(pad,'restart',0,'b0').error);
  assert.equal(bind(pad,'jump',0,'b2').swapped,'dash');
  assert.equal(actionFor(pad,'b0'),'dash');
  assert.deepEqual(gameplayHints(pad),['Stick','X','A']);
  assert.ok(bind(pad,'jump',0,null).error);
  bind(pad,'dash',0,null);
  assert.equal(gameplayHints(pad)[2],'RB');
  bind(pad,'restart',0,'b6');
  assert.equal(actionFor(pad,'b6'),'restart');
  assert.ok(!pad.mute.some(Boolean));
  assert.deepEqual(loadProfile('pad',pad),pad);
  assert.equal(loadProfile('pad').jump[0],'b0');
});

test('preserves alternate keys and falls back safely on corrupt profiles',()=>{
  const keyboard=loadProfile('keyboard');
  bind(keyboard,'jump',0,'KeyM');
  assert.equal(actionFor(keyboard,'Space'),'mute');
  assert.equal(actionFor(keyboard,'KeyW'),'jump');
  assert.equal(actionFor(keyboard,'ArrowUp'),'jump');
  assert.deepEqual(loadProfile('keyboard',keyboard),keyboard);
  assert.equal(validInput('keyboard','Tab'),false);
  for(const row of [[],['KeyD'],['b2'],[4],['<img>'],['constructor'],[null],null]){
    assert.deepEqual(loadProfile('keyboard',{...keyboard,left:row}),loadProfile('keyboard'));
  }
});

const pad=(buttons=[],axes=[])=>({buttons:Array.from({length:18},(_,i)=>({pressed:buttons.includes(i)})),axes});
test('active pad follows new inputs across slots, consumes held transitions and detects unplugging',()=>{
  const reader=createGamepads();
  const sample=(a,b)=>reader.poll([null,a,b],0);
  assert.ok(sample(pad(),pad([0])).button(0));
  reader.suppress();
  assert.equal(sample(pad(),pad([0])).amount('b0'),0);
  assert.equal(sample(pad(),pad([0,5])).capture,'b5');
  assert.equal(sample(pad([9]),pad([0])).capture,'b9');
  assert.equal(sample(pad([9]),null).disconnected,false);
  assert.equal(sample(null,null).disconnected,true);
  assert.equal(sample(null,null).disconnected,false);
  assert.equal(sample(null,pad([0])).button(0),false,'A held at reconnect should not resume');
  assert.equal(sample(null,pad([0])).down('b0'),false);
  sample(null,pad());
  assert.ok(sample(null,pad([0])).button(0));
});

test('hot swaps between polls and reconnecting an identical pad require fresh input',()=>{
  const reader=createGamepads();
  const sample=(id,buttons)=>reader.poll([{...pad(buttons),id}],0);
  assert.equal(sample('A',[0]).disconnected,false);
  const other=sample('B',[9]);
  assert.equal(other.disconnected,true);
  assert.equal(other.button(9),false);
  assert.equal(sample('B',[9]).down('b9'),false);
  sample('B',[]);
  assert.equal(sample('B',[9]).button(9),true);
  reader.disconnect(0);
  const again=sample('B',[0]);
  assert.equal(again.disconnected,true);
  assert.equal(again.capture,undefined);
  assert.equal(sample('B',[]).disconnected,false);
});

test('held inputs stay blocked on every controller through focus loss and handoff',()=>{
  const reader=createGamepads();
  const sample=(a,b)=>reader.poll([a,b],0);
  sample(pad(),pad());
  reader.rearm();
  const first=sample(pad([0]),pad([9],[.95]));
  assert.equal(first.capture,undefined);
  assert.equal(first.down('b0'),false);
  const second=sample(pad([0]),pad([9,2],[.95]));
  assert.equal(second.capture,'b2');
  assert.equal(second.down('b9'),false);
  assert.equal(second.amount('a0+'),0);
  reader.suppress();
  const back=sample(pad([0,5]),pad([9,2]));
  assert.equal(back.capture,'b5');
  assert.equal(back.down('b0'),false);
  const handoff=sample(null,pad([0]));
  assert.equal(handoff.disconnected,true);
  assert.equal(handoff.button(0),false);
  assert.equal(sample(pad([9]),pad()).capture,undefined,'Reconnect while spare stays attached');
  sample(pad(),pad());
  assert.equal(sample(pad([9]),pad()).capture,'b9');
});

test('analog travel, hysteresis and menu repeat use separate thresholds',()=>{
  const reader=createGamepads();
  const move=(time,x)=>reader.poll([pad([],[x,0])],time);
  assert.equal(move(0,.15).amount('a0+'),0);
  assert.equal(move(10,.4).amount('a0+'),.4);
  assert.equal(move(20,.65).x,1);
  assert.equal(move(30,.45).x,0);
  assert.equal(move(40,.65).capture,undefined);
  assert.equal(move(420,.8).x,1);
  assert.equal(move(440,.8).x,0);
  reader.suppress();
  assert.equal(move(900,.8).x,0);
  assert.equal(move(950,-.8).x,-1);
  assert.equal(move(1000,0).x,0);
  assert.equal(move(1010,-.8).capture,'a0-');
  assert.equal(reader.poll([pad([],[.32,0])],1050,35).amount('a0+'),0);
  assert.equal(reader.poll([pad([],[.12,0])],1100,10).amount('a0+'),.12);
});
