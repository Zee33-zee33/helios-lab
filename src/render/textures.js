// Seeded terrain, stellar clouds, and bounded caches
const noiseLerp=(n)=>n*n*(3-2*n);
function hashNoise(x,y,z) {
  let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1442695041);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
function spatialNoise(x,y,z) {
  const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
  const px=noiseLerp(x-ix),py=noiseLerp(y-iy),pz=noiseLerp(z-iz);
  const a=mix(mix(hashNoise(ix,iy,iz),hashNoise(ix+1,iy,iz),px),mix(hashNoise(ix,iy+1,iz),hashNoise(ix+1,iy+1,iz),px),py);
  const b=mix(mix(hashNoise(ix,iy,iz+1),hashNoise(ix+1,iy,iz+1),px),mix(hashNoise(ix,iy+1,iz+1),hashNoise(ix+1,iy+1,iz+1),px),py);
  return mix(a,b,pz);
}
function layeredNoise(x,y,z) {
  return spatialNoise(x,y,z)*.58+spatialNoise(x*2.07,y*2.07,z*2.07)*.28+spatialNoise(x*4.01,y*4.01,z*4.01)*.14;
}

const terrainTextures=new Map();
const globeFrames=new Map();
const dustTextures=new Map();

function textureCanvas(width,height,paint) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const context=canvas.getContext('2d');
  if(!context)return null;
  const image=context.createImageData(width,height);
  paint(image.data);
  context.putImageData(image,0,0);
  return {canvas,image};
}

function terrainPixel(type,x,y,z) {
  const terrain=layeredNoise(x*4.4+3,y*4.4-5,z*4.4+12);
  const fine=layeredNoise(x*22,y*22,z*22+4);
  const cloud=layeredNoise(x*12+y*2+17,y*8+6,z*12-9);
  const latitude=Math.abs(y);
  if(type==='ocean'){
    const coast=terrain-.49+fine*.057;
    let color;
    if(latitude>.905+terrain*.057)color=[197+54*fine,219+34*fine,227+26*fine];
    else if(coast<0) {
      const shallow=clamp(1+coast*20,0,1);
      color=[12+17*shallow,41+56*shallow+24*fine,95+34*shallow+22*fine];
    } else {
      const desert=clamp((terrain-.55)*8+latitude*.52,0,1);
      color=[mix(36,178,desert)+fine*21,mix(94,142,desert)+fine*25,mix(64,83,desert)+fine*12];
    }
    const plume=clamp((cloud-.54)*3.15,0,.87);
    return color.map((v,i)=>mix(v,[233,242,249][i],plume));
  }
  if(type==='ice'){
    const fractures=(1-Math.abs(spatialNoise(x*16+5,y*16,z*16)*2-1))**18;
    return [145+94*fine-fractures*45,181+68*fine-fractures*28,210+45*fine-fractures*12];
  }
  if(type==='rings'){
    const stripes=.43+.34*Math.sin(y*44+terrain*2)+.19*Math.sin(y*109+fine*.65);
    return [164+stripes*76,123+stripes*81,87+stripes*78];
  }
  const craters=(1-Math.abs((fine-.51)*2))**15*.14;
  if(type==='scorched') {
    const vein=clamp((terrain-.54)*7.5,0,1);
    return [105+fine*79+vein*57,54+fine*63+vein*20,36+fine*40];
  }
  return [95+terrain*69+craters*65,75+fine*71+craters*55,66+fine*60+craters*42];
}

function terrainMap(type) {
  if(terrainTextures.has(type))return terrainTextures.get(type);
  const width=288,height=144;
  const pixels=new Uint8ClampedArray(width*height*3);
  for(let row=0;row<height;row++){
    const lat=Math.PI*(.5-row/(height-1)), y=Math.sin(lat), spread=Math.cos(lat);
    for(let col=0;col<width;col++){
      const lon=col/width*tau;
      const rgb=terrainPixel(type,Math.cos(lon)*spread,y,Math.sin(lon)*spread);
      const i=(row*width+col)*3;
      pixels[i]=rgb[0];pixels[i+1]=rgb[1];pixels[i+2]=rgb[2];
    }
  }
  const map={width,height,pixels};
  terrainTextures.set(type,map);
  return map;
}

function paintGlobeTerrain(ctx,planet,x,y,radius,rotation) {
  const frame=Math.round((rotation%1+1)%1*52)%52;
  const key=planet.type+':'+frame;
  let disk=globeFrames.get(key);
  if(!disk) {
    const size=144;
    const map=terrainMap(planet.type);
    disk=textureCanvas(size,size,(pixels)=>{
      for(let row=0;row<size;row++)for(let col=0;col<size;col++){
        const nx=(2*col+1)/size-1,ny=1-(2*row+1)/size;
        const s=nx*nx+ny*ny;
        if(s>=1)continue;
        const z=Math.sqrt(1-s);
        const lon=(Math.atan2(nx,z)/tau+frame/52+1)%1;
        const lat=Math.asin(ny);
        const src=(Math.round((.5-lat/Math.PI)*(map.height-1))*map.width+Math.floor(lon*map.width))*3;
        const out=(row*size+col)*4;
        for(let k=0;k<3;k++)pixels[out+k]=map.pixels[src+k]*(.68+.32*z);
        pixels[out+3]=Math.round(255*clamp((1-Math.sqrt(s))*size/1.8,0,1));
      }
    });
    if(!disk)return false;
    if(globeFrames.size>=42)globeFrames.delete(globeFrames.keys().next().value);
    globeFrames.set(key,disk);
  }
  ctx.drawImage(disk.canvas,x-radius,y-radius,radius*2,radius*2);
  return true;
}

function dustTexture(key) {
  if(dustTextures.has(key))return dustTextures.get(key);
  const w=190,h=132;
  const warm=key==='planet'||key==='blast'||key==='black'||key==='proto';
  const disk=key==='proto'||key==='black';
  const texture=textureCanvas(w,h,(pixels)=>{
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(i/w-.5)*2,y=(j/h-.5)*2;
      const warp=layeredNoise(x*2.4, y*2.4, 4.2)-.5;
      const radius=Math.hypot(x,y*(disk?2.25:1));
      const filament=layeredNoise(x*4.4+warp*2.25,y*4.1-warp*1.5,9.15);
      const fog=Math.max(0,1-radius);
      const density=clamp((filament-.29)*2.25,0,1)*fog**1.5;
      const idx=(j*w+i)*4;
      pixels[idx]=warm?mix(98,255,filament):mix(68,195,filament);
      pixels[idx+1]=warm?mix(39,148,filament):mix(63,147,filament);
      pixels[idx+2]=warm?mix(68,114,filament):mix(115,250,filament);
      pixels[idx+3]=density*240;
    }
  });
  dustTextures.set(key,texture);
  return texture;
}

function paintDustBackdrop(ctx,width,height,body) {
  const fog=dustTexture(body);
  if(!fog)return;
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=body==='life'?.41:.28;
  ctx.drawImage(fog.canvas,-width*.17,-height*.37,width*1.38,height*1.75);
  ctx.globalAlpha=.15;
  ctx.drawImage(fog.canvas,width*.14,height*.22,width*1.14,height*.94);
  ctx.restore();
}

function paintStellarCloud(ctx,x,y,radius,phase,kind,progress) {
  const fog=dustTexture(kind);
  if(!fog)return;
  const shell=kind==='blast'||kind==='nebula';
  const r=radius*(shell?mix(.76,1.4,progress):1.20);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(phase*.023);
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=.88;
  ctx.drawImage(fog.canvas,-r,-r*.86,r*2,r*1.72);
  ctx.rotate(.57);
  ctx.globalAlpha=.53;
  ctx.drawImage(fog.canvas,-r*.75,-r*.60,r*1.65,r*1.15);
  ctx.restore();
}
