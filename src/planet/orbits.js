// Kepler solver, vis-viva, and equal-time sectors
function orbitalPeriod(a) {
  return tau*Math.sqrt((a*KM_PER_AU)**3/SUN_MU)/SECONDS_PER_DAY;
}

function solveKepler(mean,e) {
  let E=e>.65?Math.PI:mean;
  for(let i=0;i<12;i++){
    const step=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E));
    E-=step;
    if(Math.abs(step)<1e-12) break;
  }
  return E;
}

function orbitalState(planet,days) {
  const period=orbitalPeriod(planet.a);
  const rawMean=planet.phase+tau*(days%period)/period;
  const mean=(rawMean%tau+tau)%tau;
  const E=solveKepler(mean,planet.e);
  const x=Math.cos(E)-planet.e;
  const y=Math.sqrt(1-planet.e**2)*Math.sin(E);
  const distance=planet.a*(1-planet.e*Math.cos(E));
  const speed=Math.sqrt(SUN_MU/KM_PER_AU*(2/distance-1/planet.a));
  const trueAnomaly=(Math.atan2(y,x)*180/Math.PI+360)%360;
  return {x,y,distance,speed,trueAnomaly};
}

function orbitPoint(planet,days,radius,cx,cy) {
  const point=orbitalState(planet,days);
  const depth=radius*planet.display*point.y;
  return {x:cx+radius*planet.display*point.x,y:cy+depth*.53,depth,actual:point.distance};
}

function focusedPlanet(focus) {
  return focus===5?testPlanet:planets[focus-1];
}
$('orbit-a').oninput=() => {
  testPlanet.a=Number($('orbit-a').value);
  setText('orbit-a-value',testPlanet.a.toFixed(2)+' AU');
};
$('orbit-e').oninput=() => {
  testPlanet.e=Number($('orbit-e').value);
  setText('orbit-e-value',testPlanet.e.toFixed(2));
};

function drawEqualWedges(context,planet,days,radius,cx,cy,flatten) {
  const P=orbitalPeriod(planet.a);
  const timeSincePeri=days+planet.phase*P/tau;
  const peri=days-(timeSincePeri%P);
  for(const [middle,color,fill] of [[peri,'#face91','#ffad5947'],[peri+P/2,'#75d9e7','#57cfe53b']]){
    context.beginPath();
    context.moveTo(cx,cy);
    for(let i=0;i<=44;i++){
      const point=orbitalState(planet,middle+P*.10*(i/44-.5));
      context.lineTo(cx+point.x*radius,cy+point.y*radius*flatten);
    }
    context.closePath();
    context.fillStyle=fill;
    context.fill();
    context.strokeStyle=color;
    context.lineWidth=1.3;
    context.stroke();
  }
}

function drawOrbitLab(context,size,planet,days,wedges) {
  const {width,height}=size;
  const radius=Math.min(width*.40,height*.37);
  const cx=width*.50+radius*planet.e;
  const cy=height*.47;
  const b=radius*Math.sqrt(1-planet.e**2);
  ellipse(context,cx-radius*planet.e,cy,radius,b,null,'#727a9b',1);
  if(wedges)drawEqualWedges(context,planet,days,radius,cx,cy,1);
  drawStarOrb(context,cx,cy,Math.max(8,radius*.065),'#ffb265');
  const point=orbitalState(planet,days);
  const x=cx+point.x*radius,y=cy+point.y*radius;
  context.setLineDash([4,5]);
  context.beginPath();
  context.moveTo(cx,cy);
  context.lineTo(x,y);
  context.strokeStyle='#a39cc4';
  context.stroke();
  context.setLineDash([]);
  litGlobe(context,planet,x,y,planet.r*1.25,days,Math.atan2(cy-y,cx-x),0);
  context.font='12px system-ui';
  context.textAlign='left';
  context.fillStyle='#e2d9ee';
  if(wedges) {
    const area=Math.PI*planet.a**2*Math.sqrt(1-planet.e**2)*.1;
    context.fillText('Each wedge: '+formatNumber(area,3)+' AU² in '+formatNumber(orbitalPeriod(planet.a)*.1,1)+' days',14,height-42);
  } else {
    context.fillText('Perihelion '+formatNumber(planet.a*(1-planet.e),2)+' AU · Aphelion '+formatNumber(planet.a*(1+planet.e),2)+' AU',14,height-42);
  }
}

// One complete modeled orbit, sampled at uniform simulated-time intervals.
function orbitSamples(planet,start,segments=180){
  if(!planet||!Number.isFinite(planet.a)||planet.a<=0||!Number.isFinite(planet.e)||planet.e<0||planet.e>=1||!Number.isFinite(planet.phase)||!Number.isFinite(start)||!Number.isInteger(segments)||segments<2||segments>10000)throw Error('Invalid orbit sampling input.');
  const period=orbitalPeriod(planet.a);
  return Array.from({length:segments+1},(_,i)=>{
    const elapsed=i*period/segments,d=orbitalState(planet,start+elapsed);
    return {elapsed,day:start+elapsed,distance:d.distance,speed:d.speed,anomaly:d.trueAnomaly,x:d.x*planet.a,y:d.y*planet.a};
  });
}
function orbitCsv(planet,start,segments=180){
  const rows=orbitSamples(planet,start,segments);
  return ['elapsed_days,simulation_day,distance_au,speed_km_s,true_anomaly_deg,x_au,y_au,semimajor_axis_au,eccentricity',...rows.map(r=>[r.elapsed,r.day,r.distance,r.speed,r.anomaly,r.x,r.y,planet.a,planet.e].map(x=>x.toFixed(9)).join(','))].join('\r\n')+'\r\n';
}
