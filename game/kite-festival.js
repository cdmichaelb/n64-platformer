import * as T from 'three';
import {Batch} from './scenery.js';
import {islandKites,kiteCount} from './collection.js';
import {kiteMesh,kiteMaterial} from './flight.js';

const {cos,sin,PI}=Math;
const colors=[0xff4e5e,0xffdc3d,0x41ffd7,0xf074ff,0xff9724,0x7be6ff];

// Offsets in projected map units. Low arches tuck under the controls,
// with gaps for the taller landmarks and the label on the preceding stop.
const trio=[[-3.8,5.9],[-.85,7.65],[2.9,6.6]];
const six=[[-5.6,4.25],[-3.95,6.54],[-1.54,7.73],[1.08,7.82],[3.51,6.86],[5.45,4.91]];
const wide={
  1:[[-5.03,5.14],[2.16,6.28],[5.08,4.94]],
  5:[[-4.14,4.62],[1.67,6.48],[4.51,5.2]],
  7:[[-4.3,6.85],[-.91,8.12],[2.91,7.2]],
  8:[[-5.91,4.91],[-2.17,6.81],[4.27,6.15]],
  10:[[-5.42,3.92],[-3.27,4.67],[-.27,6.09],[1.88,7.68],[4.32,6.84],[5.81,4.65]],
  12:[[-5.45,4.16],[-3.83,5.98],[-1.44,6.32],[1.17,7.62],[3.68,6.52],[5.44,4.67]],
  15:[[-6.4,4.52],[-4.16,5.64],[-1.84,5.5],[1.55,8.06],[4.09,7.01],[6.05,4.77]],
};
const tall={
  1:[[-4.54,4.6],[-2.57,6.85],[3.9,4.56]],
  4:[[-4.24,5.35],[-1.5,6.27],[3.72,5.1]],
  5:[[-4.64,5.12],[.97,6.53],[4.14,5.27]],
  7:[[-5.03,5.22],[-2.92,7.18],[4.21,5.62]],
  8:[[-5.22,4.44],[2.84,6.77],[5.14,4.33]],
  11:[[-5.6,4.25],[-3.94,5.98],[-1.54,6.44],[1.36,6.53],[3.73,6.32],[5.45,4.68]],
  12:[[-5.6,4.05],[-3.8,5.77],[-1.47,6.21],[1.16,7.12],[3.6,6.43],[5.37,4.64]],
  13:[[-5.29,4.06],[-4.69,6.64],[-2.6,8.41],[-.44,6.33],[2.91,5.77],[5.13,4.18]],
};

// One moving line buffer per island, plus a gold thread in the foreground
// for Pip. Project the strings behind the landmarks, above the storm.
function tethers(parent,count,personal=false){
  const steps=8,geometry=new T.BufferGeometry();
  const lines=new T.BufferAttribute(new Float32Array(count*steps*6),3);
  lines.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',lines);
  const strings=new T.LineSegments(geometry,new T.LineBasicMaterial({
    color:personal?0xffda33:0xfff9d7,transparent:true,opacity:personal?1:.84,depthWrite:false,
  }));
  strings.frustumCulled=false;
  strings.renderOrder=personal?14:12;
  parent.add(strings);
  const z=personal?8:-6;
  let index=0;
  function attach(x,y,kite,wind){
    const roll=kite.rotation.z,tip=kite.scale.x*86/256;
    const dx=kite.position.x+tip*sin(roll)-x;
    const dy=kite.position.y-tip*cos(roll)-y;
    let px=x,py=y;
    for(let j=1;j<=steps;j++){
      const u=j/steps;
      const qx=x+dx*u+wind*u*(1-u);
      const qy=y+dy*u-1.5*u*(1-u);
      lines.setXYZ(index++,px,py,z);
      lines.setXYZ(index++,qx,qy,z);
      px=qx;py=qy;
    }
  }
  function finish(){
    geometry.setDrawRange(0,index);
    lines.needsUpdate=true;
    index=0;
  }
  return {attach,finish};
}

export function markerKite(token,hero){
  const holder=new T.Group(),kite=kiteMesh(2.02);
  holder.rotation.x=-PI/6;
  holder.visible=false;
  token.add(holder);
  const cord=tethers(holder,1,true),hand=new T.Vector3();
  kite.name='Equipped kite';
  kite.renderOrder=15;
  holder.add(kite);
  const glints=new Batch();
  for(const [x,y,s] of [[-.35,.31,.18],[.43,-.13,.14]]){
    for(const d of [-1,1]){
      glints.quad([x,y+s,0],[x+d*.2*s,y+.2*s,0],[x+d*.8*s,y,0],[x,y,0],0xffffaf);
      glints.quad([x,y-s,0],[x+d*.2*s,y-.2*s,0],[x+d*.8*s,y,0],[x,y,0],0xffcc17);
    }
  }
  const stars=glints.mesh(kite,new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
  }));
  stars.renderOrder=16;
  function setEquipped(id){
    holder.visible=!!id;
    if(id)kite.material=kiteMaterial(id);
  }
  function animate(t){
    if(!holder.visible)return;
    hero.arms[1].localToWorld(hand.set(0,-.26,.112));
    holder.worldToLocal(hand);
    kite.position.set(4.14+.2*cos(t*1.7),2.5+.68*hero.root.position.y+.17*sin(2.4*t),8);
    kite.rotation.z=-.35+.13*sin(1.8*t);
    stars.scale.setScalar(.88+.24*sin(3.7*t));
    cord.attach(hand.x,hand.y,kite,0);
    cord.finish();
  }
  return {setEquipped,animate};
}

function islandFlight(group,button,number){
  const ids=islandKites(number),size=ids.length===3?2.55:2.29;
  const flight=new T.Group();
  flight.rotation.x=-PI/6;
  group.add(flight);
  const strings=tethers(flight,ids.length);
  flight.visible=false;
  const sails=ids.map(id=>({id}));
  let formation;
  function layout({portrait,anchors,unit},controls){
    const {x,y}=anchors[number-1];
    const offsets=(portrait?tall:wide)[number]??(ids.length===3?trio:six);
    formation=offsets.map(([dx,dy])=>{
      const center=x+dx*unit;
      for(const {left,right,bottom} of controls){
        if(center>left-1.45*unit && center<right+1.45*unit)
          dy=Math.min(dy,(y-bottom)/unit-1.3);
      }
      return [dx,dy];
    });
  }
  function setCollection(collected,previewFestival){
    const owned=ids.filter(id=>collected.has(id));
    button.dataset.kites=owned.join(' ');
    button.setAttribute('aria-description',owned.length+' of '+ids.length+' kites collected');
    flight.visible=previewFestival || owned.length>0;
    for(const sail of sails){
      const present=previewFestival || collected.has(sail.id);
      if(present && !sail.kite){
        sail.kite=kiteMesh(size);
        sail.kite.material=kiteMaterial(sail.id);
        sail.kite.name='Sky kite '+sail.id;
        sail.kite.renderOrder=13;
        flight.add(sail.kite);
      }
      if(sail.kite)sail.kite.visible=present;
    }
  }
  function animate(t){
    if(!group.visible || !flight.visible)return;
    const gust=.28*sin(t*1.21+number);
    for(let i=0;i<sails.length;i++){
      const {id,kite}=sails[i];
      if(!kite?.visible)continue;
      const [dx,dy]=formation[i],phase=t*1.7+id*2.4;
      const x=dx+gust+.14*cos(phase),y=dy+.22*sin(phase);
      kite.rotation.z=-.057*dx+.13*sin(.73*phase);
      kite.position.set(x,y,8);
      strings.attach(.39*dx,1,kite,1.8+gust);
    }
    strings.finish();
  }
  return {setCollection,layout,animate};
}

// Two rows of folded, two-tone pennants frame the sea. The upper row
// hangs from the title and the lower row dips behind the launch button.
function bunting({x:w,y:h},portrait){
  const flags=new Batch();
  for(const side of [-1,1])for(const top of [true,false]){
    const y=top?(portrait?.394:.482):(portrait?-.386:-.338);
    const drop=top?(portrait?.047:.052):.092;
    const n=Math.ceil(w/2.92);
    function point(i,down=0){
      const u=i/n;
      return [w*side*(.51-.52*u),h*(y-4*drop*u*(1-u))-down,0];
    }
    for(let i=0;i<n;i++){
      const color=colors[(i+(top?2:0)+(side<0?3:0))%colors.length];
      const tip=point(i+.32,1.26),mid=point(i+.5);
      flags.quad(point(i),point(i+1),point(i+1,.091),point(i,.091),0xffecac);
      flags.tri(point(i+.09),mid,tip,color);
      flags.tri(mid,point(i+.91),tip,color,.68);
      flags.tri(point(i+.14,.085),point(i+.86,.085),point(i+.41,.21),0xfffae0);
    }
  }
  return flags.geometry();
}

function celebration(horizon,span){
  const confetti=124,bursts=4,rays=22;
  const group=new T.Group();
  group.rotation.x=-PI/6;
  horizon.add(group);
  const flags=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
  }));
  const sparks=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,
  }),confetti+3*bursts*rays);
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sparks.frustumCulled=false;
  sparks.renderOrder=flags.renderOrder=11;
  group.add(flags,sparks);
  function layout(portrait){
    // Render behind the islands and Pip, in front of the ocean.
    flags.position.z=sparks.position.z=-span.y;
    flags.geometry.dispose();
    flags.geometry=bunting(span,portrait);
  }
  const piece=new T.Object3D(),ink=new T.Color();
  function paper(x,y,w,h,rotation,color){
    piece.position.set(x,y,0);
    piece.scale.set(w,h,1);
    piece.rotation.z=rotation;
    piece.updateMatrix();
    sparks.setMatrixAt(sparks.count,piece.matrix);
    sparks.setColorAt(sparks.count++,ink.setHex(color));
  }
  function animate(t){
    const {x:w,y:h}=span;
    sparks.count=0;
    // Shiny twists of paper drift all the way down past the islands.
    for(let i=0;i<confetti;i++){
      const phase=t*2+i;
      const x=((i*.61803)%1-.5)*w+.66*sin(phase);
      const y=(.5-(i*.3472+t*(.072+.018*cos(i)))%1)*h;
      paper(x,y,.29,.04+.13*Math.abs(sin(phase)),phase*.91,colors[i%colors.length]);
    }
    // Stagger the starbursts. Each spray expands quickly, then the
    // sparks arc down and shrink, leaving the next burst room to bloom.
    for(let i=0;i<bursts;i++){
      const beat=t*.41+i*.37+.14,u=beat%1,seed=Math.floor(beat)+i*3;
      const x=w*((i%2?.34:-.23)+.105*sin(seed*7.4));
      const y=h*((i<2?.23:-.2)+.108*cos(seed*3.7));
      const r=(4.6+.75*sin(seed*4))*(1-(1-u)**3);
      const s=1-u*u;
      for(let j=0;j<rays;j++){
        const a=j*2*PI/rays+seed,dx=cos(a),dy=sin(a);
        const d=j%2?r:.77*r;
        const px=x+dx*d,py=y+dy*d-2.1*u*u;
        const color=colors[(seed+(j%2)*2)%colors.length];
        paper(px,py,1.29*s,.14*s,a-.7*u*dx,color);
        paper(px+dx*.73*s,py+dy*.73*s,.23*s,.23*s,PI/4,0xfffee2);
        paper(px-dx*s,py-dy*s,.18*s,.14*s,a,color);
      }
    }
    sparks.instanceMatrix.needsUpdate=sparks.instanceColor.needsUpdate=true;
  }
  return {group,layout,animate};
}

export function kiteFestival(stops,choices,horizon,span,festival){
  const flights=stops.map(({group},i)=>islandFlight(group,choices[i],i+1));
  let party,chart,needsLayout;
  function setCollection(collected,previewFestival=false){
    for(const flight of flights)flight.setCollection(collected,previewFestival);
    festival.value=previewFestival || collected.size===kiteCount;
    if(festival.value && !party){
      party=celebration(horizon,span);
      party.layout(chart.portrait);
    }
    if(party)party.group.visible=festival.value;
  }
  function layout(portrait,anchors,unit){
    chart={portrait,anchors,unit};
    needsLayout=true;
    party?.layout(portrait);
  }
  function animate(t){
    // Measure the real controls once the map is visible, since the
    // initial resize often runs while the title screen is still up.
    if(needsLayout){
      const controls=['difficulty','tools','mapPages'].map(id=>document.getElementById(id).getBoundingClientRect());
      for(const flight of flights)flight.layout(chart,controls);
      needsLayout=false;
    }
    for(const flight of flights)flight.animate(t);
    if(festival.value)party.animate(t);
  }
  return {setCollection,layout,animate};
}
