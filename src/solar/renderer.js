// Projection, emission geometry, and solar rendering
function cameraBasis() {
  const {yaw,pitch} = scene;
  return {
    right:[Math.cos(yaw),0,-Math.sin(yaw)],
    up:[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)],
    front:spherical(yaw,pitch)
  };
}

function projector(camera) {
  return (v) => {
    const x = dot(v,camera.right);
    const y = dot(v,camera.up);
    return {x:scene.cx+x*scene.radius,y:scene.cy-y*scene.radius,visible:dot(v,camera.front)>=0 || x*x+y*y>1.005};
  };
}

function trace(project, pointAt, steps, color, width, alpha) {
  effects.beginPath();
  let connected = false;
  for (let i=0; i<=steps; i++) {
    const pt = project(pointAt(i/steps));
    if (!pt.visible) { connected = false; continue; }
    if (connected) effects.lineTo(pt.x,pt.y);
    else effects.moveTo(pt.x,pt.y);
    connected = true;
  }
  effects.globalAlpha = clamp(alpha,0,1);
  effects.strokeStyle = color;
  effects.lineWidth = width;
  effects.stroke();
  effects.globalAlpha = 1;
}

function drawGrid(project) {
  for (const lat of [-60,-30,0,30,60]) {
    trace(project,(u) => spherical(u*tau,lat*Math.PI/180),96,'#d6cbec',lat===0?1:.75,lat===0?.46:.23);
  }
  for (let lon=0; lon<360; lon+=30) {
    trace(project,(u) => spherical(lon*Math.PI/180,mix(-Math.PI/2,Math.PI/2,u)),48,'#d6cbec',.65,.22);
  }
}

function drawFallback(project) {
  const {cx,cy,radius,layer} = scene;
  const halo = effects.createRadialGradient(cx,cy,radius*.92,cx,cy,radius*1.8);
  halo.addColorStop(0,'rgba(255,107,39,.65)');
  halo.addColorStop(.18,'rgba(230,78,32,.16)');
  halo.addColorStop(1,'rgba(200,59,17,0)');
  effects.fillStyle=halo;
  effects.fillRect(cx-radius*2,cy-radius*2,radius*4,radius*4);
  const disk = effects.createRadialGradient(cx-radius*.18,cy-radius*.15,0,cx,cy,radius);
  const palette = [['#ffbc64','#ed6326','#9a2e1e'],['#ec8f5e','#9d4d3c','#683138'],['#694168','#432b59','#251a35']][layer];
  palette.forEach((color,i) => disk.addColorStop([0,.62,1][i],color));
  effects.fillStyle = disk;
  effects.beginPath();
  effects.arc(cx,cy,radius,0,tau);
  effects.fill();
  effects.save();
  effects.clip();
  for (const [lon,lat,hue,size] of texels) {
    const pt = project(spherical(lon*tau+scene.time*angularSpeed(lat),lat));
    if (!pt.visible) continue;
    effects.fillStyle = hue>.48 ? 'rgba(255,207,113,.25)' : 'rgba(71,13,5,.25)';
    effects.beginPath();
    effects.arc(pt.x,pt.y,.45+size*2,0,tau);
    effects.fill();
  }
  for (const [lon,lat,size] of regions) {
    const pt = project(spherical(lon+scene.time*angularSpeed(lat),lat));
    if (!pt.visible) continue;
    const radiusPx = Math.max(2,size*radius*.67);
    const shadow = effects.createRadialGradient(pt.x,pt.y,0,pt.x,pt.y,radiusPx);
    shadow.addColorStop(0,'rgba(27,8,9,.96)');
    shadow.addColorStop(.37,'rgba(48,11,12,.88)');
    shadow.addColorStop(1,'rgba(69,19,16,0)');
    effects.fillStyle = shadow;
    effects.fillRect(pt.x-radiusPx,pt.y-radiusPx,radiusPx*2,radiusPx*2);
  }
  effects.restore();
}

function arch(lon, lat, u, size, height, twist) {
  const wave = Math.sin(Math.PI*u);
  const v = spherical(lon+(u-.5)*size,lat+(u-.5)*twist+wave*twist*.24);
  return v.map((n) => n*(1+height*wave));
}

function drawLoops(project, lon, lat, count, strength, reach) {
  effects.save();
  effects.globalCompositeOperation = 'lighter';
  const purple = scene.layer === 2;
  for (let i=0; i<count; i++) {
    const width = .21 + i*.026;
    const height = reach*(.43+i*.086);
    const tilt = Math.sin(i*1.45)*(.045+i*.014);
    const drift = Math.sin(scene.phase*.65+i*.8)*.013;
    const pointAt = (u) => arch(lon + (i-count*.5)*.026,lat+drift,u,width,height,tilt);
    const color = purple ? magneticColors[i%magneticColors.length] : i%3===0 ? '#ffbb81' : '#ff7134';
    trace(project,pointAt,48,color,5.8,strength*.12);
    trace(project,pointAt,48,color,1.25,strength*(.36+.14*Math.cos(scene.phase+i)));
  }
  effects.restore();
}

function flashStrength(phase) {
  return Math.exp(-((phase-1.75)**2)/1.2)*.95 + (1-Math.exp(-phase*2))*Math.exp(-phase*.28)*.34;
}

function drawFlare(project, lon, lat, phase, flash) {
  const core = project(spherical(lon,lat).map((n) => n*1.03));
  if (!core.visible) return;
  drawLoops(project,lon,lat,11,flash*.85,.19);
  effects.save();
  effects.globalCompositeOperation='screen';
  const radius = scene.radius*(.085+.18*flash);
  const glow = effects.createRadialGradient(core.x,core.y,0,core.x,core.y,radius);
  glow.addColorStop(0,'rgba(255,231,181,'+clamp(flash*1.32,0,1)+')');
  glow.addColorStop(.22,'rgba(255,149,83,'+clamp(flash*.65,0,1)+')');
  glow.addColorStop(1,'rgba(255,71,23,0)');
  effects.fillStyle=glow;
  effects.fillRect(core.x-radius,core.y-radius,radius*2,radius*2);
  for (const [a,b,c,d] of particles.slice(0,105)) {
    const t=phase*.29+b*.4;
    const pt=project(spherical(lon+(a-.5)*.56*t,lat+(c-.5)*.42*t).map((n) => n*(1.014+d*t*.22)));
    if (!pt.visible) continue;
    effects.fillStyle='#ffd1a2';
    effects.globalAlpha=clamp(flash*(.18+d*.72),0,1);
    effects.fillRect(pt.x,pt.y,.65+b*1.45,.65+b*1.45);
  }
  effects.restore();
}

function drawEjection(project, lon, lat, phase) {
  drawLoops(project,lon,lat,9,.75*Math.exp(-phase*.09),.21);
  const age = Math.max(0,phase-.75);
  const opacity = clamp(age*2.1,0,1)*Math.exp(-age*.12);
  if (!opacity) return;
  const front = spherical(lon,lat);
  const tangent = [Math.cos(lon),0,-Math.sin(lon)];
  const north = spherical(lon,lat+Math.PI/2);
  const reach = .16+age*.17;
  function cloud(angle, depth, jitter) {
    const spread = (.13+age*.083)*depth;
    return front.map((n,i) => n*(1+reach*(.65+jitter*.35))
      + spread*(Math.cos(angle)*tangent[i]+Math.sin(angle)*north[i]));
  }
  effects.save();
  effects.globalCompositeOperation='lighter';
  for (let i=0;i<7;i++) {
    const angle = i*.62;
    const pointAt = (u) => cloud(u*tau+angle,.63+i*.069,.61+i*.067+.08*Math.sin(u*tau*4+phase+i));
    trace(project,pointAt,84,'#f87938',6,opacity*.10);
    trace(project,pointAt,84,i%2===0?'#ffb77d':'#f07747',1.1,opacity*.39);
  }
  for (const [a,b,c,d] of particles) {
    const pt = project(cloud(a*tau,.19+b*.92,.1+c*.92));
    if (!pt.visible) continue;
    effects.fillStyle=d>.82?'#ffe0b7':'#ff874c';
    effects.globalAlpha=opacity*(.10+d*.51);
    effects.fillRect(pt.x,pt.y,.55+d*1.55,.55+d*1.55);
  }
  effects.restore();
}

function render() {
  if (!scene.width) return;
  const camera = cameraBasis();
  const project = projector(camera);
  scene.radius = Math.min(scene.width*.355,scene.height*.36)*scene.zoom;
  const liveLon = scene.activeLon+scene.phase*angularSpeed(scene.activeLat);
  const flash = scene.event==='flare' ? flashStrength(scene.phase) : 0;
  effects.clearRect(0,0,scene.width,scene.height);
  if (renderer) renderer(camera,spherical(liveLon,scene.activeLat),flash);
  else drawFallback(project);
  if ($('grid').checked) drawGrid(project);
  if ($('solar-trace').checked && scene.event==='rotation') drawSolarTracker(project);
  updateSolarReadout();
  const ambient = scene.layer===0 ? .31 : .8;
  for (const [lon,lat] of regions) {
    drawLoops(project,lon+scene.time*angularSpeed(lat),lat,scene.layer===0?4:9,ambient,scene.layer===0?.11:.27);
  }
  if (scene.event==='flare') drawFlare(project,liveLon,scene.activeLat,scene.phase,flash);
  if (scene.event==='prominence') drawLoops(project,liveLon,scene.activeLat,15,.95,.38+.08*Math.sin(scene.phase*.52));
  if (scene.event==='cme') drawEjection(project,liveLon,scene.activeLat,scene.phase);
  if (scene.event==='wind') drawWind(project,liveLon,scene.activeLat,scene.phase);
  if (scene.event==='spicules') drawSpicules(project,liveLon,scene.activeLat,scene.phase);
  if (!renderer && scene.event==='sunspots') drawEmergingSpots(project,liveLon,scene.activeLat,scene.phase);
}
