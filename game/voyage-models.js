import {Batch} from './scenery.js';

const {sin,cos,PI}=Math;
const tau=2*PI;

// Whitewashed windmill with a brick base, thatch cap and cloth stretched
// across four wood-framed sails. Only the sails need a separate pivot.
export function mill(b,group,paint,x,y,z,s,roof=0xe13b25){
  const oak=0x74372b,trim=0x186581;
  const p=(u,v,d)=>[x+u*s,y+v*s,z+d*s];
  const rows=[[0,1.34,0xaf4831],[.81,1.21,trim],[.94,1.34,0xffedcb],[1.07,1.3,0xfff3cd],
    [2.54,1.07,trim],[2.69,1.16,0xffefce],[3.65,.94,oak],[3.81,1.2,roof],
    [4.26,1.01,roof],[4.88,.23,trim],[5.01,.11,0xffc835]];
  b.lathe(x,y,z,12,rows.map(([h,r,c])=>[h*s,r*s,c]),{phase:PI/12});
  b.quad(p(-.29,0,1.31),p(.29,0,1.31),p(.29,.79,1.31),p(-.29,.79,1.31),oak);
  for(const u of [-.43,.43]){
    b.quad(p(u-.17,1.47,1.19),p(u+.17,1.47,1.19),p(u+.17,2.16,1.19),p(u-.17,2.16,1.19),trim);
    b.quad(p(u-.12,1.81,1.2),p(u+.12,1.81,1.2),p(u+.12,2.09,1.2),p(u-.12,2.09,1.2),0xffac28);
  }
  const sail=new Batch();
  for(let j=0;j<4;j++){
    const a=j*PI*.5,at=(r,u,d=0)=>[r*sin(a)+u*cos(a),r*cos(a)-u*sin(a),d];
    const strip=(r,t,u,v,c,d)=>sail.quad(at(r,u,d),at(r,v,d),at(t,v,d),at(t,u,d),c);
    strip(0,2.71,-.06,.063,oak,0);
    strip(.74,2.66,-.62,-.06,0xfffcec,.01);
    strip(2.43,2.56,-.62,-.06,roof,.02);
    strip(.72,2.69,-.634,-.59,oak,.02);
    for(const r of [.74,1.19,1.7,2.18,2.65])strip(r,r+.041,-.67,.07,oak,.03);
  }
  sail.lathe(0,-.2,0,7,[[0,.21,oak],[.4,.22,0xffcc42]]);
  const blades=sail.mesh(group,paint);
  blades.position.set(...p(0,3.27,1.41));
  blades.scale.setScalar(s);
  return t=>{blades.rotation.z=x-.67*t;};
}

export function paper(b,x,y,z,s,color=0xff301e){
  const ink=0x291841;
  b.lathe(x,y,z,8,[[0,.26*s,ink],[.13*s,.3*s,color],[.32*s,.49*s,0xff9447],
    [.67*s,.49*s,color],[.9*s,.3*s,ink],[s,.25*s,ink]]);
}

export function pagoda(b,x,y,z,s,floors=4){
  const red=0xd52635,ink=0x212451,gold=0xffb629;
  const p=(u,v,d)=>[x+s*u,y+s*v,z+s*d];
  for(let j=0;j<floors;j++){
    const h=j*1.27,r=1.32-.164*j;
    b.lathe(...p(0,h,0),4,[[0,1.41*r*s,red],[.14*s,1.41*r*s,0xff9342],
      [.78*s,r*1.41*s,ink]],{phase:PI/4});
    for(let i=-2;i<=2;i++){
      const u=i*r*.433;
      b.quad(p(u-.071,h,r),p(u+.071,h,r),p(u+.071,h+.8,r),p(u-.071,h+.8,r),red);
    }
    // Sweep the ends of each overhang upward at the hips.
    const w=r+.71;
    for(let k=0;k<4;k++){
      const a=k*PI/2;
      const tile=(u,d,height)=>p(w*(u*cos(a)+d*sin(a)),h+height,w*(d*cos(a)-u*sin(a)));
      const e=(u,v)=>tile(u,1,.73+.44*u**4+v);
      for(let i=-4;i<4;i++){
        const l=i/4,r=(i+1)/4;
        b.quad(e(l,0),e(r,0),e(r,.078),e(l,.078),gold);
        b.quad(e(l,.078),e(r,.078),tile(r*.46,.46,1.38),tile(l*.46,.46,1.38),
          i%2?0x285284:0x206399);
      }
      if(j===floors-1)b.tri(tile(-.46,.46,1.38),tile(.46,.46,1.38),p(0,h+1.94,0),ink);
    }
    for(const side of [-1,1])paper(b,...p(side*(r+.47),h+.34,r+.49),s*.54);
  }
  b.lathe(...p(0,floors*1.27+.51,0),7,[[0,.178*s,gold],[.33*s,.21*s,gold],[1.28*s,.016*s]]);
}

export function fanCoral(b,x,y,z,s,color){
  const p=(u,v)=>[x+s*u,y+s*v,z+.13*s*sin(u*7)];
  function twig(...points){
    const at=(i,d)=>p(points[i][0]+d*points[i][2],points[i][1]);
    for(let j=1;j<points.length;j++)b.quad(at(j-1,-1),at(j-1,1),at(j,1),at(j,-1),color,1+j*.092);
  }
  twig([0,0,.19],[-.07,.8,.146],[.11,1.28,.09],[-.1,1.66,.084],[0,2.12,.042]);
  for(const side of [-1,1]){
    twig([0,.39,.16],[side*.68,.92,.126],[side*.69,1.25,.09],[side*.93,1.61,.046]);
    twig([side*.68,.87,.14],[side*.97,1.02,.07],[side*1.16,1.39,.046]);
    twig([0,1.13,.14],[.39*side,1.53,.08],[.46*side,1.91,.045]);
  }
}

// A rose window of coloured lancets divided by dark tracery.
export function cathedral(b,x,y,z,s){
  const stone=0x5987a3,ink=0x112c61,sun=0xffcd54;
  const p=(u,v,d=0)=>[x+s*u,y+s*v,z+s*d];
  const ring=(a,r,d=0)=>p(cos(a)*r,3.38+sin(a)*r,d);
  for(let j=0;j<24;j++){
    const a=j*tau/24,c=(j+1)*tau/24;
    for(const [r,w,color] of [[0,.38,sun],[.38,.51,ink],[.51,1.59,ink],[1.59,1.72,sun],[1.72,1.95,stone]]){
      b.quad(ring(a,r),ring(a,w),ring(c,w),ring(c,r),color,.94+.24*sin(a));
    }
    if(j%2)continue;
    const l=ring(c-.203,1.13,.021),r=ring(c+.203,1.13,.021);
    b.tri(l,ring(c,.48,.021),r,j%4?0x00f9ed:0xff44c4);
    b.tri(l,r,ring(c,1.57,.021),j%4?0x99ffff:0xffb0c3);
  }
  for(const side of [-1,1]){
    for(const [u,h] of [[2.2,3.92],[1.24,2.3]]){
      b.lathe(...p(side*u,0,0),8,[[0,.58*s,ink],[.34*s,.51*s,stone],[.44*s,.41*s,0x90c4cf],
        [(h-.38)*s,.34*s,stone],[(h-.31)*s,.47*s,ink],[(h-.11)*s,.48*s,sun],
        [h*s,.47*s,0x226794],[(h+1.09)*s,.04*s,sun]]);
    }
    b.quad(p(1.31*side,.82,-.09),p(0,1.81,-.09),p(0,2.15,-.09),p(1.31*side,1.71,-.09),stone);
  }
}
