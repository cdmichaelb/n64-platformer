import * as T from 'three';
import {pageOf,pageSize} from './map-layout.js';

// Seamless rounded cloud tops in red, independent noise for wind in green.
// Build the relief just once. The shader moves banks at different depths.
export function cloudRelief(){
  const size=256,data=new Uint8Array(size*size*4);
  let seed=613;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let i=1;i<data.length;i+=4)data[i]=random()*256;
  for(let i=0;i<155;i++){
    const x=random()*size,y=random()*size,r=9+random()*18,h=.48+random()*.52;
    for(let v=Math.floor(y-r);v<=y+r;v++)for(let u=Math.floor(x-r);u<=x+r;u++){
      const k=4*((v&255)*size+(u&255));
      const z=1-((u-x)**2+(v-y)**2)/(r*r);
      if(z>0)data[k]=Math.max(data[k],255*h*Math.sqrt(z));
    }
  }
  const tile=new T.DataTexture(data,size,size);
  tile.wrapS=tile.wrapT=T.RepeatWrapping;
  tile.magFilter=tile.minFilter=T.LinearFilter;
  tile.needsUpdate=true;
  return tile;
}

// Draw one channel and its forks into a small light map at strike time.
// Keep it stable while the surrounding clouds light up and fade.
function lightning(){
  const canvas=document.createElement('canvas');
  canvas.width=768;
  canvas.height=512;
  const ctx=canvas.getContext('2d');
  const texture=new T.CanvasTexture(canvas);
  texture.generateMipmaps=false;
  texture.minFilter=T.LinearFilter;
  function strike(ground){
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='black';
    ctx.fillRect(0,0,768,512);
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap=ctx.lineJoin='round';
    const sign=Math.random()<.5?-1:1;
    const start=ground?[384+sign*96,75]:[98,256-sign*58];
    const end=ground?[384,417]:[670,256+sign*58];
    const jitter=()=>Math.random()*2-1;
    function arc(a,b,depth,width){
      const path=new Path2D();
      path.moveTo(...a);
      function split([x,y],[u,v],n){
        if(!n){path.lineTo(u,v);return;}
        const f=.5+.17*jitter(),w=.27*jitter();
        const mid=[x+(u-x)*f+(v-y)*w,y+(v-y)*f-(u-x)*w];
        split([x,y],mid,n-1);
        split(mid,[u,v],n-1);
        if(width>2 && n===depth-2 && Math.random()<.84){
          const tip=[mid[0]+jitter()*114,mid[1]+jitter()*78+32];
          arc(mid,tip,4,1.55);
        }
      }
      split(a,b,depth);
      for(const [scale,color] of [[6,'#091034'],[2.6,'#2759cb'],[1,'#fff']]){
        ctx.strokeStyle=color;
        ctx.lineWidth=width*scale;
        ctx.stroke(path);
      }
    }
    arc(start,end,6,3.35);
    for(const [x,y] of ground?[start]:[start,end]){
      const halo=ctx.createRadialGradient(x,y,0,x,y,114);
      halo.addColorStop(0,'#8abfff');
      halo.addColorStop(.35,'#384fa2');
      halo.addColorStop(1,'#000');
      ctx.fillStyle=halo;
      ctx.fillRect(x-114,y-114,228,228);
    }
    if(ground){
      // A splash of light and a flattened reflection mark the impact.
      ctx.strokeStyle='#c7faff';
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.ellipse(...end,45,9,0,0,2*Math.PI);
      for(let i=0;i<12;i++){
        ctx.moveTo(...end);
        ctx.lineTo(384+jitter()*43,414-Math.random()*43);
      }
      ctx.stroke();
    }
    texture.needsUpdate=true;
  }
  return {texture,strike};
}

export function mapStorm(scene,centers,span,time,initialUnlocked,finalCleared){
  const count=centers.length,clear=new Float32Array(count);
  const complete=(open,finished)=>open===count && finished?pageOf(count)+1:pageOf(open);
  let swept=complete(initialUnlocked,finalCleared);
  const sweep={value:0},unfinished={value:initialUnlocked-1};
  // Start saved islands clear. New unlocks animate only while the map is visible.
  clear.fill(1,0,initialUnlocked);
  const bolt=lightning(),flash=new T.Vector4();
  const storm=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    uniforms:{span:{value:span},centers:{value:centers},time,clear:{value:clear},sweep,unfinished,
      relief:{value:cloudRelief()},bolt:{value:bolt.texture},flash:{value:flash}},
    vertexShader:`
      uniform vec2 span;
      varying vec2 p;
      void main(){
        p=position.xy*.5*span;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform vec2 centers[${count}];
      uniform float clear[${count}],time,sweep;
      uniform int unfinished;
      uniform vec2 span;
      uniform vec4 flash;
      uniform sampler2D relief,bolt;
      varying vec2 p;
      float noise(vec2 v){
        vec2 f=fract(v);
        return texture2D(relief,(floor(v)+f*f*(3.-2.*f)+.5)/256.).g;
      }
      float pillows(vec2 v){
        return texture2D(relief,v).r;
      }
      // Bias the midpoint toward the winning island to leave a soft
      // cloud bank around the original clearing of its unfinished neighbor.
      float cloudEdge(float won,float remaining){
        return .78*(sqrt(won)-sqrt(remaining))+1.4;
      }
      float rain(vec2 v){
        // Parallel paths sheared by the wind, with unequal lengths and gaps.
        v.x+=.41*v.y;
        v.y+=time*15.;
        v*=vec2(.81,.25);
        v.y+=fract(floor(v.x)*.618);
        vec2 cell=floor(v);
        float n=texture2D(relief,(cell+.5)/256.).g;
        vec2 d=abs(fract(v)-vec2(.18+.64*fract(n*19.),.25+.5*fract(n*31.)));
        return smoothstep(.73,.97,n)*(1.-smoothstep(0.,.054,d.x))
          *(1.-smoothstep(0.,.1+.13*fract(n*53.),d.y));
      }
      void main(){
        // The storm blankets open water. Cut out the islands and the
        // channels between them only as they become accessible.
        float sea=1.e6,sky=1.e6,channel=1.e6;
        int first=unfinished/${pageSize}*${pageSize};
        float won=1.e6,latest=1.e6,remaining=1.e6;
        vec2 previous=vec2(0.);
        for(int i=0;i<${count};i++){
          vec2 v=p-centers[i]*vec2(1.,-.5);
          vec2 delta=(v-vec2(0.,1.3))*vec2(1.,1.42);
          float cover=1.-clear[i];
          float d=dot(delta,delta);
          sea=min(sea,d+380.*cover*cover);
          sky=min(sky,d+380.*clear[i]*clear[i]);
          // Only islands on this page compete for the surrounding water.
          if(i>=first && i<first+${pageSize}){
            if(i>=unfinished)remaining=min(remaining,d);
            else if(i==unfinished-1)latest=d;
            else won=min(won,d);
          }
          if(i>0){
            vec2 leg=previous-v;
            vec2 line=v+leg*clamp(-dot(v,leg)/max(.001,dot(leg,leg)),0.,1.);
            channel=min(channel,dot(line,line)+100.*cover*cover);
          }
          previous=v;
        }
        sea=sqrt(sea);
        sky=sqrt(sky);
        if(sea<5.45)discard;

        vec2 wind=vec2(.47,-.06)*time;
        vec2 q=(p-wind)*vec2(1.,1.46);
        float air=noise(q*.115);
        float eddy=noise(q*.32+wind*.22);
        vec2 uv=(q+vec2(air,eddy)*1.34)/49.;
        float low=pillows(uv);
        float high=pillows(uv*2.42-wind*.018);
        float bank=.64*low+.22*high+.14*eddy;
        float rim=max(0.,low-pillows(uv+vec2(-.008,.013)));
        float fringe=max(0.,high-pillows(uv*2.42-wind*.018+vec2(-.01,.017)));
        float turbulence=5.2*(bank-.49)+1.55*(air-.5);
        float shore=min(sea-9.4,sqrt(channel)-5.4)+turbulence;
        // Spread the new clearing out from the winning island as its
        // neighbor unlocks. Keep all previously cleared water visible.
        float edge=cloudEdge(min(won,latest),remaining);
        float progress=clear[unfinished];
        if(progress<1.){
          float oldEdge=cloudEdge(won,min(remaining,latest));
          float radius=mix(7.,length(span),progress*progress);
          edge=min(oldEdge,max(edge,sqrt(latest)-radius));
        }
        shore=min(shore,edge+turbulence);
        shore=max(6.94-sky,min(sea-7.56,shore));
        // Sweep the remaining banks out to sea after the page's last win.
        float front=(sweep-.5)*(span.x+12.);
        shore=min(shore,p.x-front+turbulence);
        float fog=smoothstep(-1.86,.91,shore);
        float light=clamp(.65*bank+.57*air+.13*eddy-.26,0.,1.);
        vec3 color=mix(vec3(.043,.063,.17),vec3(.22,.31,.54),light);
        color+=vec3(.24,.32,.42)*(.75*rim+.37*fringe);
        color+=vec3(.035,.011,.089)*sin(q.x*.12+air*3.);
        color+=vec3(.25,.47,.54)*(1.-smoothstep(-.76,2.7,shore));
        color+=vec3(.16,.24,.36)*rain(p);

        if(flash.z>0.){
          vec2 v=p-flash.xy;
          vec2 lightPos=vec2(v.x*(1.-.49*flash.w),v.y);
          float bloom=exp(-.042*dot(lightPos,lightPos));
          vec2 impact=v+vec2(0.,5.);
          bloom+=(1.-flash.w)*1.3*exp(-.43*dot(impact,impact));
          vec2 uvBolt=v/vec2(24.,16.);
          float fade=1.-smoothstep(.4,.5,max(abs(uvBolt.x),abs(uvBolt.y)));
          color+=flash.z*(vec3(.33,.48,.89)*bloom*(.44+bank+rim)
                           +fade*texture2D(bolt,uvBolt+.5).rgb);
        }
        gl_FragColor=vec4(color,fog);
      }`,
  }));
  storm.name='Storm';
  storm.frustumCulled=false;
  storm.renderOrder=10;
  scene.add(storm);

  let next=1.8,age=1,ground=false;
  return (dt,reduced,unlocked,viewPage=0,finished=false)=>{
    const step=reduced?1:dt*1.16;
    for(let i=0;i<count;i++)
      clear[i]=i<unlocked-1?1:i<unlocked?Math.min(1,clear[i]+step):Math.max(0,clear[i]-step);
    const targetPages=complete(unlocked,finished);
    swept=reduced?targetPages:Math.min(targetPages,Math.max(swept,targetPages-1)+dt*.95);
    // Keep the outgoing clearings during a sweep. Continuing directly
    // to the next stage can also put the camera on the new page already.
    unfinished.value=Math.min(unlocked,(Math.ceil(viewPage)+1)*pageSize)-1;
    sweep.value=T.MathUtils.smoothstep(swept-viewPage,0,1);
    storm.visible=sweep.value<1;
    const revealed=clear[unlocked-1]===1 && swept===targetPages;
    flash.z=0;
    if(reduced || !storm.visible || unlocked===count){age=1;return revealed;}
    age+=dt;
    next-=dt;
    if(next<=0){
      const visible=centers.slice(unlocked).filter(p=>Math.abs(p.x)<span.x*.5);
      if(!visible.length){next=1.8;return revealed;}
      const target=visible[Math.floor(Math.random()*visible.length)];
      ground=!ground;
      bolt.strike(ground);
      const limit=Math.max(0,span.x*.5-(ground?6:11));
      const x=T.MathUtils.clamp(target.x+Math.random()*3-1.5,-limit,limit);
      const y=Math.min(-target.y*.5+(ground?5:1.8),span.y*.5-8);
      flash.set(x,y,0,ground?0:1);
      next=2.9+Math.random()*2.6;
      age=0;
    }
    // Local illumination only, one short pulse and a longer afterglow.
    flash.z=1-T.MathUtils.smoothstep(age,.09,.68);
    return revealed;
  };
}
