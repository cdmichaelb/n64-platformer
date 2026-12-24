import * as T from 'three';

// Pin each star to the top edge of the actual silk. Each scarf has a
// different cut, but its local Z coordinate stays constant as it flutters.
function pins(position) {
  let length = 0;
  for (let i = 0; i < position.count; i++) length = Math.max(length, -position.getZ(i));
  return [.26, .47, .68, .84, 1].map(u => {
    let best = 0, distance = Infinity;
    for (let i = 0; i < position.count; i++) {
      const d = Math.abs(position.getZ(i) + u * length);
      if (d < distance || (d === distance && position.getY(i) > position.getY(best))) {
        best = i;
        distance = d;
      }
    }
    return best;
  });
}

export function createScarfGlint(root) {
  // Four pointed stars with warm gold tips and an ivory core, in one draw.
  const shape = new T.BufferGeometry();
  const xyz = [0, 0, 0], colors = [1, 1, .9], indices = [];
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4, r = i % 2 ? .35 : 1;
    xyz.push(r * Math.cos(angle), 1.28 * r * Math.sin(angle), 0);
    colors.push(1, .49, .005);
    indices.push(0, i + 1, (i + 1) % 8 + 1);
  }
  shape.setIndex(indices);
  shape.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const stars = new T.InstancedMesh(shape, new T.MeshBasicMaterial({vertexColors:true}), 5);
  stars.name = 'Dash ready';
  stars.frustumCulled = false;
  root.add(stars);

  const silk = new T.Matrix4(), transform = new T.Matrix4(), point = new T.Vector3();
  const anchors = new WeakMap();
  return (scarf, ready, t, age, reduced) => {
    stars.visible = ready;
    if (!ready) return;
    const cloth = scarf.geometry.attributes.position;
    if (!anchors.has(cloth)) anchors.set(cloth, pins(cloth));
    const edge = anchors.get(cloth);
    // Keep the diamonds facing the camera, including during a flip or turn.
    scarf.updateWorldMatrix(true, false);
    silk.copy(root.matrixWorld).invert().multiply(scarf.matrixWorld);
    for (let i = 0; i < edge.length; i++) {
      const tip = i === edge.length - 1;
      const pulse = reduced ? 0 : Math.max(0, 1 - Math.abs(age * 15 - i) / 1.6);
      const twinkle = reduced ? 0 : Math.max(0, Math.cos(t * 4.1 - i * 1.46)) ** 4;
      const r = (tip ? .074 : .022) + .041 * twinkle + .114 * pulse;
      point.fromBufferAttribute(cloth, edge[i]).applyMatrix4(silk);
      point.z += .045;
      transform.makeScale(r, r, r).setPosition(point);
      stars.setMatrixAt(i, transform);
    }
    stars.instanceMatrix.needsUpdate = true;
  };
}
