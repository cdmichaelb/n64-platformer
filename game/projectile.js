import * as T from 'three';
import {WARNING_TIME,IMPACT_TIME,PROJECTILE_RADIUS} from './hazards.js';

const ink=0x1b122e, ivory=0xfffced, red=0xf22140;
const {sin,cos,PI}=Math;
const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});

// Each moving part is a single mesh. Unlit faces keep the warning readable
// in both the sunlit snowfields and the darkest parts of the tunnels.
function facets(parent,draw) {
  const points=[],colors=[],tint=new T.Color();
  function tri(a,b,c,color,tip=color) {
    points.push(...a,...b,...c);
    for(const v of [color,color,tip])tint.setHex(v).toArray(colors,colors.length);
  }
  draw(tri);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geo,paint);
  parent.add(mesh);
  return mesh;
}

function bullseye(tri) {
  const point=(i,r)=>[Math.cos(i*Math.PI/16)*r,0,Math.sin(i*Math.PI/16)*r];
  for(let i=0;i<32;i++) {
    tri([0,0,0],point(i,.29),point(i+1,.29),red);
    for(const [a,b,color] of [[.29,.46,ivory],[.46,.73,red],[.73,.81,ivory],[.81,.89,ink]]) {
      tri(point(i,a),point(i,b),point(i+1,a),color);
      tri(point(i+1,a),point(i,b),point(i+1,b),color);
    }
  }
}

function warning(tri) {
  const pin=[[-.45,.63],[.45,.63],[.61,.47],[.61,-.24],[0,-.84],[-.61,-.24],[-.61,.47]];
  for(const [color,size,z] of [[ink,1,0],[ivory,.89,.01],[red,.78,.02]]) {
    const v=i=>[pin[i][0]*size,pin[i][1]*size,z];
    for(let i=0;i<pin.length;i++)tri([0,0,z],v(i),v((i+1)%pin.length),color);
  }
  for(const [top,bottom,w] of [[.372,-.082,.114],[-.17,-.348,.09]]) {
    const a=[-w,top,.04],b=[w,top,.04],c=[.084,bottom,.04],d=[-.084,bottom,.04];
    tri(a,b,c,ivory);
    tri(c,d,a,ivory);
  }
}

// Build shells about the camera-facing axis. Each ring gives its radius,
// depth and the color of the band leading to the next ring.
function shell(tri,sides,rings) {
  const ring=([r,z])=>Array.from({length:sides},(_,i)=>{
    const a=(i+.5)*PI*2/sides;
    return [cos(a)*r,sin(a)*r,z];
  });
  let back=ring(rings[0]);
  for(let j=1;j<rings.length;j++){
    const front=ring(rings[j]),palette=rings[j-1][2];
    for(let i=0;i<sides;i++){
      const next=(i+1)%sides;
      const color=Array.isArray(palette)?palette[i%palette.length]:palette;
      if(rings[j-1][0])tri(back[i],back[next],front[i],color);
      if(rings[j][0])tri(front[i],front[next],back[next],color);
    }
    back=front;
  }
}

function spot(tri,x,y,z,w,h,color) {
  const edge=i=>[x+w*cos(i*PI/5),y+h*sin(i*PI/5),z];
  for(let i=0;i<10;i++)tri([x,y,z],edge(i),edge(i+1),color);
}

function coconut(parent) {
  const nut=facets(parent,tri=>{
    const husk=[0x723117,0xa6521f,0x843514,0xb06029];
    shell(tri,16,[[0,-.92,0x582631],[.83,-.56,0x481b22],[1.09,0,0xffe398],[1.025,.1,0x562021],
      [.98,.38,husk],[.8,.72,[0xac5020,0xce712d,0x99421a,0xb65e24]],[.55,.91,0xd58039],[0,1]]);
    // The three deep pores read even while the coconut tumbles.
    for(const [x,y] of [[-.27,.17],[.22,.21],[.06,-.23]]){
      spot(tri,x,y-.045,1.01,.195,.191,0xffb958);
      spot(tri,x,y,1.023,.167,.165,0x391524);
    }
    for(const side of [-1,1]){
      tri([0,.86,0],[side*.38,1.41,.05],[side*1.07,1.27,0],0x388433,0x136240);
      tri([0,.86,0],[side*.43,1.13,.17],[side*1.07,1.27,0],0xa6e428,0x4ca21e);
      tri([0,.84,0],[side*.21,1.16,0],[-.19,1.64,0],side<0?0x469323:0x88ce23);
    }
  });
  const wind=facets(parent,tri=>{
    for(const s of [-1,1]){
      tri([s*.68,.32,-.28],[s*1.03,1.31,-.28],[s*.82,3.64,-.28],0xffbf42,ivory);
      tri([s*1.19,.98,0],[s*1.39,1.98,0],[s*1.21,2.63,0],ivory);
    }
    for(const [x,y,s] of [[.19,2.14,.43],[-.59,3.38,-.38],[.72,4,.29]]){
      for(const side of [-1,1])
        tri([x-s,y-.63*s,0],[x+s,y+.63*s,0],[x,y+side*s*.57,.1],side<0?0x216629:0x8eba19);
    }
  });
  return (t,stretch)=>{
    nut.rotation.set(-.18,.12*sin(8*t),-2.9+4.9*t);
    wind.scale.y=stretch;
  };
}

// A bulb of glowing sap drawn out into a narrow neck, followed by a string
// of smaller drops. The bright green separates it from purple lift spores.
function sporeDrop(parent) {
  function drop(tri,x,y,r){
    const profile=[[-1,0,0x064e49],[-.81,.64,0x0f9670],[-.42,.94,0x47e836],
      [0,1,0xb1ff28],[.52,.83,0xdcff41],[1.07,.44,0xa1ff2f],[1.58,.17,0x4de884],[2.16,0]];
    const p=(i,j)=>{
      const [h,w]=profile[j],a=i*PI/8;
      return [x+r*w*cos(a),y+r*h,r*w*sin(a)];
    };
    for(let j=1;j<profile.length;j++) for(let i=0;i<16;i++){
      const edge=i===0||i===7?0x067263:i===1?0x24d882:null;
      const shade=edge??profile[j-1][2],light=edge??profile[j][2]??0xe5ff80;
      tri(p(i,j-1),p(i+1,j-1),p(i,j),shade,light);
      tri(p(i,j),p(i+1,j),p(i+1,j-1),light,shade);
    }
    spot(tri,x-.39*r,y+.47*r,.87*r,.144*r,.29*r,0xffffff);
    spot(tri,x-.58*r,y+.04*r,.87*r,.084*r,.094*r,ivory);
    spot(tri,x+.24*r,y-.43*r,.94*r,.16*r,.105*r,0xeeff6a);
  }
  const bulb=facets(parent,tri=>drop(tri,0,0,1));
  const spray=facets(parent,tri=>{
    for(const part of [[-.76,1.59,.18],[.76,2.24,.29],[.12,3.51,.19],[-.64,4.18,.12],[.97,3.42,.08]])
      drop(tri,...part);
  });
  return (t,stretch)=>{
    bulb.rotation.z=.058*sin(t*19);
    spray.position.y=1.4*(stretch-1);
    spray.rotation.y=.49*sin(8*t);
  };
}

function pulseBomb(parent) {
  const pink=0xff29bd,cyan=0x24faff;
  const casing=facets(parent,tri=>{
    shell(tri,12,[[0,-.91,ink],[.86,-.52,0x5614a9],[1.12,-.12,ink],
      [1.12,.12,[cyan,0x591eb4,0x311047]],[.94,.51,pink],[.8,.58,ink],[.67,.6,cyan],[.58,.62,0x20103d],[0,.62]]);
  });
  // Keep the bolt upright while the segmented housing rotates.
  facets(parent,tri=>{
    const a=[.26,.54,.66],b=[-.42,-.12,.66],c=[-.06,-.12,.66];
    const d=[-.24,-.54,.66],e=[.42,.12,.66],f=[.06,.12,.66];
    tri(a,b,f,ivory);
    tri(f,b,c,ivory);
    tri(c,e,f,ivory);
    tri(c,e,d,ivory,cyan);
  });
  const arc=facets(parent,tri=>{
    for(const s of [-1,1]){
      const c=s<0?cyan:pink;
      for(const [x,y,w,h] of [[.74,.28,.105,3.03],[.33,.74,.075,3.84],[1.22,1.84,.14,.33],[1.22,2.33,.14,.64]]){
        const p=(u,v)=>[s*x+u*w,y+h*v,-.33];
        tri(p(-1,0),p(1,0),p(1,1),c,ivory);
        tri(p(-1,1),p(1,1),p(-1,0),ivory,c);
      }
      tri([s*.9,.36,0],[s*1.39,1.28,0],[s,1.13,0],c,ivory);
      tri([s*1.39,1.28,0],[s*.88,1.04,0],[s*.64,1.84,0],ivory,c);
    }
  });
  return (t,stretch)=>{
    casing.rotation.z=4*t;
    arc.scale.set(1+.093*sin(27*t),stretch,1);
  };
}

function snowball(parent) {
  const ball=facets(parent,tri=>{
    shell(tri,18,[[0,-.94,0x5579b3],[.9,-.39,0x2355ad],[1.11,0,0x2355ad],[1.01,.15,0x6da8ee],
      [.93,.41,0xb1dbff],[.83,.59,0xd5edff],[.7,.79,0xf4fbff],[0,1.03]]);
    // Packed powder clumps break up the edge of the ball.
    for(let i=0;i<9;i++){
      const a=i*2.4,r=i<7?.78:.43,x=r*cos(a),y=r*sin(a),z=i<7?.68:.98;
      const size=.165+.064*cos(6*a);
      spot(tri,x,y,z,size,size,0xb1d7ff);
      spot(tri,x-.026,y+.056,z+.015,size,size*.88,0xffffff);
    }
  });
  const powder=facets(parent,tri=>{
    for(let i=0;i<18;i++){
      const x=1.13*cos(i*2.4),y=.62+i*.17,r=.055+.107*sin(i*5)**2;
      spot(tri,x,y,-.28,r,r*1.33,i%3?0xfffeff:0x77e6ff);
    }
    for(const [x,y,r] of [[.82,1.77,.43],[-.74,2.76,.39],[.26,3.98,.29]]){
      for(let i=0;i<6;i++){
        const a=PI*i/3+.23;
        const p=(u,v,z)=>[x+r*(u*cos(a)-v*sin(a)),y+r*(u*sin(a)+v*cos(a)),z];
        for(const [width,len,z,c] of [[.19,1.04,0,0x0571c9],[.088,.95,.02,0xffffff]]){
          tri(p(0,-width,z),p(0,width,z),p(len,width,z),c);
          tri(p(0,-width,z),p(len,width,z),p(len,-width,z),c);
        }
      }
    }
  });
  return (t,stretch)=>{
    ball.rotation.z=-5*t;
    powder.scale.y=stretch;
  };
}

// A diving scarab with hinged gold pinions and a split enamel shell.
function scarab(parent) {
  const gold=0xffba1f, lapis=0x172368;
  const beetle=facets(parent,tri=>{
    shell(tri,16,[[0,-.65,ink],[.93,-.36,ink],[1,0,gold],[.91,.15,lapis],
      [.82,.4,[0x00479f,0x047cbb,0x009cbd,0x00d6db]],[.6,.62,0x0ae8db],[0,.74]]);
    spot(tri,0,-.7,.61,.68,.53,ink);
    spot(tri,0,-.59,.69,.67,.19,gold);
    tri([-.084,-.56,.83],[.084,-.56,.83],[0,.97,.83],lapis);
    for(const s of [-1,1]){
      spot(tri,s*.31,-.88,.78,.16,.115,0xff572c);
      spot(tri,s*.27,-.86,.8,.082,.068,ivory);
      spot(tri,s*.43,.36,.65,.11,.18,ivory);
      tri([s*.26,-1.09,.55],[s*.39,-1.08,.55],[s*.65,-1.47,.55],ink);
      tri([0,-.36,.82],[s*.28,0,.82],[0,.36,.82],gold,ivory);
    }
  });
  const wings=[-1,1].map(s=>{
    const wing=facets(beetle,tri=>{
      for(let i=0;i<3;i++){
        const tip=1.38-.24*i,y=.37-.33*i;
        for(const [h,d,c,z] of [[.39,0,ink,0],[.29,.1,gold,.03],[.13,.21,i===1?lapis:0x00bedc,.06]]){
          tri([0,y-h,z],[0,y+h*.31,z],[tip-d,y+.56-.13*i,z],c);
        }
      }
    });
    wing.position.set(.67*s,0,-.16);
    wing.scale.x=s;
    return wing;
  });
  const dust=facets(parent,tri=>{
    for(let i=0;i<14;i++){
      const x=sin(2.4*i)*1.1,y=1.09+.234*i,r=.21-.009*i;
      for(const s of [-1,1])
        tri([x-r,y,0],[x+r,y,0],[x,y+s*r*2.3,0],i%2?gold:lapis,s<0?gold:ivory);
    }
  });
  return (t,stretch)=>{
    beetle.rotation.z=.175*sin(12*t);
    wings.forEach((wing,i)=>wing.rotation.y=(i?1:-1)*(.46+.39*sin(31*t)));
    dust.scale.y=stretch;
  };
}

// Leave a glowing seam of exposed core between the twenty obsidian spikes.
function meteor(parent) {
  const core=new T.Mesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xff661b}));
  parent.add(core);
  const points=core.geometry.attributes.position;
  facets(core,tri=>{
    for(let i=0;i<points.count;i+=3) {
      const face=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(points,i+j));
      const center=face.reduce((sum,v)=>sum.add(v),new T.Vector3()).divideScalar(3);
      const rim=face.map(v=>v.lerp(center,.22));
      const peak=center.normalize().multiplyScalar(1.37);
      for(let j=0;j<3;j++)tri(rim[j],rim[(j+1)%3],peak,[ink,0x513456,0x2f223e][j],ink);
    }
  });
  const plume=facets(parent,tri=>{
    for(const s of [-1,1]) {
      tri([0,0,-.2],[s,0,-.2],[s*.94,3.45,-.2],0xff871c,red);
      tri([-s*.87,.22,0],[s*.87,.22,0],[s*.23,5.28,0],0xffbd29,red);
      tri([-s*.68,.26,.15],[s*.68,.26,.15],[s*.42,3.22,.15],ivory,0xffdb48);
      tri([s*1.38,2.27,0],[s*1.56,2.53,0],[s*1.42,3.23,0],0xffcb37,red);
    }
  });
  return (t,stretch)=>{
    core.rotation.z=t*6;
    plume.scale.y=stretch;
  };
}

// A pleated wrapper, two twists of buttercream and a cherry. Keep the
// wrapper upright enough to read at speed as the cupcake tumbles down.
function cupcake(parent) {
  const cake=facets(parent,tri=>{
    const band=(bottom,top,colors,pleats=0)=>{
      const edge=([y,r,lean=0],i)=>{
        const a=i*PI/12,d=r-(i%2)*pleats;
        return [lean+d*cos(a),y,d*sin(a)];
      };
      for(let i=0;i<24;i++){
        const a=edge(bottom,i),b=edge(bottom,i+1),c=edge(top,i+1),d=edge(top,i);
        const tint=colors[i%colors.length];
        tri(a,b,c,tint);
        tri(c,d,a,tint);
      }
    };
    const rows=[
      [-.92,0,[0x591530]],[-.88,.68,[0x661944]],
      [-.77,.74,[0xff3372,0xb60d57,0xff96ad,0xff5274]],
      [.02,.97,[0x9c214d]],[.12,1,[0x632133]],[.28,.95,[0xff9e31]],
      [.42,.87,[0xc85f4a]],[.51,.97,[0xffdfaa]],[.7,.89,[0xfffced]],
      [.78,.62,[0xf69d71]],[.88,.69,[0xfff3ce]],[1.03,.55,[0xffffff]],
      [1.14,.17,[0xeb2150]],[1.26,.31,[0xff1432]],[1.47,.25,[0xff563d]],[1.54,0]
    ];
    for(let i=1;i<rows.length;i++){
      const [y,r,palette]=rows[i-1];
      const lean=y=>y>.75?.11:0;
      band([y,r,lean(y)],[rows[i][0],rows[i][1],lean(rows[i][0])],palette,i===3?.1:0);
    }
    tri([.09,1.5,0],[.2,1.46,0],[.48,1.89,0],0x543146);
    tri([.26,1.65,0],[.67,1.71,0],[.81,1.5,0],0x339228,0x86e43a);
    spot(tri,.035,1.38,.31,.061,.075,ivory);
    for(let i=0;i<7;i++){
      const x=.75*cos(i*.88),y=.63+.1*sin(i*4);
      spot(tri,x,y,.97,.072,.066,[0x1bb8f2,0xff2861,0xa14ac9][i%3]);
    }
  });
  const sprinkles=facets(parent,tri=>{
    for(let i=0;i<15;i++){
      const x=1.16*cos(i*2.4),y=1.59+i*.185,s=.22*sin(i*7);
      const a=[x-.08,y,-.4],b=[x+.08,y,-.4],c=[x+s+.08,y+.33,-.4],d=[x+s-.08,y+.33,-.4];
      const color=[0xff375f,0xffd625,0x19ebff,ivory,0xb348ff][i%5];
      tri(a,b,c,color);tri(c,d,a,color);
    }
  });
  return (t,stretch)=>{
    cake.rotation.set(.1,.19*sin(9*t),.35*sin(11*t));
    sprinkles.scale.y=stretch;
  };
}

export function createProjectile(parent) {
  const root=new T.Group();
  parent.add(root);
  const target=facets(root,bullseye),pin=facets(root,warning);
  target.position.y=.045;
  const models={coconut,'spore drop':sporeDrop,'pulse bomb':pulseBomb,snowball,meteor,scarab,cupcake};
  const cache=new Map();
  let active;
  return (run,reduced)=>{
    const shot=run.projectile;
    root.visible=!!shot;
    if(!shot)return;
    const {x,top,age,y}=shot;
    root.position.set(x,top,0);
    target.scale.setScalar(reduced?1:1+.35*(1-age/IMPACT_TIME));
    pin.visible=y===null || y>top+4;
    pin.position.y=2.48+(reduced?0:.15*Math.cos(2*Math.PI*age/WARNING_TIME));
    const name=run.stage.hazard;
    if(active?.group.name!==name){
      if(active)active.group.visible=false;
      if(!cache.has(name)){
        const group=new T.Group();
        group.name=name;
        group.scale.setScalar(PROJECTILE_RADIUS);
        root.add(group);
        cache.set(name,{group,animate:models[name](group)});
      }
      active=cache.get(name);
    }
    active.group.visible=y!==null;
    if(y===null)return;
    active.group.position.y=y-top;
    const t=age-WARNING_TIME;
    active.animate(reduced?0:t,reduced?1:.68+.44*t/(IMPACT_TIME-WARNING_TIME));
  };
}
