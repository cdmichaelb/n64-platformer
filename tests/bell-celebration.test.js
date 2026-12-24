import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Matrix4,Scene,Vector3} from 'three';
import {createBellCelebration} from '../game/bell-celebration.js';
import {bay} from '../game/stage.js';
import {hollow} from '../game/hollow-stage.js';
import {neon} from '../game/neon-stage.js';
import {frost} from '../game/frost-stage.js';
import {cinder} from '../game/cinder-stage.js';
import {desert} from '../game/desert-stage.js';
import {jungle} from '../game/jungle-stage.js';
import {cake} from '../game/cake-stage.js';
import {acts} from '../game/acts.js';

function setup(){
  const scene=new Scene(),draw=createBellCelebration(scene);
  return {draw,root:scene.getObjectByName('Bell celebration'),
    ornaments:scene.getObjectByName('Bell ornaments'),sparks:scene.getObjectByName('Bell sparkles')};
}
const poses=mesh=>mesh.instanceMatrix.array.slice(0,mesh.count*16);

test('each island has its own bell motif and choreography shared across both acts',()=>{
  const {draw,root,ornaments,sparks}=setup();
  const forms=new Map(),motions=new Set();
  for(const stage of [bay,hollow,neon,frost,cinder,desert,jungle,cake,...acts.flat()]){
    const run={stage,player:{won:false}};
    draw(.04,run,false);
    assert.ok(!root.visible);
    run.player.won=true;
    draw(.38,run,false);
    const early=poses(ornaments);
    draw(.4,run,false);
    assert.ok(root.visible && sparks.visible);
    assert.equal(root.position.x,stage.finish);
    assert.equal(root.position.y,stage.floorAt(stage.finish).top);
    assert.ok(ornaments.count>0 && ornaments.count<=ornaments.instanceMatrix.count);
    for(const mesh of [sparks,ornaments]){
      assert.ok(poses(mesh).every(Number.isFinite));
      for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    }
    assert.notDeepEqual(early,poses(ornaments));
    if(forms.has(stage.id))assert.equal(forms.get(stage.id),ornaments.geometry);
    forms.set(stage.id,ornaments.geometry);
    motions.add(poses(ornaments).join());
    draw(.72,run,false);
    assert.equal(root.visible,stage.id===16 && stage.act===2);
    draw(1.6,run,false);
    assert.ok(!root.visible);
  }
  assert.equal(new Set([...forms.values()].map(g=>g.attributes.position.array.join())).size,16);
  assert.equal(motions.size,16);
});

test('reduced motion holds a still tableau with no sparks, including on a replay',()=>{
  const {draw,root,ornaments,sparks}=setup();
  const run={stage:bay,player:{won:true}};
  draw(.04,run,true);
  assert.ok(root.visible && !sparks.visible && ornaments.count);
  const held=poses(ornaments);
  draw(1.34,run,true);
  assert.deepEqual(poses(ornaments),held);
  draw(.15,run,true);
  assert.ok(!root.visible);
  run.player={won:true};
  draw(.04,run,true);
  assert.ok(root.visible && !sparks.visible);
  assert.deepEqual(poses(ornaments),held);
});

test('the display keeps Pip and his two cheering friends in view',()=>{
  const {draw,root}=setup();
  // Local coordinates at the bell. The lower half of an orbit may pass
  // behind the crew, as long as it stays clear of their faces and paws.
  const crew=new Box3(new Vector3(-1.73,0,-1.75),new Vector3(1.73,1.86,5));
  const bounds=new Box3(),pose=new Matrix4();
  for(let id=1;id<=16;id++){
    const run={stage:{...bay,id,act:2},player:{won:true}};
    for(let frame=0;frame<180;frame++){
      draw(1/60,run,false);
      if(!root.visible)break;
      for(const mesh of root.children){
        if(!mesh.visible)continue;
        if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,pose);
          bounds.copy(mesh.geometry.boundingBox).applyMatrix4(pose);
          assert.ok(!crew.intersectsBox(bounds),`Island ${id}, frame ${frame}, ${mesh.name}`);
        }
      }
    }
  }
});
