// Stellar estimates, phase data, and the H–R diagram
const trackMass={solar:1,massive:15,extreme:35};
const phaseModels={
  solar:[null,[3900,3],[0,0],[3600,74],[60000,.03],[24000,.013]],
  massive:[null,[5600,9],[0,0],[3900,580],null,null],
  extreme:[null,[6800,17],[0,0],[72000,2.8],null,null]
};

function mainSequence(mass) {
  const luminosity=mass<=10?mass**3.5:10**3.5*(mass/10)**2.5;
  const radius=mass**.72;
  const temperature=SOLAR_TEMP*(luminosity/radius**2)**.25;
  return {luminosity,radius,temperature,lifetime:1e10*mass/luminosity};
}

function stellarState(track,index) {
  const sample=phaseModels[track][index];
  if (!sample) return null;
  if (index===2) return mainSequence(trackMass[track]);
  const [temperature,radius]=sample;
  return {temperature,radius,luminosity:radius**2*(temperature/SOLAR_TEMP)**4};
}

// CSV values are the same representative waypoints as the diagram, not observed star data.
function stellarTrackCsv(track, stages) {
  if (!Object.hasOwn(trackMass,track) || !Array.isArray(stages) || stages.length!==phaseModels[track].length) throw new Error('Unknown stellar track');
  const quote=value=>'"'+String(value).replaceAll('"','""')+'"';
  const number=value=>Number.isFinite(value)?Number(value.toPrecision(8)):'';
  const heading='model,starting_mass_solar,stage,display_progress_percent,temperature_K,radius_solar,luminosity_solar,estimated_main_sequence_lifetime_years';
  const duration=mainSequence(trackMass[track]).lifetime;
  return [heading,...stages.map(([progress,name],index)=>{
    const state=stellarState(track,index);
    return ['illustrative_waypoint',trackMass[track],quote(name),progress,number(state?.temperature),number(state?.radius),number(state?.luminosity),number(duration)].join(',');
  })].join('\r\n')+'\r\n';
}

function durationLabel(years) {
  return years>=1e9?formatNumber(years/1e9,2)+' Gyr':formatNumber(years/1e6,2)+' Myr';
}

function updateStellarMetrics(track,index) {
  const current=stellarState(track,index);
  setText('star-temperature',current?formatNumber(Math.round(current.temperature/10)*10)+' K':'—');
  setText('star-luminosity',current?Number(current.luminosity.toPrecision(3)).toLocaleString('en-US',{maximumFractionDigits:6})+' L☉':'—');
  setText('star-radius',current?formatNumber(current.radius,3)+' R☉':'—');
  setText('star-lifetime',durationLabel(mainSequence(trackMass[track]).lifetime));
  const wording=current?'Highlighted point: '+tracks[track].stages[index][1]:'This phase has no photospheric point in the model.';
  setText('hr-status',wording);
}

const hrContext=$('hr-canvas').getContext('2d');
let hrSignature='';

function renderHR(size) {
  const {width,height}=size;
  const ctx=hrContext;
  const left=48,right=width-15,top=13,bottom=height-31;
  if(right<=left || bottom<=top)return;
  const x=(T)=>mix(left,right,(Math.log10(100000)-Math.log10(T))/(Math.log10(100000)-Math.log10(2500)));
  const y=(L)=>mix(bottom,top,(Math.log10(L)+4)/10);
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle='#0b101a';
  ctx.fillRect(left,top,right-left,bottom-top);
  ctx.font='11px system-ui';
  ctx.lineWidth=1;
  for(const [lum,label] of [[1e-4,'10⁻⁴'],[.01,'10⁻²'],[1,'1'],[100,'10²'],[1e4,'10⁴'],[1e6,'10⁶']]){
    const py=y(lum);
    ctx.strokeStyle='#303446';
    ctx.beginPath();
    ctx.moveTo(left,py);
    ctx.lineTo(right,py);
    ctx.stroke();
    ctx.fillStyle='#b6b9ca';
    ctx.textAlign='right';
    ctx.fillText(label,left-5,py+3.5);
  }
  for(const [temp,label] of [[80000,'80k'],[40000,'40k'],[20000,'20k'],[10000,'10k'],[5000,'5k'],[2500,'2.5k']]){
    const px=x(temp);
    ctx.strokeStyle='#2a3042';
    ctx.beginPath();
    ctx.moveTo(px,top);
    ctx.lineTo(px,bottom);
    ctx.stroke();
    ctx.fillStyle='#b6b9ca';
    ctx.textAlign='center';
    ctx.fillText(label,px,bottom+13);
  }
  ctx.fillText('Temperature (K)',(left+right)/2,height-3);
  ctx.save();
  ctx.translate(10,(top+bottom)/2);
  ctx.rotate(-Math.PI/2);
  ctx.fillText('Luminosity (L☉)',0,0);
  ctx.restore();
  const samples=phaseModels[lifeState.mass].map((_,i)=>stellarState(lifeState.mass,i));
  let previous=null;
  for(const [index,sample] of samples.entries()){
    if (!sample) {previous=null;continue;}
    const px=x(sample.temperature),py=y(sample.luminosity);
    if(previous) {
      ctx.strokeStyle='#ae8ac4';
      ctx.lineWidth=1.4;
      ctx.beginPath();
      ctx.moveTo(previous[0],previous[1]);
      ctx.lineTo(px,py);
      ctx.stroke();
    }
    previous=[px,py];
    const active=index===lifeState.chapter;
    ellipse(ctx,px,py,active?6:3.4,active?6:3.4,active?'#ffbf91':'#b9a7e4','#241a34',1);
  }
}
