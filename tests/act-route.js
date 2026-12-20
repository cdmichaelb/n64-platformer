import {route as haunt} from './haunt-route.js';
import {route as orbit} from './orbit-route.js';
import {route as ridge} from './ridge-route.js';
import {route as lantern} from './lantern-route.js';
import {route as reef} from './reef-route.js';
import {route as clock} from './clock-route.js';
import {route as dragon} from './dragon-route.js';
import {route as picnic} from './picnic-route.js';
import {route as picnicTwo} from './picnic-two-route.js';

const routes={9:haunt,10:orbit,11:ridge,12:lantern,13:reef,14:clock,15:dragon};

export function actRoute(stage,options={}){
  if(stage.id===16)return (stage.act===2?picnicTwo:picnic)(options);
  const {splash=false,listen=false}=options;
  const drive=routes[stage.id]();
  const offset=stage.start;
  // The original drivers seek to a checkpoint when x moves backwards.
  // Treat the second act's first frame as a return to the middle flag.
  if(offset)drive({player:{x:offset+1},clock:-1});
  return run=>{
    if(listen && run.clock<1.15)return {axis:0};
    const action=drive({player:{x:offset+run.player.x},clock:run.clock});
    if(splash && !run.falls && run.checkpoint===stage.flags[3])return {axis:1};
    return action;
  };
}
