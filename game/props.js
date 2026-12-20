import * as THREE from 'three';
import {foghorn} from './radio.js';


const { abs, sin, cos, exp, PI } = Math;
const navy = 0x1b3553, teal = 0x03bec2, sea = 0x037d91, gold = 0xffbc25;
const ivory = 0xfff4cc, red = 0xff3740, wood = 0xb56536, brown = 0x703536;
const paint = new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide});
const gloss = new THREE.MeshPhongMaterial({
  vertexColors:true, specular:0xffefca, shininess:34, flatShading:true
});

function anchor(scene, stage, x, z) {
  const group = new THREE.Group();
  group.position.set(x, stage.floorAt(x).top, z);
  scene.add(group);
  return group;
}

// Bake all the fixed parts at each pivot into one faceted mesh.
function assemble(parent, build, material = paint) {
  const points = [], colors = [], tint = new THREE.Color();
  function add(geo, c, x, y, z, angle = 0) {
    geo.rotateZ(angle).translate(x, y, z);
    const p = geo.attributes.position, index = geo.index;
    tint.setHex(c);
    for (let i = 0; i < (index?.count ?? p.count); i++) {
      const j = index ? index.getX(i) : i;
      points.push(p.getX(j), p.getY(j), p.getZ(j));
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  const post = (x, y, z, r, h, c, top = r, n = 12) =>
    add(new THREE.CylinderGeometry(top, r, h, n), c, x, y + h/2, z);
  const beam = (x, y, z, w, h, d, c, angle) =>
    add(new THREE.BoxGeometry(w, h, d), c, x, y, z, angle);
  const ball = (x, y, z, r, c) => add(new THREE.SphereGeometry(r, 10, 6), c, x, y, z);
  build({post, beam, ball, add});
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// Swallowtail pennants with a compass star stitched into the moving cloth.
function pennant(parent, x, height, direction, size, color) {
  const rest = [], normal = [], saved = [], c = new THREE.Color();
  function tri(a, b, d, dye) {
    for (const [u,v,z=0] of [a,b,d]) {
      rest.push(u,v,z);
      c.setHex(dye ?? color).toArray(normal, normal.length);
      c.setHex(dye ?? 0x12db70).toArray(saved, saved.length);
    }
  }
  for (let i = 0; i < 12; i++) {
    const edge = (k, v) => [k/12 - Math.max(0, k-9)*.065*(1-abs(v)), v];
    for (const v of [-1,1]) {
      const stripe = i === 1 ? ivory : i === 9 ? gold : undefined;
      tri(edge(i,0), edge(i+1,0), edge(i+1,v), stripe);
      tri(edge(i,0), edge(i+1,v), edge(i,v), stripe);
    }
  }
  const corner = k => [.46 + .155*sin(k*PI/2), .639*cos(k*PI/2), .023];
  const star = k => [.46 + .052*sin((k+.5)*PI/2), .201*cos((k+.5)*PI/2), .023];
  for (let i=0;i<4;i++) {
    tri([.46,0,.03], corner(i), star(i), ivory);
    tri([.46,0,.03], star(i), corner(i+1), ivory);
  }
  const cloth = new THREE.BufferGeometry();
  const p = new THREE.Float32BufferAttribute(rest,3).setUsage(THREE.DynamicDrawUsage);
  const colors = [normal, saved].map(a => new THREE.Float32BufferAttribute(a,3));
  cloth.setAttribute('position', p);
  cloth.setAttribute('color', colors[0]);
  const mesh = new THREE.Mesh(cloth, paint);
  mesh.position.set(x, height, .012);
  parent.add(mesh);
  return (t, active = false, lift = 0) => {
    mesh.position.y = height + lift;
    const dye = colors[Number(active)];
    if (cloth.attributes.color !== dye) cloth.setAttribute('color', dye);
    for (let i=0;i<p.count;i++) {
      const u = rest[i*3], v = rest[i*3+1], phase = t*7.3 - u*7 + x;
      p.setXYZ(i, direction*u*size*1.49,
        size*(v*.425 + u*.12*sin(phase) - u*.08),
        size*u*.167*cos(phase) + rest[i*3+2]);
    }
    p.needsUpdate = true;
    cloth.computeVertexNormals();
  };
}

function checkpoint(scene, stage, x) {
  const group = anchor(scene, stage, x, -1);
  assemble(group, ({post, ball}) => {
    post(0, 0, 0, .277, .123, navy, .249);
    post(0, .12, 0, .212, .215, sea, .134);
    post(0, .33, 0, .148, .079, gold);
    post(0, .4, 0, .086, 3.034, stage.id===10?0xadbbe2:wood, .058);
    for (let i=0;i<5;i++) post(0, .43+i*.29, 0, .092, .14, ivory);
    post(0, 3.36, 0, .113, .098, navy);
    if(stage.id===2) {
      post(0,3.46,0,.246,.082,ivory,.292);
      post(0,3.54,0,.292,.156,0xec4b95,.158);
      post(0,3.696,0,.158,.058,0xff92c6,.045);
      for(const side of [-1,1]) ball(side*.14,3.643,.144,.047,ivory);
    } else if(stage.id===9) {
      post(0,3.45,0,.22,.09,navy);
      post(0,3.54,0,.14,.33,0xffad21,.18,6);
      post(0,3.87,0,.24,.23,navy,.015,6);
    } else if(stage.id===16) {
      // A pimento-stuffed olive on the sandwich pick.
      ball(0,3.65,0,.286,0x81ab23);
      ball(0,3.68,.201,.131,0xff4326);
      post(0,3.9,0,.061,.24,ivory,.008);
    } else if(stage.id>=11) {
      const tint=[0xff3781,0xff5126,0x6fffff,0xffc52e,0x338cff][stage.id-11];
      post(0,3.45,0,.118,.13,gold,.232,6);
      post(0,3.58,0,.214,.31,tint,.01,6);
    } else if(stage.id===10) {
      post(0,3.45,0,.163,.27,0x8489bb);
      post(0,3.72,0,.14,.19,0x12eaff);
      ball(0,3.97,0,.137,0xff388b);
    } else if(stage.id===8) {
      post(0,3.45,0,.097,.44,0x31dfdd);
      for(let i=0;i<3;i++)post(0,3.5+.14*i,0,.102,.055,ivory);
      post(0,3.89,0,.036,.09,brown);
      ball(0,4.04,0,.115,0xff7914);
      post(0,4.07,0,.11,.24,0xffca25,.008);
      ball(0,4.05,.049,.075,0xfffbac);
    } else if(stage.id===7) {
      post(0,3.447,0,.09,.16,gold,.225,4);
      post(0,3.607,0,.225,.226,0x33faca,.01,4);
    } else ball(0, 3.529, 0, .146, gold);
  });
  const flutter = pennant(group, 0, 2.332, 1, 1.05, red);
  let start = null;
  return (t, run) => {
    const active = run.checkpoint >= x;
    start = active ? start ?? t : null;
    const age = active ? t - start : 0;
    const lift = active ? .543*(1 - exp(-7*age)*cos(14*age)) : 0;
    flutter(t+x, active, lift);
  };
}

function spring(scene, stage, x) {
  const gilded=stage.id===6 || stage.id===7 || stage.id>=9;
  const group = anchor(scene, stage, x, 0);
  assemble(group, ({post}) => {
    post(0, 0, 0, .602, .073, navy, .565);
    post(0, .073, 0, .563, .044, teal, .52);
  });
  const piston = assemble(group, ({post}) => {
    post(0, 0, 0, .306, .122, sea);
    for (let i=0;i<3;i++) post(0, i*.041, 0, .373, .024, ivory, .397);
  });
  piston.position.y = .106;
  const cap = assemble(group, ({post, ball}) => {
    post(0, -.01, 0, .524, .063, gilded?navy:0xcb1d3c, .61);
    post(0, .053, 0, .604, .048, ivory);
    post(0, .101, 0, .615, .068, gilded?gold:red, .573);
    post(0, .169, 0, .57, .029, gilded?0xffed68:0xff5843, .464);
    post(0, .198, 0, .356, .012, gold);
    for (let i=0;i<8;i++) ball(.57*sin(i*PI/4), .119, .57*cos(i*PI/4), .047, gold);
  });
  const arrow = assemble(group, ({beam}) => {
    for (const s of [-1,1]) for (const h of [0,.235]) {
      beam(s*.134, h, .012, .383, .157, .049, sea, -s*.558);
      beam(s*.134, h+.012, .048, .357, .094, .052, 0xfff150, -s*.558);
    }
  });
  let impulse = -Infinity, launching = false;
  return (t, {player}) => {
    // Only the pad can launch at this speed. Detect the ascending edge even
    // if several simulation ticks were processed before this render.
    const near = player.vy > 15 && abs(player.x-x)<1.87 && abs(player.y-group.position.y)<2.52;
    if (t < impulse) impulse = -Infinity;
    if (near && !launching) impulse = t;
    launching = near;
    const elapsed = t-impulse;
    const jump = elapsed < .72 ? .514*exp(-7*elapsed)*sin(elapsed*27) : 0;
    cap.position.y = .123 + Math.max(-.034,jump);
    piston.scale.y = Math.max(.1, (cap.position.y-.08)/.122);
    arrow.position.y = .665 + .066*sin(t*5.9+x) + jump;
    arrow.visible = elapsed > .39;
  };
}

function gateway(scene, stage) {
  const group = anchor(scene, stage, stage.finish, -1.4);
  const pennants = [];
  const frame=stage.id===10?0xbbcbff:stage.id===9?0x48316b:wood;
  const edge=stage.id===10?0x24faff:stage.id===9?0xff8431:sea;
  assemble(group, ({beam,post,ball,add}) => {
    // Match the frame to the island, keeping the familiar brass bell.
    beam(0, 4.823, 0, 5.98, .399, .459, frame);
    beam(0, 5.069, 0, 6.084, .135, .526, edge);
    beam(0, 4.677, .238, 5.97, .052, .034, brown);
    for (const s of [-1,1]) {
      const x = s*2.376;
      post(x, 0, 0, .336, .193, navy, .309);
      post(x, .19, 0, .298, .522, edge, .257);
      post(x, .682, 0, .226, 4.655, frame, .188);
      if(stage.id===10){
        beam(x,2.26,.205,.155,2.08,.07,navy);
        for(let i=0;i<5;i++)beam(x,1.53+i*.37,.252,.09,.28,.04,edge);
      }
      post(x, .672, 0, .277, .087, gold);
      post(x, 5.327, 0, .237, .096, navy);
      post(x, 5.42, 0, .047, .796, brown);
      ball(x, 6.244, 0, .111, gold);
      beam(s*1.864, 4.195, 0, 1.35, .232, .238, brown, -s*.777);
      for (const y of [.822, 3.457, 4.291]) for (let i=0;i<3;i++) {
        post(x, y+i*.064, 0, .246, .059, i===1 ? 0xecbd77 : ivory);
      }
      beam(x, 4.862, .251, .349, .613, .093, navy);
      ball(x, 4.841, .291, .123, gold);
      beam(2.814*s, 4.85, .249, .132, .132, .062, ivory, PI/4);
      pennants.push(pennant(group, x, 5.844, s, .713, s<0 ? red : teal));
      // Bunting hangs clear of the swinging bell.
      beam(s*.578, 4.604, .258, .371, .046, .053, navy, -s*.41);
      beam(s*2.206, 4.296, .189, .492, .053, .204, navy, s*.224);
      for (let i=0;i<3;i++) {
        const h = 4.485 - i*.095;
        beam(s*(.944+i*.422), h, .27, .453, .051, .05, navy, -s*.225);
        add(new THREE.ConeGeometry(.237,.444,4), [red,gold,teal][i],
          s*(.944+i*.422), h-.21, .26, PI-s*.091);
      }
    }
    beam(0, 4.843, .025, .451, .64, .545, sea);
    ball(0, 4.842, .314, .142, gold);
  });

  if(stage.id===2) {
    assemble(group,({post,ball,beam})=>{
      for(let i=-4;i<=4;i++){
        const y=5.11+.28*cos(i*.71), x=i*.49;
        const h=.28+.26*cos(i*4.6);
        post(x,5.08,0,.065,h,ivory,.047);
        post(x,5.08+h,0,.22,.06,0x89ffff,.26);
        post(x,5.14+h,0,.26,.17,i%2===0?0xec4281:0x9155fd,.086);
        ball(x,5.3+h,.02,.092,ivory);
        beam(x,y-.18,.259,.1,.1,.024,0xb9fffa,PI/4);
      }
    });
  }
  if(stage.id===9){
    assemble(group,({post,ball})=>{
      for(let i=-3;i<=3;i++){
        const x=.59*i,h=i%2?.61:.4;
        post(x,5.12,0,.126,h,navy,.01,5);
        ball(x,5.12+h,0,.063,edge);
      }
      for(const side of [-1,1]){
        const x=side*2.376;
        post(x,1.83,.282,.29,.11,navy);
        post(x,1.94,.282,.21,.49,0xffc655,.26,6);
        post(x,2.43,.282,.34,.36,navy,.015,6);
      }
    });
  }
  const bell = assemble(group, ({post,add,beam}) => {
    add(new THREE.TorusGeometry(.207,.068,7,16), brown, 0,-.131,0);
    const profile = [
      [-1.831,.892,0xb85c10], [-1.777,.965,0xffc923], [-1.704,.956,0xffef68],
      [-1.649,.885,0xdd7712], [-1.612,.862,0xffb514], [-1.533,.784,0xffdd3e],
      [-1.482,.752,0x037b89], [-1.391,.709,0xffdf53], [-1.353,.69,0xffbb14],
      [-1.015,.61,0xffbf13], [-.715,.563,0xffce25], [-.545,.485,0xf59815],
      [-.492,.472,0xffe550], [-.417,.391,0xffc429], [-.356,.23]
    ];
    for (let i=1;i<profile.length;i++) {
      const [y,r,c] = profile[i-1], [h,top] = profile[i];
      add(new THREE.CylinderGeometry(top,r,h-y,20,1,true), c, 0,(y+h)/2,0);
    }
    post(0,-1.835,0,.891,.019,0x964215,.884,20);
    post(0,-.369,0,.251,.097,sea,.239);
    // A raised compass rose echoes the checkpoint pennants.
    beam(0,-.989,.617,.403,.403,.074,sea,PI/4);
    beam(0,-.989,.666,.277,.277,.039,gold,PI/4);
    beam(0,-.989,.693,.142,.142,.039,ivory,PI/4);
  }, gloss);
  bell.position.y = 4.594;
  const clapper = assemble(bell, ({ball,post}) => {
    post(0,-1.915,0,.066,.597,brown);
    ball(0,-1.989,0,.19,0xf37b19);
  },gloss);
  const flash = assemble(group, ({beam}) => {
    for (const s of [-1,1]) for(let i=-1;i<=1;i++) {
      const angle = i*.376;
      beam(s*1.31*cos(angle), 1.31*sin(angle), .33, .382,.091,.081,0xffeb57,s*angle);
    }
  });
  flash.position.y = 3.142;
  let start = null;
  return (t, {player}) => {
    start = player.won ? start ?? t : null;
    const age = player.won ? t - start : 0;
    const ring = player.won ? exp(-age*1.168)*sin(age*9.4) : 0;
    bell.rotation.z = .043*sin(t*2.46) + .503*ring;
    clapper.rotation.z = -.289*ring;
    flash.visible = abs(ring) > .24;
    flash.scale.setScalar(.98 + .29*abs(ring));
    for (const flutter of pennants) flutter(t);
  };
}

function brassHorn(scene){
  const horn=new THREE.Group();
  scene.add(horn);
  horn.name='Brass foghorn';
  horn.rotation.set(.09,-.52,.28);
  assemble(horn,({add,ball})=>{
    const tube=(x,length,a,b,color)=>add(new THREE.CylinderGeometry(b,a,length,16),color,x,0,0,-PI/2);
    ball(-.56,0,0,.23,red);
    tube(-.29,.23,.14,.12,0xffde57);
    tube(-.13,.14,.18,.18,sea);
    tube(.09,.33,.11,.21,gold);
    tube(.36,.24,.21,.43,0xffd846);
    tube(.5,.09,.47,.47,0xfff289);
    tube(.55,.021,.395,.395,0x964215);
    tube(.57,.022,.26,.26,0x562339);
    add(new THREE.TorusGeometry(.24,.055,6,14),gold,-.05,-.18,0);
  },gloss);
  const glint=assemble(horn,({beam})=>{
    for(const angle of [0,PI/2])beam(0,0,0,.48,.08,.06,ivory,angle);
  });
  glint.position.set(.33,.54,0);
  return (t,run,reduced)=>{
    horn.visible=!!run.radio?.showHorn;
    if(!horn.visible)return;
    horn.position.set(foghorn.x,foghorn.y+(reduced?0:sin(t*2.8)*.09),0);
    glint.scale.setScalar(reduced?.7:.61+.45*sin(t*4.8));
  };
}

export function createProps(scene,stage) {
  const updates = [...stage.flags.map(x => checkpoint(scene,stage,x)),gateway(scene,stage)];
  if(stage.id===1)updates.push(brassHorn(scene));
  if(stage.id>=9 || [1,6,7].includes(stage.id)) for(const x of stage.springs) updates.push(spring(scene,stage,x));
  return (time, run, reduced) => {
    for (const update of updates) update(time, run, reduced);
  };
}
