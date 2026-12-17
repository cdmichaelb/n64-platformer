import * as T from 'three';
import {Batch,palm} from './scenery.js';
import {oasis,pyramid} from './map-desert.js';

const {sin,cos}=Math;

function atmosphere(scene,uniforms) {
  const vertexShader=`
    varying vec2 uvSky;
    void main(){
      uvSky=position.xy*.5;
      gl_Position=vec4(position.xy,1.,1.);
    }`;
  const common=`
    varying vec2 uvSky;
    uniform float clock,aspect,storm,pan;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
      q+=dot(q,q.yzx+19.19);
      return fract((q.x+q.y)*q.z);
    }`;
  const plane=new T.PlaneGeometry(2,2);
  const sky=new T.Mesh(plane,new T.ShaderMaterial({
    uniforms,vertexShader,depthWrite:false,
    fragmentShader:common+`
      void main(){
        vec2 p=uvSky*vec2(aspect,1.);
        vec3 sky=mix(vec3(1.,.77,.46),vec3(1.,.96,.73),smoothstep(-.06,.15,p.y));
        sky=mix(sky,vec3(.26,.82,.951),smoothstep(.05,.41,p.y));
        sky=mix(sky,vec3(.07,.44,.86),smoothstep(.27,.61,p.y));
        float dusk=smoothstep(480.,895.,pan);
        vec3 sunset=mix(vec3(1.,.82,.35),vec3(1.,.39,.28),smoothstep(.02,.29,p.y));
        sunset=mix(sunset,vec3(.32,.171,.61),smoothstep(.23,.53,p.y));
        sky=mix(sky,sunset,dusk);
        float r=length(p-vec2(-min(.41,.27*aspect),.284-.093*dusk));
        sky+=vec3(.59,.25,.051)*exp(-r*r*14.)+.12*exp(-abs(r-.146)*140.);
        for(int i=0;i<3;i++){
          float a=float(i),x=p.x*.73+.41*a+pan*.002+clock*.011;
          float h=p.y-.17-.064*a-.013*sin(11.*x);
          float w=.019+.013*sin(21.*x)+.009*sin(42.*x);
          float plume=(1.-smoothstep(0.,.007,max(-h,h-w)))*smoothstep(.17,.64,sin(7.*x));
          sky=mix(sky,vec3(1.,.97,.84),plume*.43);
        }
        sky=mix(sky,vec3(1.,.995,.823),1.-smoothstep(.084,.086,r-.025*dusk));
        gl_FragColor=vec4(mix(sky,vec3(.99,.64,.29),storm*.55),1.);
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=70;
  scene.add(sky);
  // Transparent sheets of hot dust blow over the playfield. Most of the
  // density is on the skyline and the lower edge, away from jump targets.
  const gust=new T.Mesh(plane,new T.ShaderMaterial({
    uniforms,vertexShader,transparent:true,depthTest:false,depthWrite:false,
    fragmentShader:common+`
      float wind(vec2 p, float speed, float width){
        float row=floor(p.y);
        p.x+=clock*speed+hash(vec2(row,2.))*7.;
        float a=hash(floor(p));
        vec2 d=abs(fract(p)-.5);
        return step(.68,a)*(1.-smoothstep(.4,.51,d.x*width+d.y*(2.+a*5.)));
      }
      void main(){
        vec2 p=uvSky*vec2(aspect,1.);
        float t=clock*.73;
        float roll=.071*sin(6.*p.x+3.*p.y+4.*t)+.026*sin(12.*p.x+7.*t);
        float haze=.24+.29*sin(24.*p.y+4.*p.x+roll*31.+3.*t)+.32*cos(15.*p.y+roll*9.-5.*t);
        p.y+=roll*.31-.087*p.x;
        float streak=wind(p*vec2(3.4,67.),4.,1.39);
        float grains=wind(p*vec2(26.,51.),18.,4.)+wind(p*vec2(46.,93.),42.,4.5);
        float alpha=.079+.31*abs(uvSky.y)+.14*haze+.48*streak+.53*grains;
        vec3 c=mix(vec3(1.,.68,.29),vec3(1.,.974,.73),min(1.,streak+grains));
        gl_FragColor=vec4(c,clamp(alpha,.052,.79)*storm);
      }`
  }));
  gust.frustumCulled=false;
  gust.renderOrder=90;
  scene.add(gust);
  return gust;
}

// Windswept crests with a sharp slip face and a long sunlit windward slope.
function dunes(b,start,end,z,ground,height,scale,light,shade) {
  for(let x=start;x<end;x+=scale){
    const peak=height*(.82+.18*cos(.09*x+z)),base=x+.63*scale;
    const ridge=(u,d)=>{
      const left=u<.63,k=left?u/.63:(1-u)/.37;
      const h=k*k*(2-k);
      return [x+u*scale-d*h*scale*.23,ground+h*peak*(1-d),z+d*scale*.16];
    };
    for(let i=0;i<16;i++){
      const t=i/16,s=(i+1)/16;
      const a=ridge(t,0),c=ridge(s,0),d=ridge(s,1),e=ridge(t,1);
      const color=a[0]<base?light:shade;
      b.quad(a,c,d,e,color,.89+.14*t);
      b.quad(e,d,[d[0],ground-50,d[2]],[e[0],ground-50,e[2]],light);
      if(a[0]>base)b.tri(a,c,ridge(t,.19),0xffde90);
    }
  }
}

function shrine(b,x,z,h) {
  b.lathe(x,-6,z,10,[[0,h*1.36,0xe78a38],[2.53,h,0xffc356],[3,h*.87,0xffd660]],{stretch:.62});
  for(const sign of [-1,1]){
    const u=x+sign*h*.45;
    b.lathe(u,-3,z,4,[[0,h*.21,0x9d5135],[h*.13,h*.21,0xf6b45d],
      [h*.15,h*.153,0xdf8242],[h*.78,h*.1,0xfbd464],[h*.81,h*.1,0x197280],
      [h*.85,h*.1,0xffcc34],[h,.003,0xffed7b]],{phase:.5});
  }
}

// The two colonnades flank the high kite jumps. Missing sections frame
// the sky behind the pickup so the silhouette stays easy to read.
function colonnade(b,x,z,h) {
  for(const side of [-1,1]){
    const center=x+side*17;
    for(const offset of [-5,0,5]){
      b.lathe(center+offset,-8,z,12,[
        [0,1.83,0xb75b37],[6,1.47,0xbb5432],[6.6,1.49,0xffb647],
        [7,1.32,0xe18b4b],[h-3,1.09,0xf6c254],[h-2.71,1.22,0x17546e],
        [h-2.19,1.24,0x1d96a2],[h-1.45,1.58,0xffbc33],[h-1.16,1.68,0x237b89],
        [h-.32,2.03,0xffc04a],[h,2.1,0xf7ab3d]
      ]);
    }
    b.lathe(center,h-8,z,4,[[0,10.4,0x944331],[.38,10.4,0xda7339],
      [1.47,10.6,0x156375],[1.96,11,0xffc55a],[2.23,11,0xffdc7f]],{phase:Math.PI/4,stretch:.29});
  }
}

function garden(b,x,z,scale){
  b.lathe(x,-6,z,36,[[0,22*scale,0xe48b3e],[2.92,20*scale,0xffbf4e],[3.15,18*scale,0xffdb79]],{stretch:.49});
  oasis(b,x,-2.84,z,12*scale);
  for(const [u,v,s,lean] of [[-13,1,2.43,-1.8],[-8,-4,1.82,1.2],[9,-3,1.4,.87],[12,0,2.13,-1.54]]){
    const a=x+scale*u,d=z+scale*v;
    palm(b,a,-2.85,d,s*scale,lean*scale);
    for(let j=0;j<11;j++){
      const r=scale*(.48+.19*cos(j*6.9));
      b.lathe(a+scale*cos(5*j)*1.7,-2.85,d+scale*sin(j*4)*.88,5,[
        [0,r,0x5d9c39],[r,.85*r,0x9fc035],[1.48*r,.48*r,0xc8e345]
      ]);
    }
  }
}

export function createDesert(scene,stage) {
  const uniforms={clock:{value:0},pan:{value:0},storm:{value:0},aspect:{value:1}};
  const gust=atmosphere(scene,uniforms);
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  scene.fog=new T.FogExp2(0xffdda6,.0057);
  const landscape=new T.Group();
  scene.add(landscape);
  const far=new Batch();
  colonnade(far,478,-23,19);
  colonnade(far,784,-25,21);
  dunes(far,-410,stage.finish+410,-173,-24,27,92,0xe69d72,0xc97667);
  dunes(far,-300,stage.finish+300,-128,-19,17,76,0xffbc5a,0xe3764a);
  far.mesh(landscape,material);

  for(let i=-2;i<=Math.ceil(stage.finish/90)+1;i++){
    const x=90*i+17,b=new Batch(),peak=x+sin(i*4)*11;
    pyramid(b,peak,-6,-67+sin(i*3)*7,20.2+sin(i*1.8)*2,21);
    pyramid(b,peak-24,-8,-89,14.6+3*cos(i*3),13);
    if(i%3!==1)pyramid(b,peak+29,-6,-73,11+sin(i*3)*4,12);
    dunes(b,x-45,x+44,-37,-6.8,6.3+2*sin(i*2),45,0xffcf6b,0xed8b3c);
    dunes(b,x-45,x+44,-27,-6,4.3,22.5,0xffb949,0xe28039);
    if(i%3!==2)garden(b,x-14+sin(i*4)*8,-18,.87+.13*cos(i*3));
    shrine(b,x+21,-19,6.3+sin(i*3)*1.8);
    if(i%3===2)shrine(b,x-16,-16,8.7);
    if(i%2)shrine(b,x+12,-23,4.3);
    dunes(b,x-45,x+44,-9,-7.1,4.8,22.5,0xffdf88,0xf69844);
    b.mesh(landscape,material);
  }
  const noon=new T.Color(0xffdda6),dusk=new T.Color(0xee8369);
  return (t,camera,reduced,run)=>{
    const storm=stage.stormAmount(run.player.x);
    const evening=T.MathUtils.smoothstep(camera.position.x,480,895);
    material.color.setRGB(1,1-.39*evening,1-.23*evening);
    scene.fog.color.lerpColors(noon,dusk,evening);
    uniforms.clock.value=reduced?0:t;
    uniforms.pan.value=camera.position.x;
    uniforms.aspect.value=camera.aspect;
    uniforms.storm.value=storm;
    gust.visible=storm>0;
    scene.fog.density=.0057+.008*storm;
    landscape.position.y=.31*(camera.position.y-4.6);
  };
}
