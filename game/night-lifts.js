import * as T from 'three';
import {Batch} from './scenery.js';

const {sin,cos,PI}=Math;
const navy=0x161347,ivory=0xffffec;

export function ghost(b){
  // Taper the folds of the sheet at its hem. Keep the eyes and hands
  // above the arrows so the contact point reads clearly even in motion.
  b.lathe(0,0,0,22,[[-.52,.68,0x13e2e1],[-.19,.61,0x68fff8],[.35,.61,0xabffff],
    [.63,.53,0xcbffff],[.82,.32,0xecffff],[.9,.05,0xffffff]],{stretch:.7});
  for(let i=0;i<9;i++){
    const a=i*2*PI/9;
    b.lathe(.51*cos(a),-.53,.35*sin(a),9,[[-.23,.045,0x00a6dc],[-.12,.16,0x11def3],
      [.05,.188,0x24efef],[.17,.125]]);
  }
  for(const side of [-1,1]){
    b.lathe(side*.55,.1,0,8,[[-.18,.06,0x19dfe9],[.02,.19,0x6cfff5,.16*side],
      [.27,.15,0xd0ffff,.3*side],[.39,.052,0xffffff,.31*side]]);
    const x=side*.224;
    b.lathe(x,.39,.39,9,[[-.142,.03,navy],[-.07,.087,navy],[.081,.088,navy],[.146,.03]]);
    b.lathe(x-.02,.45,.478,7,[[0,.031,0xffffff],[.05,.017,0xffffff]]);
    b.lathe(x*1.66,.236,.36,7,[[-.03,.074,0xff85b8],[.035,.072,0xffa6ca]]);
    b.tri([0,.16,.47],[0,.218,.47],[side*.114,.245,.47],navy);
  }
}

function star(b){
  const edge=(i,r,z)=>{
    const a=i*PI/5;
    const size=r*(i%2?.54:1);
    return [size*sin(a),size*cos(a),z];
  };
  for(let i=0;i<10;i++){
    for(const [r,s,z,h,c] of [[1.07,.955,-.12,.02,navy],[.955,.77,.02,.205,i%2?0xff8fcf:0xffdfeb],
                             [.77,.58,.205,.225,i%2?0xd927bd:0xff4bc5]]){
      b.quad(edge(i,r,z),edge(i+1,r,z),edge(i+1,s,h),edge(i,s,h),c);
    }
    b.tri(edge(i,.58,.225),edge(i+1,.58,.225),[0,0,.35],i%2?0x7022ce:0x9347fb);
  }
}

function flower(b){
  for(let i=0;i<9;i++){
    const a=i*PI*2/9,s=sin(a),c=cos(a);
    const pt=(u,v,d)=>[s*u+c*v,c*u-s*v,d];
    for(const side of [-1,1]){
      const outer=pt(.936,.106*side,.05),mid=pt(.68,.244*side,.13);
      b.tri(pt(.27,0,0),mid,pt(.79,0,.224),side>0?0xf83697:0xff70ae);
      b.quad(mid,outer,pt(.94,0,.06),pt(.79,0,.224),0xff98c3);
      b.tri(pt(.15,0,-.03),mid,pt(.94,0,.03),0xb31662);
    }
  }
  b.lathe(0,0,0,16,[[-.51,.12,0xcb5a17],[-.26,.45,0xff960f],[.17,.52,0xffcf15],
    [.43,.319,0xffee70],[.5,.08]],{stretch:.7});
}

function lantern(b){
  b.lathe(0,0,0,16,[[-.93,.114,0xffb422],[-.65,.067,navy],[-.57,.36,0xff372d],
    [-.42,.546,0xb71836],[-.38,.574,0xff6126],[-.05,.692,0xf92923],
    [.38,.579,0xaa122d],[.43,.546,0xff5931],[.59,.354,navy],[.713,.382,0xffbe1f],[.79,.35,0xffda57]]);
  for(const h of [-.41,.38])b.lathe(0,h,0,16,[[0,.606,0xffcb60],[.053,.574]]);
  b.lathe(0,.714,0,6,[[0,.034,navy],[.32,.034,goldTint]]);
}

const goldTint=0xffc832;
export function jellyfish(b){
  for(let i=0;i<7;i++){
    const x=(i-3)*.178,c=i%2?0xff6995:0x32f6f1;
    b.lathe(x,-.22,0,6,[[-.84+.14*sin(i),.031,c,.08],[-.58,.054,c,-.071],
      [-.26,.047,c,.047],[0,.058]]);
  }
  b.lathe(0,0,0,20,[[-.26,.68,0x431b94],[-.18,.8,0xf846ee],[-.056,.777,0x9559ff],
    [.33,.665,0xc16fff],[.58,.412,0xfe9cee],[.69,.08]],{stretch:.77});
  for(let i=-2;i<=2;i++)b.lathe(i*.211,.37-.036*i*i,.512,7,
    [[0,.06,0xbdfcff],[.087,.052,0xfffcf0]]);
}

function key(b){
  const point=(i,r,z)=>[r*sin(i*PI/10),.167+r*cos(i*PI/10),z];
  for(let i=0;i<20;i++){
    for(const [a,d,h,k,c] of [[.65,.65,-.17,.08,0x99451b],[.65,.551,.08,.16,0xffef9e],
      [.551,.43,.16,.16,goldTint],[.43,.43,.16,0,0xc45013],[.43,0,0,0,0x554097]]){
      b.quad(point(i,a,h),point(i+1,a,h),point(i+1,d,k),point(i,d,k),c);
    }
  }
  b.lathe(0,-1.16,0,8,[[0,.136,0xffad21],[.68,.132,0xffff94],[.76,.187,0xffd349]]);
  for(const h of [-1.08,-.813])b.quad([0,h,0],[.43,h,0],[.43,h+.169,0],[0,h+.169,0],goldTint);
}

function crystal(b){
  const tip=[0,-1.03,0],crown=[0,.94,0];
  const edge=i=>[.705*sin(i*PI/4),.203,.54*cos(i*PI/4)];
  for(let i=0;i<8;i++){
    b.tri(edge(i),edge(i+1),crown,i%2?0x8afcff:0x35ebff);
    b.tri(edge(i),edge(i+1),tip,i%2?0x0856da:0x008dff);
  }
  for(const side of [-1,1])b.tri([0,-.983,.038],[side*.69,.202,.012],[side*.55,.05,.222],0xc4ffff);
}

export function bee(b){
  b.lathe(0,0,0,18,[[-.83,.04,navy],[-.56,.31,0xffaa17],[-.47,.53,navy],
    [-.26,.69,0xffcc17],[.02,.76,navy],[.18,.745,0xffc417],[.46,.681,0xffdc45],
    [.73,.47,0xfff37c],[.81,.22,goldTint]],{stretch:.79});
  for(const s of [-1,1]){
    b.lathe(.28*s,.7,0,7,[[0,.047,navy],[.293,.036,navy,.153*s],[.36,.108,navy,.168*s],[.45,.046,navy,.169*s]]);
    b.lathe(.274*s,.47,.46,10,[[-.15,.061,navy],[-.079,.111,navy],[.078,.102,navy],[.144,.061]]);
    b.lathe(.27*s-.025,.53,.562,7,[[0,.04,ivory],[.04,.037,ivory]]);
    b.lathe(.422*s,.308,.45,8,[[0,.091,0xff7160],[.062,.085,0xff9a76]]);
    b.tri([0,.255,.602],[.112*s,.344,.584],[0,.33,.598],navy);
  }
}

export function beeWings(parent,material){
  for(const side of [-1,1]){
    const b=new Batch();
    for(const [tilt,size] of [[-.36,.74],[.66,1]]){
      const edge=(i,r)=>{
        const a=i*PI/7,u=size*(.48+.66*r*cos(a)),v=.33*r*sin(a);
        return [side*(u*cos(tilt)-v*sin(tilt)),u*sin(tilt)+v*cos(tilt),-.03*r];
      };
      for(let i=0;i<14;i++){
        b.quad(edge(i,1),edge(i+1,1),edge(i+1,.81),edge(i,.81),0x2884b3);
        b.tri(edge(i,0),edge(i,.81),edge(i+1,.81),i<7?ivory:0x92faff);
      }
    }
    const wing=b.mesh(parent,material);
    wing.position.set(side*.535,.21,-.16);
  }
}

// Each lift faces the player, with a tiny bob around the true collision point.
export function createNightLifts(scene,stage){
  const haunt=stage.id===9;
  const b=new Batch();
  const shape=[ghost,star,flower,lantern,jellyfish,key,crystal,bee][stage.id-9];
  shape(b);
  for(const s of [-1,1])for(const row of [0,1]){
    for(const fg of [false,true]){
      const x=s*(fg?.295:.37),y=(shape===bee?.056:haunt?-.04:shape===key?.39:.196)-row*.27;
      const z=(shape===lantern?.734:(shape===jellyfish||shape===bee)?.65:.55)+(fg?.02:0);
      const upper=y+(fg?.05:.13),lower=y-(fg?.062:.13);
      b.quad([0,upper,z],[x,upper-.175,z],[x,lower-.175,z],[0,lower,z],fg?0xfffee7:navy);
    }
  }
  const base=b.mesh(scene,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
  if(shape===bee)beeWings(base,base.material);
  const bodies=stage.spores.map(({x,y},i)=>{
    const obj=i?base.clone():base;
    if(i)scene.add(obj);
    obj.position.set(x,y,0);
    return obj;
  });
  return (time,run,reduced,camera)=>{
    for(const [i,point] of stage.spores.entries()){
      const obj=bodies[i];
      obj.visible=Math.abs(run.player.x-point.x)<26 && !run.spentSpores.has(point);
      if(!obj.visible)continue;
      const t=reduced?0:time*3.6+point.x;
      obj.position.y=point.y+.078*sin(t);
      obj.lookAt(camera.position);
      obj.rotateZ((haunt?.115:.195)*sin(.71*t));
      if(shape===bee)for(const wing of obj.children)
        wing.rotation.z=Math.sign(wing.position.x)*.34*sin(t*6);
    }
  };
}
