import test from 'node:test';
import assert from 'node:assert/strict';
import {createRumble,defaultVibration} from '../game/rumble.js';

const caldera={hazard:'meteor',player:{x:20}};
function setup(){
  const effects=[],rumble=createRumble();
  const pad={index:2,id:'test pad',vibrationActuator:{
    playEffect(name,options){effects.push({name,...options});},
    reset(){effects.push('reset');},
  }};
  rumble.connect(pad);
  const play=(type,now,level=100,x=20,strength=1,run=caldera)=>
    rumble.play(type,x,strength,run,level,now);
  return {rumble,pad,effects,play};
}

test('vibration scales both motors without changing cue duration and ignores coins',()=>{
  const {play,effects}=setup();
  play('kite',0,0);
  play('ring',1);
  assert.equal(effects.length,0);
  play('kite',2,defaultVibration);
  play('kite',200,100);
  assert.equal(effects.length,2);
  const [half,full]=effects;
  assert.equal(half.name,'dual-rumble');
  assert.equal(half.startDelay,0);
  assert.equal(half.duration,full.duration);
  assert.ok(full.weakMagnitude>full.strongMagnitude && full.strongMagnitude>0);
  assert.equal(half.weakMagnitude,full.weakMagnitude/2);
  assert.equal(half.strongMagnitude,full.strongMagnitude/2);
});

test('higher priority events interrupt weaker pulses, and the bell plays through',()=>{
  const {play,effects}=setup();
  for(const event of ['dash','kite','land-snow','impact','win'])play(event,0);
  assert.equal(effects.length,5);
  const bell=effects.at(-1);
  assert.ok(bell.duration>effects[3].duration);
  play('win',1);
  play('hit',2);
  play('dash',bell.duration-1);
  assert.equal(effects.length,5);
  play('dash',bell.duration);
  assert.deepEqual(effects[5],effects[0]);
});

test('only heavy landings trigger the landing cue across surface types',()=>{
  const {play,effects}=setup();
  for(const type of ['jump','sail','splash','return','step-grass'])play(type,0);
  play('land-grass',0,100,20,.95);
  assert.equal(effects.length,0);
  play('land-wood',1,100,20,.98);
  play('land-crust',201,100,20,1.05);
  assert.equal(effects.length,2);
  assert.ok(effects[1].strongMagnitude>effects[0].strongMagnitude);
  assert.ok(effects[1].strongMagnitude<=1);
});

test('meteor rumble uses the actual hazard and distance for both impact and hit',()=>{
  const {play,effects}=setup();
  play('warning',0);
  play('impact',0,100,26);
  play('impact',0,100,13);
  play('hit',0,100,20,1,{...caldera,hazard:'cupcake'});
  assert.equal(effects.length,0);
  play('impact',0,100,15);
  play('hit',200);
  assert.equal(effects.length,2);
  assert.deepEqual(effects[1],effects[0]);
});

test('repeated polls keep the active effect, while stop, pad changes and disconnect cancel it',()=>{
  const {rumble,pad,effects,play}=setup();
  play('win',0);
  rumble.connect({...pad});
  play('dash',1);
  assert.equal(effects.length,1);
  rumble.stop();
  rumble.stop();
  play('dash',2);
  assert.equal(effects[1],'reset');
  assert.equal(effects[2].name,'dual-rumble');
  const pulses=[];
  rumble.connect({index:3,id:pad.id,hapticActuators:[{pulse:(...args)=>pulses.push(args)}]});
  assert.equal(effects[3],'reset');
  play('dash',3,50);
  rumble.connect(undefined);
  play('dash',150);
  assert.deepEqual(pulses,[[effects[2].weakMagnitude/2,effects[2].duration],[0,0]]);
});

test('absent, throwing or rejecting motors never break play or stop',async()=>{
  const {rumble,play,pad,effects}=setup();
  rumble.connect({index:1,id:'no motor'});
  play('dash',0);
  for(const fail of [()=>{throw Error('disconnected');},()=>Promise.reject(Error('blocked'))]){
    rumble.connect({index:1,id:'busy',vibrationActuator:{playEffect:fail,reset:fail}});
    play('win',1);
    rumble.stop();
  }
  await new Promise(resolve=>setImmediate(resolve));
  rumble.connect(pad);
  play('dash',2);
  assert.equal(effects.length,1);
});
