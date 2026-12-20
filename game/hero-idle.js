import * as T from 'three';

// Make the little props on first use only. The intro, title, ghost and
// fitting room share Pip's rig but never need them.
export function createIdleProps(part, root, head, arms) {
  let sleep, cloud, icing, tongue, gull;
  return ({nap, mist, taste, lick, look}, seconds, facing, island, floor) => {
    if (sleep) sleep.visible = false;
    if (nap > .6) {
      sleep ??= sleepMarks(root);
      sleep.visible = true;
      sleep.position.set(.51 * facing, 1.43 + .05 * Math.sin(3 * seconds), 0);
      sleep.rotation.y = -root.rotation.y;
      // Enlarge the marks above the much smaller world map token.
      sleep.scale.setScalar((nap - .6) / .4 * (floor ? 1 : 1.65));
    }
    if (cloud) cloud.visible = false;
    if (mist) {
      if (!cloud) {
        cloud = part(root, (_, oval) => {
          for (const [x, y, r] of [[-.21, 0, .14], [0, .08, .21], [.2, .03, .15]]) {
            oval(0xffffff, [x, y, 0], [r, r * .85, r]);
          }
        });
        cloud.material = new T.MeshBasicMaterial({color:0xecfcff, transparent:true, depthWrite:false});
        cloud.castShadow = false;
      }
      const u = (seconds - 11) / 3;
      cloud.visible = true;
      cloud.position.set(facing * (.47 + u * .72), 1.07 + u * .75, .4);
      cloud.scale.setScalar(.18 + 1.27 * u);
      cloud.material.opacity = .85 * mist * (1 - u);
    }
    if (icing) icing.visible = tongue.visible = false;
    if (taste) {
      const paw = arms[facing > 0 ? 0 : 1];
      if (!icing) {
        icing = part(paw, (_, oval) => {
          oval(0xff6499, [0,0,0], [.112,.074,.09]);
          oval(0xffecda, [0,.036,0], [.076,.052,.066]);
        });
        icing.position.set(0, -.343, .13);
        tongue = part(head, (_, oval) => oval(0xff5a82, [0,0,0], [.046,.056,.022]));
      }
      if (icing.parent !== paw) paw.add(icing);
      icing.visible = tongue.visible = true;
      icing.scale.setScalar(taste * T.MathUtils.smoothstep(13.1 - seconds, 0, 1.2));
      tongue.position.set(-.035 * facing, -.21 - .052 * lick, .444);
      tongue.scale.setScalar(lick);
    }
    if (gull) gull.visible = false;
    // A low pass over Bellwind's starting beach. Keep the bird well back
    // from the gameplay plane and clear of the guide rings.
    if (look && island === 1 && floor?.left < 0) {
      gull ??= passingGull(root, part);
      gull.visible = true;
      gull.position.set((4 - seconds) * 12 * facing, 3.9 + .34 * Math.cos(3 * seconds), -4);
      gull.scale.setScalar(look);
      gull.rotation.y = -facing * 1.18;
      gull.rotation.z = .25;
      for (const wing of gull.children) wing.rotation.z = Math.sign(wing.position.x) * (.33 + .4 * Math.sin(seconds * 8));
    }
  };
}

function passingGull(root, part) {
  const bird = new T.Group();
  root.add(bird);
  part(bird, (_, oval) => {
    oval(0xfff9ef,[0,0,0],[.085,.075,.29]);
    oval(0xffb215,[0,0,.28],[.052,.028,.1]);
  });
  for (const s of [-1,1]) {
    const wing = part(bird, loft => loft([0xfff9ef,0x31527c],
      [[0,.038,.15],[.44,.042,.12],[.82,0,0,-.26]], undefined, [0,0,-s*Math.PI/2]));
    wing.position.x = s * .04;
  }
  return bird;
}

function sleepMarks(root) {
  const marks = new T.Group();
  for (const pad of [.019,0]) {
    const shape = new T.Shape();
    shape.moveTo(-pad,.22+pad);
    for (const [x,y] of [[.2+pad,.22+pad],[.2+pad,.17-pad],[.079+2*pad,.05+pad],
      [.2+pad,.05+pad],[.2+pad,-pad],[-pad,-pad],[-pad,.05+pad],[.121-2*pad,.17-pad],[-pad,.17-pad]]) shape.lineTo(x,y);
    const geometry = new T.ShapeGeometry(shape).center();
    const paint = new T.MeshBasicMaterial({color:pad?0x193465:0xfff6d9});
    for (const [x,y,size] of [[0,0,.78],[.25,.28,1.15]]) {
      const mark = new T.Mesh(geometry, paint);
      mark.position.set(x,y,pad?0:.02);
      mark.rotation.z = -.16;
      mark.scale.setScalar(size);
      marks.add(mark);
    }
  }
  root.add(marks);
  return marks;
}
