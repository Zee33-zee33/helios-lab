// Render scheduling and change detection
function animateAlternate(elapsed) {
  if (activeMode==='planet') {
    if (planetState.running) {
      planetState.days=Math.min(planetState.end,planetState.days+elapsed*planetState.speed);
      if (planetState.days>=planetState.end) planetState.running=false;
    }
    const size=prepareCanvas(planetContext);
    const signature=[size?.width,size?.height,planetState.days,planetState.focus,planetState.storm?.launchDay,planetState.storm?.initialSpeed,$('orbit-areas').checked,testPlanet.a,testPlanet.e].join('/');
    if (size && signature!==alternateSignature) {
      paintPlanet(size);
      updatePlanetControls();
      alternateSignature=signature;
    }
    return;
  }
  if (lifeState.running) {
    lifeState.progress=Math.min(100,lifeState.progress+elapsed*3.0);
    lifeState.clock+=elapsed;
    if (lifeState.progress>=100) lifeState.running=false;
    updateLifeControls();
  }
  const hrSize=prepareCanvas(hrContext);
  const hrKey=[hrSize?.width,hrSize?.height,lifeState.mass,lifeState.chapter].join('/');
  if (hrSize && hrSignature!==hrKey) {
    renderHR(hrSize);
    hrSignature=hrKey;
  }
  const size=prepareCanvas(lifeContext);
  const settings=climateSettings();
  const climateKey=[settings.a,settings.albedo,settings.pressure,settings.warming,$('life-planet-visible').checked,lifeState.mass,lifeState.chapter].join('/');
  if (climateKey!==climateSignature) {
    updateClimateReadout(settings);
    climateSignature=climateKey;
  }
  const signature=[size?.width,size?.height,lifeState.progress,lifeState.clock,climateKey].join('/');
  if (size && signature!==alternateSignature) {
    paintLife(size);
    alternateSignature=signature;
  }
}
