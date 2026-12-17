export const WARNING_TIME=.45, IMPACT_TIME=1.1, PROJECTILE_RADIUS=.48;

// Strike locations are spaced for one falling object at a time. Start the warning
// on approach so retries get the same timing regardless of the run clock.
export function updateProjectile(run,lastX,dt) {
  const {stage,player:p,projectile:shot}=run;
  if (!shot) {
    for (const [trigger,x] of stage.strikes) {
      if (lastX>=trigger || p.x<trigger) continue;
      const top=stage.floorAt(x).top;
      run.projectile={x,top,age:0,y:null};
      run.emit('warning',x,top+2.5,1);
      break;
    }
    return;
  }
  shot.age+=dt;
  if (shot.age<WARNING_TIME) return;
  const t=Math.min(1,(shot.age-WARNING_TIME)/(IMPACT_TIME-WARNING_TIME));
  shot.y=shot.top+9-(9-PROJECTILE_RADIUS)*t*t;

  // Test the solid core against Pip's upright capsule. The trail, scarf
  // and ears are cosmetic. Hits also count while jumping or dashing.
  const dx=shot.x-p.x, dy=Math.max(0,Math.abs(shot.y-p.y-.82)-.49);
  if (dx*dx+dy*dy < (PROJECTILE_RADIUS+.31)**2) return shot;
  if (t>=1) {
    run.projectile=null;
    run.emit('impact',shot.x,shot.top+.12,1);
  }
}
