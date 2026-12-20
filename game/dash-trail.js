import * as T from 'three';

// Camera-facing facets. Keep the centres of the bubbles translucent and
// the white glints solid, even against the sky or in a dark cave.
function shape(draw){
  const positions=[],colors=[],color=new T.Color();
  function vertex(x,y,tint,alpha=1){
    positions.push(x,y,0);
    color.setHex(tint);
    colors.push(color.r,color.g,color.b,alpha);
  }
  draw(vertex);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  return geometry;
}

const bubble=shape(point=>{
  const {sin,cos,PI}=Math;
  const film=[0x88f8ff,0x50eeff,0xffbcfb,0xff80ee,0x81a5ff,0x51edff,0x8bfff3,0xfffbc0];
  const edge=(i,r,c,a)=>point(r*cos(i*PI/12),r*sin(i*PI/12),c,a);
  for(let i=0;i<24;i++){
    const tint=film[Math.floor(i/3)];
    point(0,0,0xc9faff,.09);
    edge(i,.78,tint,.6);edge(i+1,.78,tint,.6);
    for(const [r,s,c] of [[.78,.91,tint],[.91,1,0x197cc2]]){
      edge(i,r,c);edge(i,s,c);edge(i+1,s,c);
      edge(i,r,c);edge(i+1,s,c);edge(i+1,r,c);
    }
  }
  for(const [x,y,r] of [[-.32,.52,.22],[-.61,.19,.093],[.47,-.51,.109]]){
    for(let i=0;i<10;i++){
      point(x,y,0xffffff);
      for(const a of [i*PI/5,(i+1)*PI/5])point(x+r*cos(a),y+r*sin(a),0xffffff);
    }
  }
});
const comet=shape(point=>{
  for(const s of [-1,1]){
    point(0,0,0xfffcbd);point(0,s*.39,0xff9912);point(-3.9,s*.14,0xff6217,0);
  }
  const star=[[1,0],[.29,.29],[0,1],[-.29,.29],[-1,0],[-.29,-.29],[0,-1],[.29,-.29]];
  for(const [scale,tint] of [[1,0xff8a00],[.82,0xffdf19],[.49,0xfffedf]]){
    for(let i=0;i<8;i++){
      point(0,0,tint);
      for(const [x,y] of [star[i],star[(i+1)%8]])point(x*scale,y*scale,tint);
    }
  }
});
const rainbow=shape(point=>{
  const colors=[0xff3445,0xff8a18,0xffeb34,0x63f34a,0x10f6ff,0x295bfa,0xc353ff];
  function seam(u,row,tint){
    const curl=.14*Math.sin(u*5);
    point(-u,curl+(.5-row/colors.length)*(.58-.25*u),tint,Math.min(1,(1-u)*3));
  }
  colors.forEach((tint,row)=>{
    for(let i=0;i<16;i++){
      const u=i/16,v=(i+1)/16;
      seam(u,row,tint);seam(v,row,tint);seam(v,row+1,tint);
      seam(u,row,tint);seam(v,row+1,tint);seam(u,row+1,tint);
    }
  });
});
const material=new T.MeshBasicMaterial({
  vertexColors:true,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
});

export function createDashTrail(parent){
  const trail=new T.InstancedMesh(bubble,material,8),matrix=new T.Matrix4();
  trail.name='Dash trail';
  trail.frustumCulled=false;
  trail.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(trail);
  let id,time=0,fade=0;
  function clear(){
    trail.visible=false;
    time=fade=0;
  }
  clear();
  function setTrail(next){
    clear();
    id=next==='comet'||next==='bubble'||next==='rainbow'?next:null;
    trail.geometry=id==='comet'?comet:id==='rainbow'?rainbow:bubble;
  }
  function spark(i,x,y,r){
    matrix.makeScale(r,r,r).setPosition(x,y,0);
    trail.setMatrixAt(i,matrix);
  }
  function ribbon(length,width){
    matrix.makeScale(length,width,1).setPosition(-.55-.7*(1-width),.65,0);
    trail.setMatrixAt(0,matrix);
    trail.visible=true;
    trail.count=1;
    trail.instanceMatrix.needsUpdate=true;
  }
  // The map and reduced-motion dashes share a short, still sample.
  function sample(){
    if(!id)return;
    if(id==='rainbow')return ribbon(1.62,.84);
    spark(0,-.96,.695,.1);
    spark(1,-1.4,.78,.214);
    spark(2,-1.79,.54,.113);
    trail.visible=true;
    trail.count=3;
    trail.instanceMatrix.needsUpdate=true;
  }
  function update(dt,p,reduced){
    if(!id)return;
    if(p.dash>0){
      trail.position.set(p.x,p.y,-1);
      trail.scale.x=p.facing;
      if(reduced)return sample();
      time+=dt;
      fade=1;
    }else{
      if(!trail.visible)return;
      // Release the trail where the dash ended, even when Pip turns.
      fade-=dt/.25;
      if(reduced || fade<=0)return clear();
    }
    if(id==='rainbow')return ribbon(.92+Math.min(1,time/.145)*1.57,fade);
    trail.visible=true;
    trail.count=8;
    for(let i=0;i<trail.count;i++){
      const u=(time*3.6+i/trail.count)%1;
      const radius=(.16+.054*Math.cos(i*2.4))*Math.min(1,(1-u)*4,u*7)*fade;
      const drift=id==='bubble'?.28*(u+1-fade):0;
      spark(i,-.5-1.95*u-.35*(1-fade),.65+drift+.31*Math.sin(2.8*i+u),radius);
    }
    trail.instanceMatrix.needsUpdate=true;
  }
  return {update,setTrail,clear,sample};
}
