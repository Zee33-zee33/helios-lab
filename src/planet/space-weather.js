// Analytic propagation and Earth interception
function stormKinematics(initialSpeed,days) {
  const seconds=days*SECONDS_PER_DAY;
  const tauSeconds=DRAG_DAYS*SECONDS_PER_DAY;
  const decay=Math.exp(-seconds/tauSeconds);
  return {
    speed:SOLAR_WIND+(initialSpeed-SOLAR_WIND)*decay,
    distance:(SUN_RADIUS_KM+SOLAR_WIND*seconds-(initialSpeed-SOLAR_WIND)*tauSeconds*Math.expm1(-seconds/tauSeconds))/KM_PER_AU
  };
}

function createStorm(launchDay,initialSpeed) {
  let low=0, high=12;
  for(let i=0;i<44;i++){
    const days=(low+high)/2;
    const target=orbitalState(planets[1],launchDay+days).distance;
    if(stormKinematics(initialSpeed,days).distance<target)low=days;
    else high=days;
  }
  return {launchDay,initialSpeed,arrivalDays:high,targetDistance:orbitalState(planets[1],launchDay+high).distance};
}

function stormTelemetry(storm,day) {
  if (!storm || day<storm.launchDay) return null;
  const age=day-storm.launchDay;
  const arrived=age>=storm.arrivalDays;
  const elapsed=Math.min(age,storm.arrivalDays);
  const position=stormKinematics(storm.initialSpeed,elapsed);
  return {...position,age,arrived,fraction:Math.min(1,position.distance/storm.targetDistance),
    aurora:arrived?Math.max(0,1-(age-storm.arrivalDays)/4):0};
}
$('storm-speed').oninput=()=>setText('storm-speed-value',formatNumber(Number($('storm-speed').value))+' km/s');
