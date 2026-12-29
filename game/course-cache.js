// Retries and a return to the last course stay warm. On a long campaign,
// release old WebGL resources instead of retaining 24 entire environments.
function resources(scene){
  const result=new Set();
  scene.traverse(node=>{
    if(node.isInstancedMesh)result.add(node);
    if(node.geometry)result.add(node.geometry);
    if(!node.material)return;
    for(const material of Array.isArray(node.material)?node.material:[node.material]){
      result.add(material);
      if(material.map)result.add(material.map);
    }
  });
  return result;
}

export function courseCache(build){
  const courses=new Map();
  let current;
  return stage=>{
    if(current===stage)return courses.get(stage);
    const course=courses.get(stage)??build(stage);
    if(!courses.has(stage) && courses.size===2){
      // The actors remain attached to the most recently drawn scene.
      const [oldest,last]=courses.keys();
      const unused=resources(courses.get(oldest).scene);
      courses.delete(oldest);
      for(const keep of [courses.get(last),course]){
        for(const item of resources(keep.scene))unused.delete(item);
      }
      for(const item of unused)item.dispose();
    }
    courses.delete(stage);
    courses.set(stage,course);
    current=stage;
    return course;
  };
}
