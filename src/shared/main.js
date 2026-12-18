// Startup and the requestAnimationFrame loop
setLifeMass('solar');

let previous=performance.now();
let displayedTenth=-1;
let frameSignature='';
syncTime();
function tick(now) {
  const elapsed=Math.min((now-previous)/1000,.055);
  previous=now;
  if (activeMode!=='solar') {
    animateAlternate(elapsed);
    frameSignature='';
    requestAnimationFrame(tick);
    return;
  }
  if (scene.running) {
    const advance=Math.min(20-scene.phase,elapsed*scene.rate);
    scene.phase+=advance;
    scene.time+=advance;
    if (scene.phase>=20) {
      if (scene.event==='rotation') scene.phase=0;
      else scene.running=false;
    }
    const tenth=Math.floor(scene.phase*10);
    if (displayedTenth!==tenth) { displayedTenth=tenth; syncTime(); }
  }
  const signature=[scene.phase,scene.time,scene.yaw,scene.pitch,scene.zoom,scene.layer,scene.event,scene.width,scene.height,Boolean(renderer),$('grid').checked,$('solar-trace').checked,$('solar-latitude').value].join('/');
  if (signature!==frameSignature) { render(); frameSignature=signature; }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
