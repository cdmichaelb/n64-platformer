import * as T from 'three';
import {createHero} from './hero.js';
import {createFollowCamera} from './follow-camera.js';
import {createGhostView} from './ghost-view.js';
import {createDashTrail} from './dash-trail.js';
import {createFlight} from './flight.js';
import {createScenery} from './scenery.js';
import {createGrotto} from './grotto.js';
import {createIslands,createPickups,particles} from './islands.js';
import {createProps} from './props.js';
import {contactShadow,waterSkims} from './surface-fx.js';
import {createWildlife} from './wildlife.js';
import {createBellCelebration} from './bell-celebration.js';
import {createHaze} from './haze.js';
import {createHollow} from './hollow.js';
import {createFungi} from './fungi.js';
import {createDesert} from './desert.js';
import {createJungle} from './jungle.js';
import {createCake} from './cake.js';
import {createParty} from './party.js';
import {createHaunt} from './haunt.js';
import {createOrbit,createBoostStrips} from './orbit.js';
import {createRidge} from './ridge.js';
import {createLantern} from './lantern.js';
import {createReef} from './reef.js';
import {createClock} from './clock.js';
import {createDragon} from './dragon.js';
import {createPicnic} from './picnic.js';
import {createNightLifts} from './night-lifts.js';
import {createRuins} from './ruins.js';
import {createVolcano} from './volcano.js';
import {createBasalt} from './basalt.js';
import {createAlps} from './alps.js';
import {createIce} from './ice.js';
import {createNeon} from './neon.js';
import {createCircuit} from './circuit.js';
import {createLifts,createWaterJets} from './lifts.js';
import {createProjectile} from './projectile.js';
import {createWeather} from './weather.js';
import {discoLights} from './cheat-art.js';

export function view() {
  const canvas=document.querySelector('#bay');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const camera=new T.PerspectiveCamera(36,1,.2,300);
  const scenes=new Map();
  const actors=new T.Group();
  const hemi=new T.HemisphereLight(0xfff9ef,0xb5c5ee,1.85);
  const sun=new T.DirectionalLight(0xfff0cc,2.05);
  actors.add(hemi,sun,sun.target);
  const disco=discoLights(actors,hemi,sun);
  renderer.shadowMap.type=T.PCFShadowMap;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-15,right:15,top:11,bottom:-11,near:.5,far:51});
  sun.shadow.normalBias=.019;
  sun.shadow.bias=-.00026;
  // Each course owns its environment. Cache it across retries and replays.
  function world(stage){
    const scene=new T.Scene();
    const props=stage.id===6?createRuins(scene,stage):stage.id===5?createBasalt(scene,stage):stage.id===4?createIce(scene,stage):stage.id===3?createCircuit(scene,stage):createProps(scene,stage);
    const coins=createPickups(scene,stage.items,stage.id>=5);
    let backdrop,terrain,lifts;
    if(stage.id>=9){
      const scenery=[createHaunt,createOrbit,createRidge,createLantern,createReef,createClock,createDragon,createPicnic];
      backdrop=scenery[stage.id-9](scene,stage);
      if(stage.boosts?.length)createBoostStrips(scene,stage);
      lifts=createNightLifts(scene,stage);
    } else if(stage.id===8){
      backdrop=createCake(scene,stage);
      lifts=createParty(scene,stage);
    } else if(stage.id===7){
      backdrop=createJungle(scene,stage);
      lifts=createWaterJets(scene,stage);
    } else if(stage.id===6){
      backdrop=createDesert(scene,stage);
    } else if(stage.id===5){
      backdrop=createVolcano(scene,stage);
    } else if(stage.id===4){
      backdrop=createAlps(scene,stage);
    } else if(stage.id===3){
      backdrop=createNeon(scene);
    } else if(stage.id===2){
      backdrop=createHollow(scene);
      terrain=createFungi(scene,stage);
      lifts=createLifts(scene,stage);
    } else {
      backdrop=createScenery(scene);
      const cave=createGrotto(scene);
      const plants=createIslands(scene);
      terrain=(t,run,reduced)=>{
        cave(t,camera);
        plants(t,run,reduced);
      };
    }
    const course={scene,backdrop,terrain,props,coins,lifts,
      weather:createWeather(scene,stage),wildlife:createWildlife(scene,stage)};
    scenes.set(stage,course);
    return course;
  }
  const fx=particles(actors);
  const projectile=createProjectile(actors);
  const hero=createHero();
  actors.add(hero.root);
  const ghostView=createGhostView(actors);
  const trail=createDashTrail(actors);
  function setOutfit(equipped){
    hero.setOutfit(equipped);
    trail.setTrail(equipped.trail);
  }
  const flight=createFlight(actors,hero);
  const shadow=contactShadow(actors,hero.boots);
  const skims=waterSkims(actors);
  const celebration=createBellCelebration(actors);
  const haze=createHaze(actors);
  function setGraphics(width,height,ratio,shadows){
    // Also switch the light so Three refreshes shadow shaders on cached courses.
    sun.castShadow=renderer.shadowMap.enabled=shadows;
    camera.aspect=width/height;
    camera.fov=camera.aspect<1.12 ? Math.min(66,36*1.12/camera.aspect) : 36;
    camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(width,height,ratio);
  }
  const followCamera=createFollowCamera();
  let t=0,skateTrail=0;
  function snap(x,y) {
    fx.clear();
    skims.clear();
    trail.clear();
    hero.resetMotion();
    followCamera.snap(x,y);
    skateTrail=0;
  }
  function motionEvent(type,x,y,strength,run,reduced){
    hero.motionEvent(type,strength);
    if(type==='win')return true; // The island's bell has its own display.
    return fx.motionEvent(type,x,y,strength,run,reduced);
  }
  function draw(dt,run,reduced,ghost) {
    const {player:p,stage,cheats}=run;
    const invisible=cheats.active('invisible'),bigHead=cheats.active('bigHead');
    const {scene,backdrop,terrain,props,coins,lifts,weather,wildlife}=scenes.get(stage)??world(stage);
    const forest=stage.id===2,city=stage.id===3,winter=stage.id===4,volcano=stage.id===5,desert=stage.id===6;
    const changed=actors.parent!==scene;
    if(changed){
      scene.add(actors);
      hemi.color.setHex(desert?0xfff9ed:volcano?0xffefd9:winter?0xe6f9ff:city?0xc9edff:forest?0xfff1e9:0xfff9ef);
      hemi.groundColor.setHex(desert?0xfbb185:volcano?0xff9272:winter?0x99baf6:city?0xb489ff:forest?0x9581d5:0xb5c5ee);
      sun.color.setHex(desert?0xffedc2:volcano?0xffe4b9:winter?0xffefdc:city?0xffe0ce:forest?0xffeacb:0xfff0cc);
    }
    t+=dt;
    const shade=stage.caveAmount(p.x);
    sun.intensity=volcano?1.95-.57*shade:winter?1.85-.8*shade:city?1.92-.34*shade:forest?1.85-.42*shade:2.05-.89*shade;
    hemi.intensity=volcano?1.83-.15*shade:winter?1.71-.2*shade:city?1.85-.14*shade:forest?1.8-.23*shade:1.85-.32*shade;
    hero.root.position.set(p.x,p.y,0);
    hero.root.visible=run.wait<=0;
    hero.update(dt,{...p,playable:true,time:t,idleSeconds:run.idleSeconds,island:stage.id,reduced,
      invisible,bigHead,fluff:cheats.active('fluff')});
    ghostView(dt,ghost,reduced);
    if(hero.root.visible && !invisible)trail.update(dt,p,reduced);
    else trail.clear();
    flight(dt,t,run,reduced);
    if (!invisible && !reduced && p.grounded && p.floor.mat==='ice' && run.wait<=0) {
      // A light trail follows the boot. Hard braking throws up more chips.
      const braking=p.facing*p.vx<0;
      skateTrail+=dt*Math.abs(p.vx)*(braking?7:2.7);
      while(skateTrail>=1) {
        skateTrail--;
        fx.burst(braking?'brake-ice':'glide-ice',p.x,p.y+.025,Math.sign(p.vx));
      }
    } else skateTrail=0;
    const under=p.grounded?p.floor:stage.floorAt(p.x);
    shadow(run,under,invisible);
    skims.update(dt,run,under,reduced || invisible);
    const {x:cx,y:cy,distance}=followCamera.update(dt,run,camera.aspect,reduced,bigHead && !invisible);
    camera.position.set(cx,cy+distance*2.6/18,distance);
    camera.lookAt(cx,cy,0);
    disco(cheats.active('disco'),reduced?0:t,camera,changed);
    sun.position.set(cx-10,cy+16,8);
    sun.target.position.set(cx,cy,0);
    backdrop(t,camera,reduced,run);
    haze(t,scene,run,reduced,shade);
    terrain?.(t,run,reduced);
    lifts?.(t,run,reduced,camera);
    props(t,run,reduced);
    wildlife(t,run,reduced);
    celebration(dt/run.speed,run,reduced);
    projectile(run,reduced);
    coins(t,run,reduced);
    weather(run,camera,reduced);
    fx.update(dt,reduced,invisible);
    renderer.render(scene,camera);
  }
  return {draw,snap,motionEvent,burst:fx.burst,splat:projectile.splat,renderer,setOutfit,setGraphics};
}
