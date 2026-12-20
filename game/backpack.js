import * as T from 'three';
import {patchById} from './patches.js';
import {patchArt} from './patch-art.js';

// Texture artwork is shared by the map, title, fitting room and course. Load
// only the designs Pip actually wears. The posed pack follows the jacket.
const textures=new Map();
function texture(id){
  if(!textures.has(id)){
    const svg=patchArt(patchById.get(id));
    const map=new T.TextureLoader().load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
    map.colorSpace=T.SRGBColorSpace;
    textures.set(id,map);
  }
  return textures.get(id);
}

export function createBackpack(part,torso){
  const pack=new T.Group();
  pack.name='Travel backpack';
  pack.position.set(0,.249,-.246);
  pack.scale.set(1.12,1.06,1);
  torso.add(pack);
  part(pack,(loft,oval)=>{
    const ink=0x142b44,hide=0x984424,honey=0xffab2b,flap=0xffcd4d;
    loft([ink,hide,0xcb6725,honey,ink,flap,honey],[
      [-.146,.16,.082],[-.127,.206,.12],[-.102,.222,.136],
      [.062,.222,.136],[.08,.22,.132],[.09,.23,.145],
      [.132,.216,.131],[.157,.172,.089],
    ],undefined,[],12);
    for(const s of [-1,1]){
      oval(hide,[s*.134,.033,.165],[.031,.17,.161],[0,0,s*.19]);
      oval(honey,[s*.132,.093,.251],[.036,.044,.035]);
      oval(ink,[s*.146,.103,-.103],[.019,.019,.016]);
    }
    oval(hide,[0,.083,-.137],[.032,.057,.012]);
    oval(flap,[0,.057,-.149],[.021,.021,.009]);
  });
  // Space the three pins along the curved pocket, facing out from its seams.
  const face=new T.PlaneGeometry(.143,.143);
  const pins=[-1,0,1].map(s=>{
    const pin=new T.Mesh(face,new T.MeshBasicMaterial({alphaTest:.44}));
    pin.name='Embroidered patch';
    pin.position.set(s*.163,-.006,s?-.107:-.141);
    pin.rotation.y=Math.PI-s*.68;
    pack.add(pin);
    return pin;
  });
  return ids=>{
    pack.visible=!!ids.length;
    pins.forEach((pin,i)=>{
      const id=ids.length===1 ? (i===1?ids[0]:null) :
        ids.length===2 ? (i===1?null:ids[i/2]) : ids[i];
      pin.visible=!!id;
      if(!id)return;
      const map=texture(id);
      if(pin.material.map===map)return;
      pin.material.map=map;
      pin.material.needsUpdate=true;
    });
  };
}
