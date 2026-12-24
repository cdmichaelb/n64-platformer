import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Matrix4, Vector3 } from 'three';
import { createHero } from '../game/hero.js';
import { Run } from '../game/run.js';

const pose = {...new Run(()=>{}).player, time:0, playable:true};
const air = {...pose, grounded:false, jump:1, vy:9};
const headHeight = pip => pip.head.getWorldPosition(new Vector3()).y;
const cue = pip => pip.root.getObjectByName('Dash ready');
function glintSize(pip, i) {
  const matrix = new Matrix4();
  cue(pip).getMatrixAt(i, matrix);
  return new Vector3().setFromMatrixScale(matrix).x;
}

test('only the live scarf shows dash availability across wardrobe changes', () => {
  const pip = createHero();
  pip.update(1/60, {...pose, playable:false});
  assert.equal(cue(pip), undefined);
  for (const scarf of ['original','gull','patchwork','sunset']) {
    pip.setOutfit({scarf, outfit:'astronaut', hat:'crown', boots:'wing'});
    pip.resetMotion();
    pip.update(1/60, air);
    assert.ok(cue(pip).visible);
    assert.ok(cue(pip).instanceMatrix.array.every(Number.isFinite));
    pip.motionEvent('dash');
    pip.update(.12, {...air, available:false, dash:.04, vy:0});
    assert.equal(cue(pip).visible, false);
    pip.update(.1, {...air, available:false, vy:-6});
    assert.equal(cue(pip).visible, false);
    const dimmed = [];
    pip.root.traverseVisible(obj => {
      if (obj.isMesh && obj.material.color.r < .7) dimmed.push(obj);
    });
    assert.equal(dimmed.length, 1);
    pip.update(1/60, pose);
    assert.equal(dimmed[0].material.color.r, 1);
    assert.ok(cue(pip).visible && glintSize(pip, 0) > .1);
    pip.update(1/60, {...pose, won:true});
    assert.equal(cue(pip).visible, false);
  }
});

test('spring and lift raise both arms and sweep a glint from collar to tip', () => {
  const pip = createHero();
  for (const type of ['spring','bloom']) {
    pip.resetMotion();
    pip.update(1/60, air);
    const reach = pip.arms.map(arm=>Math.abs(arm.rotation.z));
    pip.motionEvent(type);
    pip.update(.26, air);
    pip.arms.forEach((arm,i)=>assert.ok(Math.abs(arm.rotation.z) > reach[i] + .5));
    const tip = cue(pip).count - 1;
    const start = glintSize(pip, 0), end = glintSize(pip, tip);
    pip.update(.02, air);
    assert.ok(glintSize(pip, 0) < start && glintSize(pip, tip) > end);
    pip.resetMotion();
    pip.update(.02, air);
    assert.equal(glintSize(pip, tip), end);
  }
});

test('Pip tucks into one flip, then spreads his paws as he falls', () => {
  const pip = createHero();
  pip.update(.08, air);
  const spread = Math.abs(pip.arms[0].rotation.z);
  pip.update(.19, {...air, jump:2});
  assert.ok(headHeight(pip) < .82);
  assert.ok(Math.abs(pip.arms[0].rotation.z) < spread);
  pip.update(.21, {...air, jump:2, vy:-12});
  assert.ok(headHeight(pip) > .82);
  assert.ok(Math.abs(pip.arms[0].rotation.z) > spread);
});

test('harder landings compress farther without moving the soles', () => {
  const pip = createHero();
  function height(strength) {
    pip.resetMotion();
    pip.motionEvent('land-grass', strength);
    pip.update(.045, pose);
    pip.update(.01, pose);
    const bounds = new Box3().setFromObject(pip.root,true);
    assert.ok(Math.abs(bounds.min.y) < .0001);
    return headHeight(pip);
  }
  assert.ok(height(1.05) < height(.61) - .07);
});

test('reduced motion keeps a steady cue without flips or moving recharge highlights', () => {
  const pip = createHero();
  const jump = {...air, jump:2, reduced:true};
  pip.update(.19, jump);
  assert.ok(headHeight(pip) > .82);
  const sizes = () => Array.from({length:cue(pip).count}, (_,i)=>glintSize(pip,i));
  const still = sizes();
  pip.motionEvent('bloom');
  pip.update(.19, {...jump, time:1.5});
  assert.deepEqual(sizes(), still);
  pip.update(.19, {...jump, available:false});
  assert.equal(cue(pip).visible, false);
});
