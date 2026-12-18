// Photosphere model, event catalog, and WebGL shader
const SOLAR_DAYS_PER_SECOND = .15;
const solarDegreesPerDay = (latitude) => 14.4-4.4*Math.sin(latitude)**2;
const angularSpeed = (lat) => solarDegreesPerDay(lat)*Math.PI/180*SOLAR_DAYS_PER_SECOND;
const regions = [[-.58,.22,.092],[.71,-.30,.112],[2.15,.55,.105],[-2.43,-.39,.087]];
const magneticColors = ['#e179cf', '#77bcff', '#c693ff'];
const scene = {
  yaw: 0, pitch: .03, zoom: 1, width: 0, height: 0, radius: 0, cx: 0, cy: 0,
  running: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  time: 0, phase: 0, rate: 1, event: 'rotation', layer: 0, activeLon: 0, activeLat: .23
};
const programText = {
  rotation: ['Surface rotation', 'Sunspots drift with the surface. Lower latitudes rotate faster than regions nearer the poles.'],
  flare: ['Solar flare', 'A sharp burst of radiation follows a rapid release of magnetic energy. Watch the bright ribbons trace the active region.'],
  prominence: ['Prominence', 'Magnetic fields support cooler, dense plasma above the visible surface. Follow the bright strands along the arch.'],
  sunspots: ['Sunspot emergence', 'A pair of dark sunspots grows as a magnetic region emerges. Switch to Magnetic field to see the two polarities.'],
  wind: ['Coronal hole and fast wind', 'An open magnetic field lets fast solar wind stream outward. Coronal holes look dark in extreme ultraviolet.'],
  spicules: ['Spicule burst', 'Narrow jets rise in the chromosphere. Each jet appears and fades on its own timeline.'],
  cme: ['Coronal mass ejection', 'A cloud of plasma and magnetic field expands away from the Sun. Replay the launch or switch to 0.25× to follow its leading edge.']
};
const vertex = `
attribute vec2 aPosition;
void main(){gl_Position=vec4(aPosition,0.,1.);}
`;
const fragment = `
precision highp float;
uniform vec2 uCenter;
uniform float uRadius,uTime,uPhase,uLayer,uFlash;
uniform vec3 uRight,uUp,uFront,uActive;
uniform vec2 uEvent;
uniform vec4 uSpots[4];
float hash(vec3 p) {
  p=fract(p*.3183099+vec3(.11,.24,.36))*17.;
  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float noise(vec3 p) {
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float ridge(vec3 v){return 1.-abs(2.*noise(v)-1.);}
void main(){
  vec2 p=(gl_FragCoord.xy-uCenter)/uRadius;
  float r=length(p);
  if(r>2.1) discard;
  if(r>=1.){
    float angle=atan(p.y,p.x);
    float wisps=pow(ridge(vec3(normalize(p)*11.,r*2.5+uTime*.02)),5.);
    float fans=pow(.5+.5*cos(angle*6.+sin(angle*3.)*1.3),4.);
    float strand=pow(ridge(vec3(normalize(p+(r-1.)*vec2(.04,-.06))*32.,r*1.2)),10.);
    float streamer=pow(ridge(vec3(normalize(p)*5.4,r*1.25)),11.);
    float falloff=pow(max(0.,1.-(r-1.)/1.1),2.);
    float halo=exp(-(r-1.)*5.4)*(.095+wisps*.17+fans*.12)+falloff*(streamer*.12+strand*.115);
    float edge=exp(-(r-1.)*42.)*(.22+.41*wisps+.49*strand);
    vec3 glow=mix(vec3(1.,.24,.069),vec3(.72,.49,1.),uLayer*.24);
    glow=mix(glow,vec3(1.,.70,.34),clamp(edge*1.15,0.,1.));
    gl_FragColor=vec4(glow,clamp((halo*(1.+uLayer*.54)+edge)*falloff,0.,.96));
    return;
  }
  float k=sqrt(max(0.,1.-r*r));
  vec3 n=uRight*p.x+uUp*p.y+uFront*k;
  float lon=atan(n.x,n.z);
  float lat=asin(clamp(n.y,-1.,1.));
  float rot=lon-uTime*(14.4-4.4*n.y*n.y)*0.00261799388;
  vec3 q=vec3(sin(rot)*cos(lat),sin(lat),cos(rot)*cos(lat));
  float large=noise(q*4.8);
  float stir=noise(q*14.+vec3(uPhase*.065,0.,0.));
  float ripples=ridge(q*56.+vec3(stir*.9,0.,uPhase*.07));
  float grain=ridge(q*147.+vec3(stir*.7,uPhase*.09,0.));
  float grit=noise(q*276.+vec3(uPhase*.1));
  float turbulence=noise(q*23.+vec3(uPhase*.16,-.12,0.));
  float filaments=pow(ridge(q*92.+vec3(stir*.98,turbulence*1.44,large*.62)),5.);
  float heat=large*.46+stir*.20+ripples*.17+grain*.12+filaments*.16+(grit-.5)*.08;
  vec3 cool=vec3(.27,.018,.012), mid=vec3(.98,.24,.049), hot=vec3(1.,.79,.39);
  vec3 col=mix(mix(cool,mid,smoothstep(.18,.68,heat)),hot,smoothstep(.50,.99,heat));
  float spot=0.;
  float polarity=0.;
  for(int j=0;j<4;j++){
    vec3 center=uSpots[j].xyz;
    float size=uSpots[j].w;
    float d=distance(q,center)*(1.+(grain-.5)*.25);
    float umbra=1.-smoothstep(size*.25,size*.53,d);
    float penumbra=(1.-smoothstep(size*.51,size,d))*.6;
    spot=max(spot,max(umbra*.97,penumbra));
    vec3 tangent=normalize(cross(vec3(0.,1.,0.),center));
    float red=1.-smoothstep(.015,size*1.32,distance(q,normalize(center+tangent*size*.44)));
    float blue=1.-smoothstep(.015,size*1.32,distance(q,normalize(center-tangent*size*.54)));
    polarity+=red-blue;
  }
  vec3 activeTangent=normalize(cross(vec3(0.,1.,0.),uActive));
  float pairSize=.078*uEvent.y;
  if(uEvent.x>.5 && uEvent.x<1.5){
    float left=distance(n,normalize(uActive-activeTangent*.078));
    float right=distance(n,normalize(uActive+activeTangent*.083));
    float d=min(left,right*.82)*(1.+(grain-.5)*.4);
    float pair=1.-smoothstep(pairSize*.38+.001,pairSize+.002,d);
    spot=max(spot,pair*.96);
    polarity+=.8*(exp(-left*left*105.)-exp(-right*right*105.))*uEvent.y;
  }
  col*=1.-spot*.965;
  col*=.43+.58*pow(k,.46);
  col+=vec3(.76,.12,.022)*exp(-k*23.)*.75;
  if(uLayer>.5 && uLayer<1.5){
    col=mix(col*.44,vec3(.88,.22,.085),smoothstep(.48,.98,heat)*.42);
    col+=vec3(.55,.13,.055)*exp(-k*15.);
  }
  if(uLayer>1.5){
    vec3 neutral=mix(vec3(.065,.048,.11),vec3(.36,.24,.42),heat);
    vec3 field=polarity>0.?vec3(.98,.24,.49):vec3(.20,.60,1.);
    col=mix(neutral,field,clamp(abs(polarity)*2.1,0.,.95))*(.49+.51*k);
  }
  float d=distance(n,uActive);
  if(uEvent.x>1.5 && uLayer>.5 && uLayer<1.5){
    float hole=1.-smoothstep(.15,.38,d+(stir-.48)*.15);
    col*=1.-hole*.79*uEvent.y;
  }
  float flare=exp(-d*d*95.)*(.36+.64*pow(grain,3.))*uFlash;
  col+=flare*vec3(1.6,1.,.66);
  gl_FragColor=vec4(col,1.);
}
`;

function createRenderer() {
  const gl = surface.getContext('webgl', { alpha:true, antialias:false, powerPreference:'high-performance', premultipliedAlpha:false });
  if (!gl) return null;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'aPosition');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(['Center','Radius','Time','Phase','Layer','Flash','Right','Up','Front','Active','Event','Spots[0]'].map((name) => [name,gl.getUniformLocation(program,'u'+name)]));
  gl.uniform4fv(uniforms['Spots[0]'], regions.flatMap(([lon,lat,size]) => [...spherical(lon,lat),size]));
  return function render(camera, active, flash) {
    const ratio = surface.width / scene.width;
    gl.viewport(0,0,surface.width,surface.height);
    gl.uniform2f(uniforms.Center,scene.cx*ratio,surface.height-scene.cy*ratio);
    gl.uniform1f(uniforms.Radius,scene.radius*ratio);
    gl.uniform1f(uniforms.Time,scene.time);
    gl.uniform1f(uniforms.Phase,scene.phase);
    gl.uniform1f(uniforms.Layer,scene.layer);
    gl.uniform1f(uniforms.Flash,flash);
    gl.uniform3fv(uniforms.Right,camera.right);
    gl.uniform3fv(uniforms.Up,camera.up);
    gl.uniform3fv(uniforms.Front,camera.front);
    gl.uniform3fv(uniforms.Active,active);
    gl.uniform2f(uniforms.Event,scene.event==='sunspots'?1:scene.event==='wind'?2:0,
      Math.sin(clamp(scene.phase/7,0,1)*Math.PI/2));
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

let renderer;
function loadRenderer() {
  try { renderer = createRenderer(); }
  catch (error) { console.error(error); renderer = null; }
  $('fallback').hidden = Boolean(renderer);
}
surface.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  renderer = null;
  $('fallback').hidden = false;
});
surface.addEventListener('webglcontextrestored', loadRenderer);
loadRenderer();

let seed = 59191;
function random() {
  seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const starList = Array.from({length:380}, () => [random(),random(),random(),random()]);
const particles = Array.from({length:360}, () => [random(),random(),random(),random()]);
const texels = Array.from({length:1800}, () => [random(), Math.asin(random()*2-1), random(), random()]);

function resize() {
  const { width, height } = stage.getBoundingClientRect();
  if (!width || !height) return;
  Object.assign(scene,{width,height,cx:width*.5,cy:height*.51});
  const pixelRatio = Math.min(devicePixelRatio || 1,2);
  const shaderRatio = Math.min(pixelRatio, 1.25, Math.sqrt(820000/(width*height)));
  surface.width = Math.max(1,Math.round(width*shaderRatio));
  surface.height = Math.max(1,Math.round(height*shaderRatio));
  for (const ctx of [stars,effects]) {
    ctx.canvas.width = Math.round(width*pixelRatio);
    ctx.canvas.height = Math.round(height*pixelRatio);
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  }
  for (const [x,y,brightness,hue] of starList) {
    const radius = .25 + brightness ** 6 * 1.08;
    stars.fillStyle = hue < .32 ? 'rgba(167,188,236,'+(.09+brightness*.48)+')' : 'rgba(246,220,207,'+(.10+brightness*.55)+')';
    stars.beginPath();
    stars.arc(x*width,y*height,radius,0,tau);
    stars.fill();
  }
}
new ResizeObserver(resize).observe(stage);
resize();
