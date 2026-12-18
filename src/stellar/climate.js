// Irradiance, climate and the mock planet
const SIGMA=5.670374419e-8;
const TRIPLE_POINT_BAR=.00611657;
const climateInputs=['orbit','albedo','pressure','greenhouse'];
let climateSignature='';

function climateSettings() {
  const values=climateInputs.map((id)=>Number($('climate-'+id).value));
  return {a:10**values[0],albedo:values[1],pressure:10**values[2],warming:values[3]};
}

$('climate-earth').onclick=()=>{
  const base=['0','.30','0','33'];
  climateInputs.forEach((id,index)=>{ $('climate-'+id).value=base[index]; });
  $('life-planet-visible').checked=true;
  lifeState.progress=tracks.solar.stages[2][0];
  lifeState.running=false;
  toggleGroup('life-masses','mass','solar');
  setLifeMass('solar');
};

function thermalUVFraction(temperature) {
  const lower=0.01438776877/(400e-9*temperature);
  if(lower>=45)return 0;
  const span=(45-lower)/100;
  let sum=0;
  for(let i=0;i<=100;i++){
    const x=lower+i*span;
    const weight=i===0||i===100?1:i%2?4:2;
    sum+=weight*x**3/Math.expm1(x);
  }
  return sum*span/3*15/Math.PI**4;
}

function planetClimate(track,index,settings) {
  const {a,albedo,pressure,warming}=settings;
  for(let phase=0;phase<=index;phase++){
    const star=stellarState(track,phase);
    if(star && a<=star.radius*SUN_RADIUS_KM/KM_PER_AU){
      return {kind:'engulfed',label:phase===index?'Inside the star’s modeled radius.':'This orbit was engulfed earlier in the track.'};
    }
  }
  const star=stellarState(track,index);
  if(!star)return {kind:'unknown',label:'This phase has no steady photospheric model for the climate calculation.'};
  const flux=star.luminosity/a**2;
  const equilibrium=(flux*SOLAR_CONSTANT*(1-albedo)/(4*SIGMA))**.25;
  const surface=equilibrium+warming;
  const uv=flux*thermalUVFraction(star.temperature)/thermalUVFraction(SOLAR_TEMP);
  const boiling=1/(1/373.15-Math.log(pressure/1.01325)*8.314462618/40650);
  let kind,label;
  if(pressure<TRIPLE_POINT_BAR){
    kind=surface<273.16?'ice':'dry';
    label='Pressure is below water’s triple point. Stable surface liquid water is unavailable.';
  } else if(surface<273.16){
    kind='ice';
    label='Below freezing in this model. The global average is too cold for surface liquid water.';
  } else if(surface>=Math.min(boiling,647.096)){
    kind='dry';
    label='Above the estimated boiling point at this pressure. Surface water would vaporize.';
  } else {
    kind='ocean';
    label='The modeled temperature and pressure allow surface liquid water if water is present.';
  }
  return {kind,label,flux,equilibrium,surface,uv,boiling};
}

function factor(value) {
  if(value===0)return '0× Earth';
  if(value<.001||value>=10000)return value.toExponential(1)+'× Earth';
  return formatNumber(value,3)+'× Earth';
}

function updateClimateReadout(settings) {
  const {a,albedo,pressure,warming}=settings;
  setText('climate-orbit-value',formatNumber(a,a<10?2:1)+' AU');
  setText('climate-albedo-value',Math.round(albedo*100)+'%');
  setText('climate-pressure-value',formatNumber(pressure,3)+' bar');
  setText('climate-greenhouse-value','+'+warming+' K');
  const climate=planetClimate(lifeState.mass,lifeState.chapter,settings);
  setText('climate-state',climate.label);
  setText('climate-flux',climate.flux===undefined?'—':factor(climate.flux));
  setText('climate-eq',climate.equilibrium===undefined?'—':formatNumber(climate.equilibrium)+' K');
  setText('climate-temp',climate.surface===undefined?'—':formatNumber(climate.surface)+' K');
  setText('climate-uv',climate.uv===undefined?'—':factor(climate.uv));
}

const climateGlobes={
  ocean:{type:'ocean',tone:'#145993',light:'#73cfff'},
  ice:{type:'ice',tone:'#7297ae',light:'#e8fbff'},
  dry:{type:'scorched',tone:'#865344',light:'#ffc280'},
  unknown:{type:'rock',tone:'#575367',light:'#a7a4bc'}
};

function paintClimatePlanet(ctx,size,index,phase,sx,sy) {
  const {width,height}=size;
  const climate=planetClimate(lifeState.mass,index,climateSettings());
  const compact=width<510;
  const x=width*(compact?.74:.76),y=height*(compact?.59:.51);
  const r=Math.min(width,height)*(compact?.115:.15);
  if(climate.kind!=='engulfed'){
    const reflection=Math.atan2(sy-y,sx-x);
    litGlobe(ctx,climateGlobes[climate.kind],x,y,r,phase*.18,reflection,0);
    if(climate.kind==='dry'||climate.kind==='ocean'){
      ctx.save();
      ctx.beginPath();
      ctx.arc(x,y,r*1.095,reflection-.84,reflection+.87);
      ctx.strokeStyle=climate.kind==='dry'?'#ffc07099':'#a3ddffb6';
      ctx.lineWidth=1.25;
      ctx.stroke();
      ctx.restore();
    }
  } else {
    ellipse(ctx,x,y,r*.85,r*.85,null,'#a569584f',1);
    ctx.beginPath();
    ctx.moveTo(x-r*.35,y-r*.35);
    ctx.lineTo(x+r*.35,y+r*.35);
    ctx.moveTo(x-r*.35,y+r*.35);
    ctx.lineTo(x+r*.35,y-r*.35);
    ctx.strokeStyle='#d68a73';
    ctx.stroke();
  }
  const tag={ocean:'Liquid water possible',ice:'Frozen',dry:'Liquid water unstable',unknown:'Climate unavailable',engulfed:'Orbit engulfed'}[climate.kind];
  ctx.font=(compact?'11':'13')+'px system-ui';
  ctx.textAlign='center';
  ctx.fillStyle='#e8dbe9';
  ctx.fillText(tag,x,y+r+19);
}
