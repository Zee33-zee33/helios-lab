// Fast wind, spicules, and fallback sunspots
function drawWind(project, lon, lat, phase) {
  effects.save();
  effects.globalCompositeOperation='lighter';
  for (let i=0;i<12;i++) {
    const side=(i-5.5)/11;
    const field = (u) => spherical(lon+side*(.25+.42*u)+u*u*.24,lat+side*.11+u*.21)
      .map((value)=>value*(1.02+u*1.6));
    trace(project,field,34,'#eb7247',1.05,.34);
    for (let j=0;j<12;j++) {
      const u=((j/12+i*.037+phase*.27)%1);
      const point=project(field(u));
      if (!point.visible) continue;
      effects.fillStyle='#ffc393';
      effects.globalAlpha=(1-u)*(.25+(j%3)*.21);
      effects.fillRect(point.x,point.y,1.15,1.15);
    }
  }
  effects.restore();
}

function drawSpicules(project, lon, lat, phase) {
  effects.save();
  effects.globalCompositeOperation='lighter';
  for (const [offset,drift,height,start] of particles.slice(0,58)) {
    const life=(phase*(.32+drift*.36)+start)%1;
    const intensity=Math.sin(Math.PI*life);
    const jet=(u) => spherical(lon+(offset-.5)*.45+u*u*(drift-.5)*.13,lat+(start-.5)*.76+u*.04)
      .map((value)=>value*(1+u*(.024+height*.14)*intensity));
    trace(project,jet,8,'#eb643b',3,.17*intensity);
    trace(project,jet,8,'#ffbc87',.85,.84*intensity);
  }
  effects.restore();
}

function drawEmergingSpots(project, lon, lat, phase) {
  const radius=scene.radius*.063*clamp(phase/7,0,1);
  if (radius<.1) return;
  for (const side of [-1,1]) {
    const point=project(spherical(lon+side*.078,lat));
    if (!point.visible) continue;
    const shade=effects.createRadialGradient(point.x,point.y,0,point.x,point.y,radius);
    shade.addColorStop(0,scene.layer===2?(side<0?'#ed6299':'#72afff'):'#20090b');
    shade.addColorStop(1,'transparent');
    effects.fillStyle=shade;
    effects.fillRect(point.x-radius,point.y-radius,radius*2,radius*2);
  }
}
