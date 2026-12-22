import * as T from 'three';
import {createHero} from './hero.js';
import {Batch,cloud,flock,skiff} from './scenery.js';
import {deck,port} from './intro-set.js';
import {introKite} from './intro-kite.js';
import {introSky} from './intro-sky.js';
import {islandModel} from './world-map.js';
import {createAtlas} from './ending-atlas.js';
import {receiver,speakingMouth,supper,ferry} from './ending-props.js';
import {kiteParade} from './ending-kites.js';
import {creditsAt,festivalAt,hornTimes} from './ending-music.js';

const {sin,cos,PI,max,min}=Math;
const {smoothstep,lerp}=T.MathUtils;
const arc=(t,start,end)=>sin(PI*smoothstep(t,start,end));

// One set of models moves from the opening vista to the sea behind the ferry.
// Keep this set between replays, independent of map progress and weather.
export function createEndingScene(stages){
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const islands=stages.map(({id,name})=>{
    const model=islandModel(id,paint);
    model.group.name=name;
    return model;
  });
  const atlas=createAtlas(islands);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.06,450);
  const sky=introSky(scene),light=new T.DirectionalLight(0xffe6bd,2.31);
  light.position.set(-4,6,5);
  scene.add(light,new T.HemisphereLight(0xfff6e2,0xc1defa,1.96));
  scene.fog=new T.FogExp2(0xffecbe,.009);
  const pier=new T.Group(),channel=new T.Group(),flight=new T.Group(),parade=new T.Group();
  scene.add(pier,channel,flight,parade);
  const town=new Batch();
  port(town);
  town.mesh(pier,paint);
  const clouds=new Batch();
  for(let i=0;i<30;i++){
    const a=2.4*i;
    cloud(clouds,91*cos(a),5+21*(i%4)+4*cos(i),91*sin(a),.7+.42*cos(i*1.74),()=>.39+.33*sin(i*11));
  }
  const bank=clouds.mesh(scene,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));
  const birds=flock(scene,paint,-6,7,-20);
  const yachts=[0xff4456,0x128cff,0xffbf19].map(color=>{
    const b=new Batch();
    skiff(b,color);
    return b.mesh(pier,paint);
  });
  const table=new T.Group(),radio=receiver(),cast=ferry(channel,paint);
  table.position.set(-.79,deck,.01);
  pier.add(table);
  const steam=supper(table);
  const pip=createHero();
  const speak=speakingMouth(pip.head);
  pip.root.name='Pip';
  const shadow=new T.Mesh(new T.CircleGeometry(.54,24),
    new T.MeshBasicMaterial({color:0x732232,transparent:true,opacity:.36}));
  shadow.rotation.x=-PI/2;
  shadow.scale.y=.57;
  const kite=introKite(flight,paint),hand=new T.Vector3(),center=new T.Vector3();
  flight.scale.x=-1;
  let festival,lastPose;
  function attach(parent,item){
    if(item.parent!==parent)parent.add(item);
  }
  // Composition with a level horizon. All placements use fractions of
  // the actual frame, including the taller arrangement for phone screens.
  function frame(height,eye,horizon,anchor=.5){
    camera.position.set(0,eye,height/(2*Math.tan(PI/10)));
    camera.rotation.set(0,0,0);
    camera.setViewOffset(innerWidth,innerHeight,(.5-anchor)*innerWidth,(.5-horizon)*innerHeight,innerWidth,innerHeight);
  }
  function look(x,y,z,tx,ty,tz=0){
    camera.position.set(x,y,z);
    camera.lookAt(tx,ty,tz);
  }
  function castOnPier(t,dt,bonus,speaking){
    attach(pier,pip.root);
    attach(pier,shadow);
    attach(table,radio.root);
    radio.root.position.set(.31,.591,0);
    radio.root.rotation.y=.28;
    radio.root.scale.setScalar(1);
    steam(t);
    const air=max(0,14.43-t),brake=max(0,1-max(0,t-14.43)/.45);
    const x=.68+air*4+.18*air**2+.9*brake**2;
    const y=deck+.97*air+.089*air**2+.34*sin(air*1.88)*min(1,air*.45);
    const grip=1-smoothstep(t,14.7,16.25);
    pip.update(dt,{time:t,vx:-4*brake,vy:air?-1.25:0,grounded:air===0,facing:-1,stride:-x/.58});
    pip.root.position.set(x,y,0);
    const bank=.49*(1-smoothstep(t,10.36,11.67));
    pip.root.rotation.set(0,.16+bank+.31*(1-grip),-.14*grip);
    shadow.position.set(x,deck+.014,0);
    shadow.visible=air<2;
    shadow.material.opacity=.4*max(0,1-air/2);
    const toot=hornTimes.reduce((n,at)=>n+arc(t,at,at+.84),0);
    const glance=smoothstep(t,15.25,16.16)-smoothstep(t,17.4,18.32)+arc(t,20.92,22.41);
    const answer=speaking==='Pip'?sin(11*t)*.035:0;
    pip.head.rotation.x+=answer+.16*(1-grip)-.34*glance-.58*Number(bonus)+.28*arc(t,25.4,26.6);
    pip.head.rotation.y+=.53*glance-.27*(1-grip)+.49*Number(bonus)-.36*bank;
    pip.head.rotation.z+=.22*toot-.183*arc(t,21.71,24.44);
    const [reach,free]=pip.arms;
    free.rotation.z+=1.13*grip;
    reach.rotation.z=lerp(reach.rotation.z,-2.32,grip);
    reach.rotation.x=lerp(reach.rotation.x,.22,grip);
    if(bonus)free.rotation.z+=1.41*smoothstep(t,66.5,68.3)+.14*sin(t*7);
    if(flight.visible){
      reach.localToWorld(hand.set(0,-.26,.112));
      hand.x=-hand.x;
      center.set(-x+1.33+.34*sin(t*2.18),y+4.63+.21*cos(2.36*t),-.45);
      const turn=(1-smoothstep(t,10.5,11.24))*(1-smoothstep(camera.aspect,.5,1.65));
      kite(t+12,center,hand,-.37+.155*sin(t*2.13),.17*cos(2.31*t)-.76*turn);
    }
  }
  function home(t,dt,speaking){
    const aspect=camera.aspect;
    castOnPier(t,dt,false,speaking);
    const {x,y}=pip.root.position;
    if(t<11.04){
      // The opposite of the opening shot. Look along the pier toward
      // home as Pip banks into the sunset with Wind Star.
      const u=(t-8)/3.04;
      const wide=smoothstep(aspect,.5,1.65),pad=max(1,.52/aspect);
      look(x+lerp(15.8*pad,7.65,wide),y+3.62+2*cos(u*PI),lerp(4.3,11.7,wide),
        x-lerp(1.47,5.15,wide),y+1.98,-(1-wide)*.56);
      camera.rotateZ(-.06*sin(u*PI));
    }else if(t<15.56){
      const u=smoothstep(t,11.04,15.56);
      look(x-4.29*(1-u),y+1.18+1.64*(1-u),lerp(9.7,5.36,u)*max(1,.61/aspect),
        x-.31,y+lerp(1.82,.87,u));
    }else{
      const move=smoothstep(t,15.56,20),punch=arc(t,21.16,25.1);
      const distance=max(4.98-.77*move-.42*punch,5.09/aspect);
      look(-.69+.86*move,deck+1.41+.13*punch,distance,-.095+.12*move+.24*punch,deck+.82);
    }
    sky(t,camera,.07*(1-smoothstep(t,8,17)),.27);
  }
  function encore(t,dt,speaking){
    castOnPier(t,dt,true,speaking);
    const h=max(7.45,4.5/camera.aspect);
    frame(h,deck+.159*h,.648);
    // At the open end of the pier there's room to see every single sail.
    pier.position.x=-18;
    table.position.x=17.21;
    pip.root.position.x+=18;
    shadow.position.x+=18;
    radio.root.localToWorld(hand.set(.32,1.04,0));
    festival??=kiteParade(parade);
    festival(t-festivalAt,camera,hand);
    sky(t,camera,0,-.53);
  }
  function crossing(t,dt,index,summary){
    const aspect=camera.aspect,tall=aspect<1.1;
    const anchor=summary?(tall?.5:.745):.5;
    const h=summary?(tall?max(10.4,6.76/aspect):max(4.42,12.28/aspect)):max(6.92,7.42/aspect);
    const horizon=summary?(tall?.106:.47):.346;
    const eye=h*((summary?tall?.26:.788:.885)-horizon);
    frame(h,eye,horizon,anchor);
    const {boat}=cast;
    const u=(t-creditsAt)%4/4;
    boat.position.x=summary?0:.17*sin(t*1.41);
    cast.move(t,index,u);
    attach(boat,pip.root);
    attach(boat,shadow);
    attach(boat,radio.root);
    radio.root.position.set(-1.13,.7,0);
    radio.root.rotation.y=.19;
    radio.root.scale.setScalar(1.12);
    radio.signal(index===2?.66+.34*sin(t*11):0);
    const wave=summary?arc(t%6,0,2.3):index===1||index===7?arc(u,.12,.9):0;
    const turn=index===2?-1:1;
    pip.update(dt,{time:t,vx:0,vy:0,grounded:true,facing:1});
    pip.root.position.set(0,.694,.09);
    pip.root.rotation.set(0,-1.02+turn*.26,0);
    pip.head.rotation.y+=turn*(.35+.29*cos(t*1.69));
    pip.head.rotation.z+=.13*sin(t*2);
    pip.head.rotation.x-=.21*wave;
    pip.arms[0].rotation.z-=wave*(2.04+.34*sin(t*13));
    shadow.visible=true;
    shadow.position.set(0,.699,.136);
    shadow.material.opacity=.33;
    // Perspective places each island's waterline a fixed distance
    // above the deck, even when the frame is much taller than it is wide.
    islands.forEach(({group,animate},i)=>{
      const visible=summary?i===0:Math.floor(i/2)===index;
      group.visible=visible;
      if(!visible)return;
      attach(channel,group);
      const side=i%2?1:-1;
      const water=summary?(tall?.176:.568):tall?.492:.57;
      const depth=eye/(water-horizon);
      const slide=1-smoothstep(min(u,1-u),0,.148);
      const offset=summary?(tall?-.32:.09):side*((tall?.252:.283)+.51*slide)+.021*(.5-u);
      group.position.set(offset*aspect*depth,0,camera.position.z*(1-depth/h));
      const scale=summary?(tall?.022:.036):tall?.03:.045;
      group.scale.setScalar(depth*min(.041*aspect,scale));
      group.rotation.y=summary?-.18:.29*sin(u*PI-.96)+side*.093;
      animate?.(t);
    });
    const progress=smoothstep(t,creditsAt,festivalAt);
    sky(t,camera,summary?.09:.08+.87*sin(PI*progress),summary?-.48:lerp(-.62,.51,progress));
  }
  return {setOutfit:pip.setOutfit,draw(renderer,time,dt,{reduced,speaking,level,summary}){
    if(time<8 && !summary){
      atlas(renderer,reduced?(time<2.6?1.72:7):time,reduced);
      return;
    }
    const credits=!summary && time>=creditsAt && time<festivalAt;
    const index=credits?Math.floor((time-creditsAt)/4):0;
    const bonus=time>=festivalAt && !summary;
    const pose=summary?30:credits?creditsAt+index*4+2:bonus?(time<66.51?66.4:73.34):
      time<11.04?9.42:time<15.56?13.75:19.74;
    const t=reduced?pose:time;
    camera.aspect=innerWidth/innerHeight;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    pier.visible=!summary && !credits;
    channel.visible=!pier.visible;
    flight.visible=pier.visible && t<15.56;
    parade.visible=bonus;
    pier.position.x=0;
    table.position.x=-.79;
    const step=reduced?lastPose===pose?0:1:dt;
    lastPose=reduced?pose:undefined;
    speak(speaking==='Pip' && !reduced?level:0);
    radio.signal(speaking==='Gale'?(reduced?.8:level):0);
    scene.fog.density=channel.visible?.003:.009;
    if(channel.visible)crossing(t,step,index,summary);
    else if(bonus)encore(t,step,speaking);
    else home(t,step,speaking);
    yachts.forEach((boat,i)=>{
      boat.position.set(6+16*i+sin(t*.3+i)*4,.04*cos(t*1.94),-14-i*6);
      boat.rotation.z=.072*sin(t*1.74+i);
    });
    bank.material.color.setHex(channel.visible?0xffefe3:0xffbfba);
    bank.position.x=camera.position.x*.81+sin(t*.061)*4;
    birds(t);
    renderer.render(scene,camera);
  }};
}
