// Shared drawing primitives and globe illumination
function ellipse(context,x,y,rx,ry,fill,stroke,lineWidth=1,angle=0) {
  if (!(rx>0 && ry>0)) return;
  context.beginPath();
  context.ellipse(x,y,rx,ry,angle,0,tau);
  if (fill) {context.fillStyle=fill; context.fill();}
  if (stroke) {context.strokeStyle=stroke;context.lineWidth=lineWidth;context.stroke();}
}

function drawBackdrop(context,width,height,body) {
  const nebula=context.createRadialGradient(width*.48,height*.43,0,width*.48,height*.43,Math.max(width,height)*.64);
  nebula.addColorStop(0,body==='life'?'#1a101f':'#0c1424');
  nebula.addColorStop(1,'#05060c');
  context.fillStyle=nebula;
  context.fillRect(0,0,width,height);
  paintDustBackdrop(context,width,height,body);
  for (const [x,y,b,c] of starList) {
    const r=.22+b**5*.96;
    context.fillStyle=c>.54?'rgba(244,221,219,'+(.10+b*.54)+')':'rgba(165,204,245,'+(.12+b*.54)+')';
    context.fillRect(width*x,height*y,r*1.55,r*1.55);
  }
}

function litGlobe(context,planet,x,y,radius,days,lightAngle,aurora) {
  const lightX=Math.cos(lightAngle);
  const lightY=Math.sin(lightAngle);
  const rotation=(days/(planet.type==='ocean'?1:planet.type==='rings'?.45:1.8))%1;
  const spin=rotation*tau;
  const ring=planet.type==='rings';
  if (ring) {
    for (let i=0;i<8;i++) {
      const size=radius*(1.34+i*.085);
      ellipse(context,x,y,size,size*.29,null,i===4?'#503c2e':'rgba(209,182,134,.42)',Math.max(.7,radius*.041),-.29);
    }
  }
  context.save();
  context.beginPath();
  context.arc(x,y,radius,0,tau);
  context.clip();
  const color=context.createRadialGradient(x+lightX*radius*.55,y+lightY*radius*.55,0,x,y,radius*1.08);
  color.addColorStop(0,planet.light);
  color.addColorStop(.79,planet.tone);
  color.addColorStop(1,planet.type==='ocean'?'#4e91ba':'#594443');
  ellipse(context,x,y,radius,radius,color);
  if (radius>20 && !paintGlobeTerrain(context,planet,x,y,radius,rotation)) {
    for (const [a,b,c,d] of particles.slice(0,planet.type==='ocean'?115:86)) {
      const lon=a*tau+spin;
      if (Math.cos(lon)<=0) continue;
      const lat=(b-.5)*Math.PI;
      const px=x+Math.sin(lon)*Math.cos(lat)*radius;
      const py=y+Math.sin(lat)*radius;
      const size=radius*(.03+c*.095)*Math.sqrt(Math.cos(lon));
      const cloud=planet.type==='ocean' && (d>.79 || Math.abs(lat)>1.22);
      const oceanTint=cloud?'rgba(230,248,255,.46)':d>.5?'rgba(106,146,82,.56)':'rgba(30,107,71,.36)';
      ellipse(context,px,py,ring?size*6:size*(cloud?2.2:1.25),ring?size*.26:size*.59,
        planet.type==='ocean'?oceanTint:ring?'rgba(130,82,34,.29)':d>.5?'rgba(98,47,28,.21)':'rgba(218,183,153,.27)',null,1,(c-.5)*.44);
    }
  }
  const shade=context.createLinearGradient(x+lightX*radius,y+lightY*radius,x-lightX*radius,y-lightY*radius);
  shade.addColorStop(0,'rgba(3,4,12,0)');
  shade.addColorStop(.48,'rgba(3,4,12,.12)');
  shade.addColorStop(.66,'rgba(3,4,12,.74)');
  shade.addColorStop(1,'rgba(3,4,12,.98)');
  ellipse(context,x,y,radius,radius,shade);
  if (aurora>0 && planet.type==='ocean') {
    context.save();
    context.globalCompositeOperation='lighter';
    for (const pole of [-1,1]) {
      for (let i=0;i<5;i++) {
        const lineY=y+pole*radius*(.73+i*.03);
        ellipse(context,x+Math.sin(spin+i*.5)*radius*.07,lineY,radius*(.49-i*.02),Math.max(1,radius*.045),
          null,'rgba(77,255,174,'+(aurora*(.42-i*.046))+')',Math.max(1,radius*.021),pole*.12);
      }
    }
    context.restore();
  }
  context.restore();
  if (radius>19 && (planet.type==='ocean'||planet.type==='ice'||planet.type==='scorched')) {
    const rim=context.createRadialGradient(x,y,radius*.89,x,y,radius*1.08);
    const atmosphere=planet.type==='scorched'?'241,152,91':planet.type==='ice'?'174,218,244':'109,192,255';
    rim.addColorStop(0,'transparent');
    rim.addColorStop(.57,'rgba('+atmosphere+',.42)');
    rim.addColorStop(1,'transparent');
    ellipse(context,x,y,radius*1.075,radius*1.075,rim);
  }
  if (ring) {
    context.save();
    context.translate(x,y);
    context.rotate(-.29);
    context.beginPath();
    context.rect(-radius*2.3,0,radius*4.6,radius);
    context.clip();
    ellipse(context,0,0,radius*1.65,radius*.48,null,'rgba(218,190,146,.58)',Math.max(1,radius*.10));
    ellipse(context,0,0,radius*1.94,radius*.56,null,'rgba(175,141,106,.56)',Math.max(.7,radius*.07));
    context.restore();
  }
}

function drawStarOrb(context,x,y,radius,color,warmGlow=true,phase=0) {
  const glow=context.createRadialGradient(x,y,radius*.5,x,y,radius*2.05);
  glow.addColorStop(0,color);
  glow.addColorStop(.33,warmGlow?'#e8694058':'#83a8ff60');
  glow.addColorStop(1,'transparent');
  ellipse(context,x,y,radius*2.05,radius*2.05,glow);
  const disk=context.createRadialGradient(x-radius*.15,y-radius*.2,radius*.09,x,y,radius);
  disk.addColorStop(0,'#fff5e4');
  disk.addColorStop(.46,color);
  disk.addColorStop(1,warmGlow?'#ab3b29':'#4266b7');
  ellipse(context,x,y,radius,radius,disk);
  if(radius<14) return;
  context.save();
  context.clip();
  for (const [angle,b,c] of particles.slice(0,185)) {
    const r=Math.sqrt(b)*radius;
    const a=angle*tau+phase*(.12+b*.08);
    ellipse(context,x+Math.cos(a)*r,y+Math.sin(a)*r,radius*(.008+c*.028),radius*(.005+c*.019),
      c>.55?'rgba(255,247,219,.21)':'rgba(99,24,35,.17)');
  }
  context.restore();
}
