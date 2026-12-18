// Planet presets, stellar tracks, and mode navigation
const planets = [
  {name:'Mercury',a:.39,e:.206,display:.29,phase:.6,r:5,tone:'#9e8a80',light:'#e1c0a4',type:'rock',caption:'A cratered rocky world with the fastest orbit of the planets shown.'},
  {name:'Earth',a:1,e:.017,display:.51,phase:1.24,r:8,tone:'#205391',light:'#71c7f5',type:'ocean',caption:'An ocean world. In this simulation a directed solar storm lights up its polar auroras.'},
  {name:'Mars',a:1.52,e:.093,display:.66,phase:3.1,r:6,tone:'#a7472c',light:'#f7aa78',type:'rock',caption:'A rocky planet with a rusty surface and polar ice caps.'},
  {name:'Saturn',a:9.58,e:.056,display:.89,phase:5.0,r:14,tone:'#a7885c',light:'#f5d9a4',type:'rings',caption:'A gas giant with broad bands and a ring system made mostly of icy particles.'}
];
const tracks = {
  solar:{mass:'1 SOLAR MASS',stages:[
    [0,'Stellar nursery','cloud','A dense pocket of a molecular cloud begins collapsing under gravity.'],
    [9,'Protostar','proto','Infalling gas feeds a growing star and forms a surrounding disk.'],
    [19,'Main sequence','yellow','Hydrogen fusion powers a stable, Sun-like star.'],
    [67,'Red giant','red','When core hydrogen runs low, the outer layers swell and cool.'],
    [79,'Planetary nebula','nebula','The star sheds its outer gas. The exposed hot core lights the expanding shell.'],
    [92,'White dwarf','dwarf','A compact stellar core slowly cools as its stored heat radiates away.']
  ]},
  massive:{mass:'15 SOLAR MASSES',stages:[
    [0,'Stellar nursery','cloud','A concentrated part of a gas and dust cloud collapses.'],
    [9,'Protostar','proto','Rapid accretion builds a massive young star.'],
    [19,'Main sequence','blue','A hot, luminous star consumes hydrogen more rapidly than a Sun-like star.'],
    [67,'Red supergiant','red','The envelope expands while heavier elements fuse in the interior.'],
    [83,'Core-collapse supernova','blast','The central core collapses and a shock can blast the outer layers into space.'],
    [93,'Neutron star','neutron','In this track the collapse leaves a dense neutron star inside an expanding remnant.']
  ]},
  extreme:{mass:'35 SOLAR MASSES',stages:[
    [0,'Stellar nursery','cloud','A dense region of a cloud collapses and feeds a very massive star.'],
    [9,'Protostar','proto','Gas feeds the growing star through a disk while outflows carry material away.'],
    [19,'Main sequence','blue','A very hot star burns through its hydrogen rapidly.'],
    [67,'Stripped massive star','blue','Powerful winds expose hotter layers in this illustrative evolutionary path.'],
    [83,'Core collapse','blast','The core collapses. This example shows an ejection before the remnant settles.'],
    [93,'Black hole','black','This track leaves a black hole. The glowing disk depicts surrounding material.']
  ]}
};

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const planetState = {days:0,focus:0,speed:15,running:!reducedMotion,storm:null,end:1461};
const testPlanet={name:'Test orbit',a:1.75,e:.45,display:.64,phase:.8,r:6,type:'rock',tone:'#615a9c',light:'#c0aaee',caption:'Adjust the semimajor axis and eccentricity to compare the orbit, period, and instantaneous speed.'};
const lifeState = {progress:0,mass:'solar',running:false,clock:0,chapter:-1};
const planetCanvas = $('planet-canvas');
const lifeCanvas = $('life-canvas');
const planetContext = planetCanvas.getContext('2d');
const lifeContext = lifeCanvas.getContext('2d');
let activeMode = 'solar';
let alternateSignature = '';

function prepareCanvas(context) {
  const canvas=context.canvas;
  const bounds=canvas.getBoundingClientRect();
  const ratio=Math.min(devicePixelRatio || 1,1.8);
  const width=Math.round(bounds.width);
  const height=Math.round(bounds.height);
  if (!width || !height) return null;
  const pixelWidth=Math.round(width*ratio);
  const pixelHeight=Math.round(height*ratio);
  if (canvas.width!==pixelWidth || canvas.height!==pixelHeight) {
    canvas.width=pixelWidth;
    canvas.height=pixelHeight;
  }
  context.setTransform(ratio,0,0,ratio,0,0);
  return {width,height};
}

function toggleGroup(id, key, value) {
  for (const button of $(id).querySelectorAll('button')) {
    button.setAttribute('aria-pressed',button.dataset[key]===String(value));
  }
}

document.querySelector('.mode-nav').addEventListener('click',(event) => {
  const button=event.target.closest('[data-mode]');
  if (!button) return;
  activeMode=button.dataset.mode;
  for (const name of ['solar','planet','life']) $(name+'-panel').hidden=name!==activeMode;
  for (const item of document.querySelectorAll('[data-mode]')) item.setAttribute('aria-pressed',item===button);
  alternateSignature='';
});
