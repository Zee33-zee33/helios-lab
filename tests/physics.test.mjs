import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const paths=["shared/units.js","solar/surface.js","planet/orbits.js","planet/space-weather.js","stellar/evolution.js","stellar/climate.js"];
const sources = paths.map((name) => {
  const source = readFileSync(new URL('../src/'+name,import.meta.url), 'utf8');
  // The solar module initializes a canvas below its rotation coefficients.
  return name==='solar/surface.js' ? source.slice(0,source.indexOf('const regions')) : source;
});
const makeModels = (earth) => new Function('planets','$','matchMedia',
  'const tau=2*Math.PI;\n'+sources.join('\n')+
  '\nreturn { orbitSamples, orbitCsv, orbitalPeriod, solveKepler, orbitalState, createStorm, stormKinematics, stormTelemetry, mainSequence, stellarTrackCsv, planetClimate, solarDegreesPerDay };'
)([null,earth],()=>({getContext(){return {}}}),()=>({matches:false}));

const near = (actual, expected, tolerance=1e-8) =>
  assert.ok(Math.abs(actual-expected)<=tolerance, actual+' differs from '+expected);
const earth={a:1,e:.0167,phase:1.24};
const atmosphere={a:1,albedo:.3,pressure:1,warming:33};
const {
  orbitalPeriod, solveKepler, orbitalState, createStorm, stormKinematics,
  stormTelemetry, mainSequence, planetClimate, solarDegreesPerDay
}=makeModels(earth);

test('solar rotation periods and hemispheres', () => {
  near(360/solarDegreesPerDay(0),25);
  near(360/solarDegreesPerDay(Math.PI/2),36);
  near(solarDegreesPerDay(-.8),solarDegreesPerDay(.8));
});
test('one AU orbital period and circular speed', () => {
  near(orbitalPeriod(1),365.2569,.002);
  near(orbitalState({a:1,e:0,phase:0},50).speed,29.7847,.002);
  near(orbitalPeriod(2)/orbitalPeriod(1),Math.sqrt(8));
});
test('Kepler residual stays small throughout supported eccentricity range', () => {
  for (const e of [0,.17,.65,.8]) for (const M of [0,.04,.9,2.9,6.24]) {
    const E=solveKepler(M,e);
    near(E-e*Math.sin(E),M,1e-10);
  }
});
test('eccentric extrema preserve angular momentum', () => {
  const p=orbitalState({a:1,e:.8,phase:0},0);
  const a=orbitalState({a:1,e:.8,phase:Math.PI},0);
  near(p.distance,.2);
  near(a.distance,1.8);
  near(p.speed*p.distance,a.speed*a.distance);
  assert.ok(p.speed>a.speed);
});
test('a storm is aimed at moving Earth and crosses at the calculated time', () => {
  const slow=createStorm(43,250);
  const fast=createStorm(43,2500);
  assert.ok(fast.arrivalDays<slow.arrivalDays);
  near(stormKinematics(fast.initialSpeed,fast.arrivalDays).distance,fast.targetDistance);
  assert.equal(stormTelemetry(fast,42),null);
  assert.equal(stormTelemetry(fast,43+fast.arrivalDays-.03).arrived,false);
  assert.ok(stormTelemetry(fast,43+fast.arrivalDays+.03).aurora>.9);
  assert.equal(stormTelemetry(fast,43+fast.arrivalDays+4.01).aurora,0);
});
test('a Sun-like main sequence calibrates the stellar estimates', () => {
  const sun=mainSequence(1);
  near(sun.temperature,5772);
  near(sun.luminosity,1);
  near(sun.lifetime,1e10);
  assert.ok(mainSequence(35).lifetime<mainSequence(15).lifetime);
  near(mainSequence(10).luminosity,mainSequence(10+1e-7).luminosity,.001);
});
test('climate irradiation follows inverse square and temperature fourth root', () => {
  const atOne=planetClimate('solar',2,atmosphere);
  const atTwo=planetClimate('solar',2,{...atmosphere,a:2});
  near(atOne.equilibrium,254.6,1);
  near(atOne.surface,287.6,1);
  near(atTwo.flux/atOne.flux,.25);
  near(atTwo.equilibrium/atOne.equilibrium,Math.sqrt(.5));
  near(atOne.uv,1);
});
test('water phase check, engulfment, and missing photosphere states', () => {
  assert.equal(planetClimate('solar',2,atmosphere).kind,'ocean');
  assert.equal(planetClimate('solar',2,{...atmosphere,a:4}).kind,'ice');
  assert.equal(planetClimate('solar',2,{...atmosphere,a:.4}).kind,'dry');
  assert.match(planetClimate('solar',2,{...atmosphere,pressure:.001}).label,/triple point/);
  assert.equal(planetClimate('solar',4,{...atmosphere,a:.2}).kind,'engulfed');
  assert.equal(planetClimate('extreme',5,atmosphere).kind,'unknown');
});

test('orbit dataset spans one full period at equal time intervals',()=>{const {orbitSamples,orbitCsv}=makeModels(earth);const rows=orbitSamples(earth,5,180);assert.equal(rows.length,181);near(rows.at(-1).elapsed,orbitalPeriod(1));near(rows[0].distance,rows.at(-1).distance);near(rows[0].speed,rows.at(-1).speed);near(rows[1].elapsed,orbitalPeriod(1)/180);near(Math.hypot(rows[5].x,rows[5].y),rows[5].distance);assert.equal(orbitCsv(earth,0,12).trim().split(/\r?\n/).length,14);assert.throws(()=>orbitSamples(earth,0,0))});

test('stellar CSV preserves missing model values and uses existing solar estimates',()=>{
  const {stellarTrackCsv}=makeModels(earth);
  const stages=Array.from({length:6},(_,i)=>[i*20,'stage '+i]);
  const rows=stellarTrackCsv('solar',stages).trim().split('\r\n');
  assert.equal(rows.length,7);assert.match(rows[0],/display_progress_percent/);
  assert.equal(rows[1],'illustrative_waypoint,1,"stage 0",0,,,,10000000000');
  const main=rows[3].split(',');assert.deepEqual(main.slice(4,7),['5772','1','1']);
  assert.throws(()=>stellarTrackCsv('unknown',stages));assert.throws(()=>stellarTrackCsv('solar',[]));
});
