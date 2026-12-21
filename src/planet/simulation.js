// Planet views, space weather controls, and telemetry
function paintPlanet(size) {
  const {width,height}=size;
  const {days,focus,storm}=planetState;
  const context=planetContext;
  drawBackdrop(context,width,height,'planet');
  const cx=width*.50,cy=height*.49;
  const extent=Math.min(width*.48,height*.76);
  const flight=stormTelemetry(storm,days);
  const aurora=flight?.aurora ?? 0;
  const positions=planets.map((planet,i)=>({planet,i,...orbitPoint(planet,days,extent,cx,cy)}));
  if (focus===5) {
    drawOrbitLab(context,size,testPlanet,days,$('orbit-areas').checked);
    return;
  }
  if (focus && $('orbit-areas').checked) {
    drawOrbitLab(context,size,planets[focus-1],days,true);
    return;
  }
  if (focus) {
    const entry=positions[focus-1];
    const lightAngle=Math.atan2((cy-entry.y)/.53,cx-entry.x);
    const radius=Math.min(width,height)*(entry.planet.type==='rings'?.235:.31);
    litGlobe(context,entry.planet,cx,cy,radius,days,lightAngle,aurora);
    if (flight && !flight.arrived && entry.planet.type==='ocean') {
      const x=cx-radius*1.5+radius*1.29*flight.fraction;
      ellipse(context,x,cy-radius*.34,radius*.13,radius*.54,null,'rgba(255,147,94,.58)',2,-.31);
    }
    return;
  }
  for (const planet of planets) {
    const radius=extent*planet.display;
    ellipse(context,cx-radius*planet.e,cy,radius,radius*Math.sqrt(1-planet.e**2)*.53,null,'#7888ac46');
  }
  drawStarOrb(context,cx,cy,Math.max(12,extent*.071),'#ffb265',true,days*.3);
  if (flight && !flight.arrived) {
    const earthArrival=orbitPoint(planets[1],storm.launchDay+storm.arrivalDays,extent,cx,cy);
    const p=flight.fraction;
    const sx=mix(cx,earthArrival.x,p),sy=mix(cy,earthArrival.y,p);
    const angle=Math.atan2(earthArrival.y-cy,earthArrival.x-cx);
    for(let i=0;i<4;i++) {
      ellipse(context,sx-Math.cos(angle)*i*4,sy-Math.sin(angle)*i*4,4+i*2,7+i*2,
        null,'rgba(255,140,82,'+(.69-i*.13)+')',1.5,angle);
    }
  }
  if ($('orbit-areas').checked) drawEqualWedges(context,planets[1],days,extent*planets[1].display,cx,cy,.53);
  positions.sort((a,b)=>a.depth-b.depth);
  for (const {planet,i,x,y} of positions) {
    const radius=planet.r*Math.min(1.4,width/615+.23);
    litGlobe(context,planet,x,y,radius,days,Math.atan2(cy-y,cx-x),aurora);
    if(i===1 && aurora>0) ellipse(context,x,y,radius*1.6,radius*1.35,null,'rgba(88,249,163,'+aurora+')',1.2);
    context.font='12px system-ui';
    context.fillStyle='#e3dee7';
    context.textAlign=x>width*.78?'right':'left';
    context.fillText(planet.name,x+(x>width*.78?-radius-5:radius+5),y+radius+10);
  }
}

function updatePlanetControls() {
  const {days,focus,running,end,storm}=planetState;
  const planet=focusedPlanet(focus);
  const day=Math.floor(days);
  const tag='Day '+day.toLocaleString('en-US');
  const flight=stormTelemetry(storm,days);
  const stormText=!flight?'No storm in progress':!flight.arrived?'Storm in transit to Earth':flight.aurora>0?'Auroras active on Earth':'Storm has passed Earth';
  if ($('storm-state').textContent!==stormText) $('storm-state').textContent=stormText;
  if ($('planet-time').value!==tag) {
    $('planet-timeline').value=day;
    $('planet-time').value=tag;
  }
  setText('planet-play',running?'Pause':days>=end?'Replay':'Play');
  const orbit=planet ? orbitalState(planet,days) : null;
  setText('planet-orbit',planet?formatNumber(orbitalPeriod(planet.a),1)+' days':tag);
  setText('planet-distance',orbit?orbit.distance.toFixed(3)+' AU':'4');
  if (orbit) {
    setText('orbit-velocity',orbit.speed.toFixed(2)+' km/s');
    setText('orbit-anomaly',orbit.trueAnomaly.toFixed(1)+'°');
  }
  $('storm-readout').hidden=!flight;
  if (flight) {
    setText('storm-eta-label',flight.arrived?'Travel time':'Arrival in');
    setText('storm-eta',formatNumber((flight.arrived?storm.arrivalDays:storm.arrivalDays-flight.age)*24,1)+' h');
    setText('storm-current-label',flight.arrived?'Impact speed':'Front speed');
    setText('storm-current',formatNumber(flight.speed)+' km/s');
    setText('storm-range-label',flight.arrived?'Distance at impact':'Front distance');
    setText('storm-range',flight.distance.toFixed(3)+' AU');
    setText('storm-earth-range',storm.targetDistance.toFixed(3)+' AU');
  }
}

function setText(id,value) {
  const el=$(id);
  if (el.textContent!==value) el.textContent=value;
}

function selectPlanet(focus) {
  const planet=focusedPlanet(focus);
  planetState.focus=focus;
  $('orbit-lab').hidden=focus!==5;
  $('orbit-velocity-tile').hidden=!planet;
  $('orbit-anomaly-tile').hidden=!planet;
  setText('planet-view',planet?planet.name.toUpperCase():'SYSTEM VIEW');
  setText('planet-caption',planet?(focus===5?'Custom orbit lab':'Illustrated planet view'):'Orbit sizes and planet sizes are exaggerated');
  setText('planet-name',planet?planet.name:'Solar system');
  setText('planet-description',planet?planet.caption:'Four planets on simplified elliptical orbits. Their positions and weather are simulated.');
  setText('planet-orbit-label',planet?'Orbital period':'Clock');
  setText('planet-distance-label',planet?'Distance from Sun':'Planets shown');
  toggleGroup('planet-focus','focus',focus);
  alternateSignature='';
  updatePlanetControls();
}
function setPlanetSpeed(speed) {
  planetState.speed=speed;
  toggleGroup('planet-rates','speed',speed);
}
groupControl('planet-focus','focus',selectPlanet);
groupControl('planet-rates','speed',setPlanetSpeed);
$('planet-play').onclick=() => {
  if (planetState.days>=planetState.end) planetState.days=0;
  planetState.running=!planetState.running;
  updatePlanetControls();
};
$('planet-timeline').oninput=() => {
  planetState.days=Number($('planet-timeline').value);
  planetState.running=false;
  updatePlanetControls();
};
$('planet-storm').onclick=() => {
  planetState.storm=createStorm(planetState.days,Number($('storm-speed').value));
  planetState.running=true;
  planetState.end=Math.max(planetState.end,Math.ceil(planetState.days+planetState.storm.arrivalDays+5));
  $('planet-timeline').max=planetState.end;
  setPlanetSpeed(1);
  if (planetState.focus!==2) selectPlanet(0);
  updatePlanetControls();
};

$('orbit-export').onclick=()=>{
  const focus=planetState.focus||2,planet=focusedPlanet(focus);
  const csv=orbitCsv(planet,planetState.days);
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='helios-modeled-orbit.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  setText('orbit-export-status','Exported 181 simulated samples for '+planet.name+'. This is a model, not an ephemeris.');
};
