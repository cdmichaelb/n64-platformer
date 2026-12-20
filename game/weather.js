import * as T from 'three';

// Sky, low cloud and precipitation for each island. Frostbell's snow and
// aurora live in its alpine shaders. At night, picnic petals give way to pollen.
const climates={
   1:{kind:'sunshower',sky:0x533783,mist:0xffc797,rain:true,bow:true},
   2:{kind:'spores',sky:0x244369,mist:0x45ffc2,glow:true},
   3:{kind:'shower',sky:0x081c56,mist:0x5393f4,rain:true},
   4:{kind:'aurora'},
   5:{kind:'ash',sky:0x362d5a,mist:0xce9ca4},
   6:{kind:'dust',sky:0x833960,mist:0xffb16d},
   7:{kind:'monsoon',sky:0x133569,mist:0x58c9cd,rain:true},
   8:{kind:'sprinkles',sky:0x7859c4,mist:0xff9ad9,bow:true},
   9:{kind:'fog',sky:0x252262,mist:0xaacffa},
  10:{kind:'meteors',sky:0x230353,mist:0x8b37ed},
  11:{kind:'petals',sky:0xad4482,mist:0xffbf8e},
  12:{kind:'drizzle',sky:0x171249,mist:0xbc68fa,rain:true},
  13:{kind:'plankton',sky:0x014553,mist:0x00f5ac,glow:true},
  14:{kind:'steam',sky:0x452e62,mist:0xffc68a,glow:true},
  15:{kind:'flurry',sky:0x272c73,mist:0x7fd8ff},
  16:{kind:'petals',sky:0x723585,mist:0xff8a97,bow:true},
};
function climateFor(stage) {
  return stage.id===16 && stage.act===2
    ? {kind:'pollen',sky:0x423481,mist:0xff8a97,glow:true}
    : climates[stage.id];
}

// Pick either a warm or a cool front, with its own direction and timing.
// Once the run begins, even an unlimited number of falls can't reroll it.
export function pickWeather(stage,random=Math.random) {
  const phase=random();
  return {kind:climateFor(stage).kind,phase,warm:phase<.5};
}

function layer(group,geometry,options,order) {
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    ...options,transparent:true,depthWrite:false,
  }));
  mesh.renderOrder=order;
  mesh.frustumCulled=false;
  group.add(mesh);
  return mesh;
}

// The camera looks slightly down the lane. Place the bank behind its rear
// edge, so depth testing keeps the entire course and every pickup untouched.
function atmosphere(group,climate,uniforms) {
  layer(group,new T.PlaneGeometry(2,2),{
    uniforms:{...uniforms,
      sky:{value:new T.Color().setHex(climate.sky,T.LinearSRGBColorSpace)},
      mist:{value:new T.Color().setHex(climate.mist,T.LinearSRGBColorSpace)}},
    defines:{LOW_BANK:climate.kind==='fog',RAINBOW:!!climate.bow,SHAFTS:!!climate.glow},
    vertexShader:`
      varying vec2 screen;
      varying float height;
      void main(){
        screen=position.xy*.5;
        vec4 depth=projectionMatrix*vec4(0.,0.,-cameraPosition.z-5.,1.);
        // World height at this depth. Fade into the sea instead of cutting
        // off sharply where its surface comes through the sheet of mist.
        float y=position.y*depth.w/projectionMatrix[1][1];
        height=cameraPosition.y+viewMatrix[1][1]*y-viewMatrix[1][2]*depth.w;
        gl_Position=vec4(position.xy,depth.z/depth.w,1.);
      }`,
    fragmentShader:`
      varying vec2 screen;
      varying float height;
      uniform vec3 sky,mist;
      uniform float clock,aspect,wind,strength;
      void main(){
        vec2 p=vec2(screen.x*aspect,screen.y);
        float x=p.x+cameraPosition.x*.014-clock*wind*.017;
        float fold=.032*sin(8.*x)+.017*cos(19.*x+clock*.17)+.006*sin(37.*x);
        float h=p.y+fold;
        float haze=1.-smoothstep(-.19,.37,h);
        float wisp=1.-smoothstep(.02,.12,abs(h+.05+.03*cos(x*8.3)));
        vec3 color=mix(sky,mist,haze);
        float alpha=.4+.13*wisp-.14*haze;
        #ifdef LOW_BANK
          // Two offset crests curl along the gorge beneath the bridges.
          float low=1.-smoothstep(-.21,-.08,h);
          float curl=1.-smoothstep(.0,.065,abs(p.y+.21-fold+.036*sin(x*13.1)));
          color=mix(sky,mist,.3*haze+.58*low+.12*curl);
          alpha=.24+.48*low+.11*curl;
        #endif
        // The leading edge of a warm front catches the last sunset light.
        if(wind<0.)color=mix(color,vec3(.96,.35,.47),.29+.16*haze);
        #ifdef SHAFTS
          float ray=x-.27*p.y;
          float beam=pow(.5+.5*cos(19.*ray+.61*sin(ray*28.+clock*.3)),6.);
          color=mix(color,mist,.58*beam);
          alpha+=.12*beam;
        #endif
        #ifdef RAINBOW
          float r=length(p-vec2(-.09+wind*.07,-.33));
          float u=(r-.641)*21.;
          vec3 bow=.72+.28*cos(vec3(.0,2.1,4.2)+5.*(u-1.));
          float arc=smoothstep(-.17,.08,u)*(1.-smoothstep(.97,1.14,u));
          arc*=smoothstep(-.14,.13,p.y);
          color=mix(color,bow,arc*.95);
          alpha+=.17*arc;
        #endif
        gl_FragColor=vec4(color,alpha*strength*smoothstep(-3.35,-1.23,height));
      }`
  },-3);
}

// One batched field, wrapped well outside the viewport. All of the flecks
// move in world space behind Pip, including on high jumps and long courses.
function precipitation(group,climate,uniforms) {
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
  const {kind,rain,glow}=climate;
  geometry.instanceCount=kind==='meteors'?84:rain?1250:620;
  return layer(group,geometry,{
    uniforms,defines:{
      SHOWERS:!!rain,LUMINOUS:!!glow,DUST:kind==='dust',ASH:kind==='ash',
      SPRINKLES:kind==='sprinkles',PETALS:kind==='petals',METEORS:kind==='meteors',
    },
    vertexShader:`
      uniform float clock,wind,strength,aspect;
      varying vec2 d;
      varying vec4 tint;
      float hash(float n){
        n=fract(n*.1031);
        n*=n+33.33;
        return fract(n*(n+n));
      }
      void main(){
        float n=float(gl_InstanceID)+1.;
        float id=hash(n*14.6);
        float t=clock*(.72+.55*id);
        vec2 wrap=vec2(max(72.,aspect*26.),48.);
        vec2 p=wrap*vec2(hash(n),hash(n*72.1));
        float z=-2.8-9.*hash(n*7.84);
        vec2 size=vec2(.084,.086);
        vec2 speed=vec2(.91*wind,-1.43);
        vec3 color=vec3(.94,.99,1.);
        float sway=.55;
        float angle=.0;
        float alpha=.84;
        #ifdef SHOWERS
          size=vec2(.026,.38);
          speed=vec2(3.3*wind,-16.);
          angle=.204*wind;
          sway=.0;
          alpha=.64;
        #elif defined(METEORS)
          size=vec2(.043,1.72);
          speed=vec2(-10.,-6.);
          angle=-1.03;
          color=vec3(.67,.88,1.);
          sway=.0;
        #elif defined(DUST)
          size=vec2(.29,.026);
          speed=vec2(5.*wind,.17);
          color=vec3(1.,.93,.69);
        #elif defined(LUMINOUS)
          size=vec2(.28);
          speed=vec2(.39*wind,.79);
          color=mix(vec3(.39,1.,.87),vec3(1.,.96,.66),id);
          alpha=.77+.22*sin(2.*t+n);
        #elif defined(ASH)
          size=vec2(.12,.083);
          angle=t+n;
          color=mix(vec3(.22,.14,.27),vec3(1.,.86,.73),step(.52,id));
        #elif defined(PETALS) || defined(SPRINKLES)
          size=vec2(.102,.184);
          speed.x=2.1*wind;
          angle=t*2.7+n;
          color=mix(vec3(1.,.48,.66),vec3(1.,.98,.89),id);
          #ifdef SPRINKLES
            size.x=.048;
            if(id<.34)color=vec3(.29,.96,.94);
          #endif
        #endif
        p+=speed*t+sway*vec2(sin(n+t*1.4),.37*cos(n+t));
        p=cameraPosition.xy+mod(p-cameraPosition.xy,wrap)-.5*wrap;
        d=position.xy;
        vec2 offset=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(d*size)*(.63+.52*id);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+offset,z,1.);
        tint=vec4(color,alpha*strength);
      }`,
    fragmentShader:`
      varying vec2 d;
      varying vec4 tint;
      void main(){
        float a=1.-smoothstep(.34,1.,length(d));
        #ifdef LUMINOUS
          a=.34*pow(max(0.,1.-length(d)),2.)+1.-smoothstep(.08,.36,length(d));
        #elif defined(SHOWERS) || defined(METEORS)
          a=(1.-abs(d.x))*(.5-.5*d.y);
        #endif
        gl_FragColor=vec4(tint.rgb,a*tint.a);
      }`
  },-2);
}

// Wet neon decks reflect the magenta and cyan strips in broken columns.
// Keep the water film below Pip's shadow, the launch plates and red targets.
function wetRoofs(group,stage,uniforms) {
  const vertices=[];
  for(const {left,right,top} of stage.spans) {
    const l=left+.24,r=right-.24,y=top+.012;
    vertices.push(l,y,1.4,r,y,1.4,r,y,-1.4,l,y,1.4,r,y,-1.4,l,y,-1.4);
  }
  const roofs=new T.BufferGeometry();
  roofs.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  layer(group,roofs,{
    uniforms,
    vertexShader:`
      varying vec2 deck;
      void main(){
        deck=position.xz;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 deck;
      uniform float clock,strength;
      void main(){
        float x=deck.x+.18*deck.y+.056*sin(deck.y*27.+clock*3.4);
        float glint=.5+.5*sin(4.1*x+.65*sin(13.*x+clock*.42)+1.7*cos(x*2.1));
        vec3 light=mix(vec3(.21,.98,1.),vec3(1.,.27,.78),smoothstep(-.4,.4,sin(x*2.4)));
        float line=.43+.19*cos(deck.y*21.+clock*4.+cos(x*1.37));
        float edge=1.-smoothstep(1.,1.4,abs(deck.y));
        gl_FragColor=vec4(light,(.16+line*glint*glint)*edge*strength);
      }`
  },-1);
}

export function createWeather(scene,stage) {
  const climate=climateFor(stage);
  if(climate.kind==='aurora')return ()=>{}; // Handled in createAlps.
  const uniforms={clock:{value:0},aspect:{value:1},wind:{value:1},strength:{value:1}};
  let group,field;
  return (run,camera,reduced)=>{
    const {weather}=run;
    if(!weather){
      if(group)group.visible=false;
      return;
    }
    if(!group){
      group=new T.Group();
      scene.add(group);
      atmosphere(group,climate,uniforms);
      if(climate.kind!=='fog')field=precipitation(group,climate,uniforms);
      if(stage.id===3)wetRoofs(group,stage,uniforms);
    }
    const t=reduced?0:run.clock/run.speed;
    const open=1-stage.caveAmount(camera.position.x);
    const phase=weather.phase;
    const pulse=Math.cos(t*(.24+.13*phase)+phase*2-1);
    uniforms.clock.value=t+phase*11;
    uniforms.strength.value=open*(.62+.38*pulse);
    uniforms.aspect.value=camera.aspect;
    uniforms.wind.value=weather.warm?-1:1;
    group.visible=open>0;
    if(field)field.visible=!reduced;
  };
}
