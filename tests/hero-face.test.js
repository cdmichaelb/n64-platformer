import test from 'node:test';
import assert from 'node:assert/strict';
import {createHero} from '../game/hero.js';
import {Run} from '../game/run.js';

const rest = {...new Run(() => {}).player, time: 0, playable: true};

test('Pip looks into a dash, opens his eyes on a drop and braces for a landing', () => {
  const pip = createHero();
  const eyes = pip.head.getObjectsByProperty('name', 'Pip eye');
  const gasp = pip.head.getObjectByName('Pip gasp');
  const airborne = {...rest, grounded: false, jump: 1};
  const center = () => (eyes[0].position.x + eyes[1].position.x) / 2;
  assert.equal(eyes.length, 2);
  for (const facing of [-1, 1]) {
    pip.resetMotion();
    pip.update(.11, {...airborne, facing, dash: .05});
    assert.ok(center() * facing > 0);
    assert.ok(eyes.every(eye => eye.scale.y < .6));
    assert.ok(eyes[0].rotation.z < 0 && eyes[1].rotation.z > 0);
    pip.update(.3, {...airborne, facing, vy: -15});
    assert.ok(gasp.visible && eyes.every(eye => eye.scale.y > 1));
    pip.motionEvent('land-grass', 1.05);
    pip.update(.045, rest);
    pip.update(.01, rest);
    assert.ok(!gasp.visible && eyes.every(eye => eye.scale.y < .2));
  }
});

test('a kite catch gets a brief grin that clears on retry, while the bell holds it', () => {
  const pip = createHero();
  const laugh = pip.head.getObjectByName('Pip laugh');
  const eye = pip.head.getObjectByName('Pip eye');
  const grin = pip.head.getObjectByName('Pip grin');
  const cheering = () => laugh.visible && grin.visible && !eye.visible;
  for (const retry of [false, true]) {
    pip.motionEvent('kite');
    pip.update(retry ? .02 : .7, rest);
    assert.ok(cheering());
    if (retry) pip.resetMotion();
    pip.update(.01, rest);
    assert.ok(eye.visible && !laugh.visible && !grin.visible);
  }
  pip.motionEvent('kite');
  pip.update(.05, {...rest, reduced: true});
  assert.ok(!laugh.visible && !grin.visible);
  for (const time of [0, .3, 3]) {
    pip.update(.1, {...rest, time, won: true, reduced: true});
    assert.ok(cheering());
    assert.equal(grin.scale.y, 1);
  }
});
