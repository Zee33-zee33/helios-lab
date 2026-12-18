// Latitude periods, phase lag, and rotation overlay
function updateSolarReadout() {
  const lat=Number($('solar-latitude').value);
  const speed=solarDegreesPerDay(lat*Math.PI/180);
  const days=Math.max(0,scene.time*SOLAR_DAYS_PER_SECOND);
  setText('solar-lat-value',Math.abs(lat)+'°'+(lat===0?'':lat<0?' S':' N'));
  setText('solar-period',(360/speed).toFixed(1)+' days');
  setText('solar-omega',speed.toFixed(2)+'°/day');
  setText('solar-days',days.toFixed(2));
  setText('solar-lag',((14.4-speed)*days).toFixed(1)+'°');
}

function drawSolarTracker(project) {
  const latitude=Number($('solar-latitude').value)*Math.PI/180;
  for(const [lat,color] of [[0,'#81dffc'],[latitude,'#fdf5ae']]) {
    trace(project,(u)=>spherical(u*tau,lat),96,color,.8,.42);
    const point=project(spherical(-.54+scene.time*angularSpeed(lat),lat));
    if (!point.visible) continue;
    ellipse(effects,point.x,point.y,4.6,4.6,null,color,1.35);
    ellipse(effects,point.x,point.y,1.6,1.6,color);
  }
}
