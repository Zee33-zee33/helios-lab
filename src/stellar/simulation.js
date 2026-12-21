// Stellar stage navigation and scene rendering
function chapterFor(stages,progress) {
  return stages.findLastIndex(([start])=>progress>=start);
}

function updateLifeControls() {
  const track=tracks[lifeState.mass];
  const chapter=chapterFor(track.stages,lifeState.progress);
  const [,name,,description]=track.stages[chapter];
  if (lifeState.chapter!==chapter) {
    lifeState.chapter=chapter;
    $('life-view').textContent=name.toUpperCase();
    $('life-name').textContent=name;
    $('life-description').textContent=description;
    toggleGroup('life-chapters','chapter',chapter);
    updateStellarMetrics(lifeState.mass,chapter);
  }
  const percent=Math.floor(lifeState.progress)+'%';
  if ($('life-time').value!==percent) $('life-time').value=percent;
  $('life-timeline').value=lifeState.progress;
  setText('life-play',lifeState.running?'Pause':lifeState.progress>=100?'Replay':'Play');
}

function setLifeMass(mass) {
  lifeState.mass=mass;
  lifeState.chapter=-1;
  const track=tracks[mass];
  $('mass-label').textContent=track.mass;
  $('life-chapters').replaceChildren(...track.stages.map(([,name],index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='action';
    button.dataset.chapter=index;
    button.textContent=name;
    return button;
  }));
  alternateSignature='';
  updateLifeControls();
}
$('life-masses').addEventListener('click',(event) => {
  const button=event.target.closest('[data-mass]');
  if (!button) return;
  toggleGroup('life-masses','mass',button.dataset.mass);
  setLifeMass(button.dataset.mass);
});
$('life-chapters').addEventListener('click',(event) => {
  const button=event.target.closest('[data-chapter]');
  if (!button) return;
  lifeState.progress=tracks[lifeState.mass].stages[Number(button.dataset.chapter)][0];
  lifeState.running=false;
  updateLifeControls();
});
$('life-export').onclick=()=>{
  const data=stellarTrackCsv(lifeState.mass,tracks[lifeState.mass].stages);
  const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='helios-'+lifeState.mass+'-modeled-stellar-track.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  setText('life-export-status','Exported representative model stages. Blank measurements are not modeled; display progress is not physical elapsed time.');
};
$('life-play').onclick=() => {
  if (lifeState.progress>=100) lifeState.progress=0;
  lifeState.running=!lifeState.running;
  updateLifeControls();
};
$('life-timeline').oninput=() => {
  lifeState.progress=Number($('life-timeline').value);
  lifeState.running=false;
  updateLifeControls();
};


function drawStellarGas(context,x,y,radius,phase,kind,local) {
  const explosion=kind==='blast';
  const shell=kind==='nebula'||explosion||kind==='neutron';
  const disk=kind==='proto'||kind==='black';
  const black=kind==='black';
  const hot=explosion||black;
  context.save();
  context.globalCompositeOperation='screen';
  const base=shell?mix(.40,1.02,local):disk?.72:1;
  for (const [a,b,c,d] of particles) {
    const arm=Math.floor(d*4);
    const distance=disk?mix(.18,1,Math.sqrt(b)):shell?mix(.55,1,b):Math.sqrt(b);
    const theta=a*tau+(disk?phase*.58*(1-b):phase*.07)+arm*1.55+distance*(shell?.56:1.8);
    const spread=distance*radius*base*(shell?.82+.25*Math.sin(theta*2)**2:1);
    const sx=x+Math.cos(theta)*spread;
    const sy=y+Math.sin(theta)*spread*(disk?.31:shell?.69:.64)+ (disk?0:(c-.5)*radius*.16);
    const r=Math.max(.6,radius*(.006+c*(disk?.020:.039)));
    const color=hot?(d<.55?'242,100,57':'255,196,111'):(d<.45?'204,97,181':d<.76?'110,166,246':'84,221,214');
    ellipse(context,sx,sy,r*1.46,r,'rgba('+color+','+(.12+c*.37)+')');
  }
  if (shell || disk) {
    for (let i=0;i<6;i++) {
      const r=radius*base*(shell?.61+i*.075:.27+i*.10);
      ellipse(context,x,y,r,r*(disk?.31:.69),null,hot?'#f3835938':'#a697f939',Math.max(.6,r*.025),disk?-.13:.12*i);
    }
  }
  context.restore();
  if (black) {
    ellipse(context,x,y,radius*.19,radius*.19,'#020207','#ffb977',Math.max(1,radius*.008));
    ellipse(context,x,y+radius*.038,radius*.29,radius*.050,null,'#fbb676ad',Math.max(1,radius*.014),-.09);
  }
}

function paintLife(size) {
  const {width,height}=size;
  const context=lifeContext;
  const track=tracks[lifeState.mass];
  const index=chapterFor(track.stages,lifeState.progress);
  const [start,,kind]=track.stages[index];
  const finish=track.stages[index+1]?.[0] ?? 100;
  const local=clamp((lifeState.progress-start)/(finish-start),0,1);
  const phase=lifeState.clock+local*9;
  const showPlanet=$('life-planet-visible').checked;
  const compact=width<510;
  const x=width*(showPlanet?.37:.5),y=height*(showPlanet&&compact?.43:.50),radius=Math.min(width,height)*(showPlanet?.315:.38);
  drawBackdrop(context,width,height,'life');
  if(showPlanet) paintClimatePlanet(context,size,index,phase,x,y);
  if (kind==='cloud'||kind==='proto'||kind==='nebula'||kind==='blast'||kind==='black'||kind==='neutron') {
    paintStellarCloud(context,x,y,radius,phase,kind,local);
    drawStellarGas(context,x,y,radius,phase,kind,local);
  }
  if(kind==='cloud') {
    const haze=context.createRadialGradient(x,y,0,x,y,radius*.92);
    haze.addColorStop(0,'#f4a3c96b');
    haze.addColorStop(.4,'#8a638642');
    haze.addColorStop(1,'transparent');
    ellipse(context,x,y,radius,radius*.82,haze);
    return;
  }
  if (kind==='black') return;
  const styles={
    proto:[.17,'#ff9b63',true],
    yellow:[.46,'#ffb666',true],
    blue:[.51,'#a1c5ff',false],
    red:[mix(.53,.80,local),'#ee6b55',true],
    nebula:[.072,'#c3daff',false],
    blast:[mix(.18,.025,local),'#ffeabc',true],
    dwarf:[.075,'#c6d9ff',false],
    neutron:[.048,'#c9e5ff',false]
  };
  const [scale,color,warm]=styles[kind];
  drawStarOrb(context,x,y,radius*scale,color,warm,phase);
  if (kind==='neutron') {
    const angle=phase*1.7;
    context.save();
    context.translate(x,y);
    context.rotate(angle);
    for(const sign of [-1,1]) {
      const beam=context.createLinearGradient(0,0,0,sign*radius*.77);
      beam.addColorStop(0,'#bfe7ffaf');
      beam.addColorStop(1,'transparent');
      context.fillStyle=beam;
      context.beginPath();
      context.moveTo(0,0);
      context.lineTo(-radius*.064,sign*radius*.77);
      context.lineTo(radius*.064,sign*radius*.77);
      context.fill();
    }
    context.restore();
  }
}
