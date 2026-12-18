// Constants and formatted readouts
const KM_PER_AU=149597870.7;
const SECONDS_PER_DAY=86400;
const SUN_MU=132712440041.279;
const SUN_RADIUS_KM=695700;
const SOLAR_TEMP=5772;
const SOLAR_CONSTANT=1361;
const SOLAR_WIND=400;
const DRAG_DAYS=1.25;
const numberFormats=new Map();

function formatNumber(value,digits=0) {
  if (!numberFormats.has(digits)) numberFormats.set(digits,new Intl.NumberFormat('en-US',{maximumFractionDigits:digits}));
  return numberFormats.get(digits).format(value);
}
