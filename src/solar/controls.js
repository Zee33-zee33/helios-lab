// Solar playback, layer selection, orbit and zoom
function syncTime() {
  $('timeline').value = scene.phase;
  $('timer').value = scene.phase.toFixed(1).padStart(4,'0')+' s';
  $('play').textContent = scene.running ? 'Pause' : scene.phase>=20 ? 'Replay' : 'Play';
}

function selectEvent(event) {
  scene.event = event;
  scene.phase = 0;
  scene.running = true;
  const target = ({cme:.90,prominence:1.17,spicules:1.45,wind:.64,sunspots:.19})[event] ?? .49;
  if (event==='wind') setSolarLayer(1);
  if (event==='sunspots') setSolarLayer(0);
  scene.activeLon = scene.yaw+target;
  scene.activeLat = clamp(scene.pitch+.24,-.90,.9);
  if (event==='cme' && scene.zoom>1) setZoom(1);
  $('event-name').textContent = programText[event][0];
  $('event-description').textContent = programText[event][1];
  for (const button of $('events').querySelectorAll('button')) {
    const selected = button.dataset.event===event;
    button.classList.toggle('primary',selected);
    button.setAttribute('aria-pressed',selected);
  }
  syncTime();
}
$('events').addEventListener('click',(event) => {
  const button = event.target.closest('[data-event]');
  if (button) selectEvent(button.dataset.event);
});
for (const button of $('events').querySelectorAll('button')) {
  const selected = button.dataset.event===scene.event;
  button.classList.toggle('primary',selected);
  button.setAttribute('aria-pressed',selected);
}

function groupControl(id, key, action) {
  $(id).addEventListener('click',(event) => {
    const button = event.target.closest('button');
    if (!button) return;
    for (const item of $(id).querySelectorAll('button')) item.setAttribute('aria-pressed',item===button);
    action(Number(button.dataset[key]));
  });
}
function setSolarLayer(value) {
  scene.layer=value;
  for (const button of $('layers').querySelectorAll('button')) {
    button.setAttribute('aria-pressed',Number(button.dataset.layer)===value);
  }
  $('view-label').textContent=['PHOTOSPHERE','CORONA','MAGNETIC FIELD'][value];
}
groupControl('layers','layer',setSolarLayer);
groupControl('rates','rate',(value) => { scene.rate=value; });
$('play').addEventListener('click',() => {
  if (scene.phase>=20 && !scene.running) {
    scene.time-=scene.phase;
    scene.phase=0;
  }
  scene.running=!scene.running;
  syncTime();
});
$('timeline').addEventListener('input',() => {
  const next = Number($('timeline').value);
  scene.time+=next-scene.phase;
  scene.phase=next;
  scene.running=false;
  syncTime();
});

function setZoom(zoom) {
  scene.zoom=clamp(zoom,.67,2.6);
  $('zoom-label').textContent=scene.zoom.toFixed(2)+'× ZOOM';
  $('out').disabled=scene.zoom<=.67;
  $('in').disabled=scene.zoom>=2.6;
}
function moveCamera(dx,dy) {
  scene.yaw=(scene.yaw+dx)%tau;
  scene.pitch=clamp(scene.pitch+dy,-1.28,1.28);
}
$('in').onclick=() => setZoom(scene.zoom*1.18);
$('out').onclick=() => setZoom(scene.zoom/1.18);
$('home').onclick=() => { scene.yaw=0; scene.pitch=.03; setZoom(1); };
let pointer = null;
stage.addEventListener('pointerdown',(event) => {
  if (event.target.closest('button') || event.button!==0 || pointer) return;
  stage.setPointerCapture(event.pointerId);
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
});
stage.addEventListener('pointermove',(event) => {
  if (pointer?.id!==event.pointerId) return;
  moveCamera((pointer.x-event.clientX)*.007,(event.clientY-pointer.y)*.007);
  pointer.x=event.clientX;
  pointer.y=event.clientY;
});
stage.addEventListener('lostpointercapture',(event) => {
  if (pointer?.id===event.pointerId) pointer=null;
});
stage.addEventListener('wheel',(event) => {
  event.preventDefault();
  setZoom(scene.zoom*Math.exp(-clamp(event.deltaY,-120,120)*.002));
},{passive:false});
stage.addEventListener('keydown',(event) => {
  if (event.target!==stage) return;
  const moves={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,.13],ArrowDown:[0,-.13]};
  if (moves[event.key]) moveCamera(...moves[event.key]);
  else if (event.key==='+' || event.key==='=') setZoom(scene.zoom*1.18);
  else if (event.key==='-') setZoom(scene.zoom/1.18);
  else return;
  event.preventDefault();
});
