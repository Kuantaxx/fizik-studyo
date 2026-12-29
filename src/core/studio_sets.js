import {bindLocation,drawLocation,starField} from './locations.js';
// Shared art direction. Back plates never participate in picking or physics.
const sets = {
  // Keep 2D back plates strictly for genuine outdoor, sky, marine, track, or space scenes.
  // Indoor lab, circuit, optics, and diagram sims use the clean studio canvas without photo clutter.
  '9.1.4': ['beam', '#675998', '#53c2df'],
  '9.2.5': ['beam', '#285372', '#e7954a'],
  '9.2.6': ['circuit', '#347e85', '#e58445'],
  '9.2.7': ['alpine', '#507f94', '#f2b95d'],
  '9.3.5-zengin': ['marine', '#135d76', '#99e6dd'],
  '9.3.7-zengin': ['alpine', '#3982a0', '#fce09a'],
  '10.1.1': ['circuit', '#538592', '#d5c6a3'],
  '10.1.2': ['circuit', '#577581', '#f3ae7a'],
  '10.1.3-fren': ['circuit', '#43566c', '#e7aa68'],
  '10.2.5': ['park', '#548280', '#f0d19c'],
  '11.1.2-zengin': ['orbit', '#1d355b', '#e6bf9c'],
  '11.1.3-zengin': ['park', '#577988', '#e3c481'],
  '11.1.10-yatay': ['circuit', '#49645c', '#e7d68b'],
  '11.1.10-kepler': ['orbit', '#252d55', '#d2b2f6'],
  '11.2.11-zengin': ['park', '#747f52', '#f5c476'],
  '11.2.13-iletim': ['alpine', '#516e89', '#f5b886'],
  '12.1.4-zengin': ['park', '#357796', '#f3be76'],
  '12.4.2-compton': ['beam', '#234171', '#89dec1'],
  '12.4.3': ['city', '#363453', '#fdac64'],
  '12.4.6': ['beam', '#512b6a', '#7fd1e1'],
  '12.4.8': ['beam', '#633b48', '#e58361'],
};

const cache=new Map();
const tau=2*Math.PI;
const W=1280,H=720;
function makeCanvas(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas;
}

export function studioSet(_code, _light) {
  return undefined;
}

export function drawStudioSet(lab, _code) {
  if (lab?.ctx) bindLocation(lab.ctx, null);
  if (lab) lab._afterBackdrop = null;
}
