// Canvas handles and vector math
const $ = (id) => document.getElementById(id);
const stage = $('stage');
const surface = $('surface');
const stars = $('stars').getContext('2d');
const effects = $('effects').getContext('2d');
const tau = Math.PI * 2;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const mix = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const spherical = (lon, lat) => [Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)];
