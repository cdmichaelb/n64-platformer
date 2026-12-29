import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

function png(data,size){
  assert.equal(data.subarray(0,16).toString('hex'),'89504e470d0a1a0a0000000d49484452');
  assert.equal(data.readUInt32BE(16),size);
  assert.equal(data.readUInt32BE(20),size);
  assert.equal(data.subarray(-8).toString('hex'),'49454e44ae426082');
}

test('packaged desktop icons are usable without running the store renderer',()=>{
  png(readFileSync(new URL('../docs/store/Kitewake.png',import.meta.url)),512);
  const ico=readFileSync(new URL('../docs/store/Kitewake.ico',import.meta.url));
  const sizes=[16,24,32,48,64,128,256];
  assert.equal(ico.readUInt32LE(0),0x10000);
  assert.equal(ico.readUInt16LE(4),sizes.length);
  let next=6+sizes.length*16;
  for(const [index,size] of sizes.entries()){
    const entry=6+16*index;
    assert.equal(ico[entry]||256,size);
    assert.equal(ico[entry+1]||256,size);
    assert.equal(ico.readUInt16LE(entry+6),32);
    assert.equal(ico.readUInt32LE(entry+12),next);
    const length=ico.readUInt32LE(entry+8);
    png(ico.subarray(next,next+length),size);
    next+=length;
  }
  assert.equal(next,ico.length);
});
