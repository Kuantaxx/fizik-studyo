// One apparatus component and two default readings per screen. The readings
// are regression fixtures, separate from the analytical checks below.
const references = {
  '9.1.1-yontem/explore': ['bob', ["1.99", "1.987"]],
  '9.1.1-yontem/lab': ['bob', ["1.99", "1.987"]],
  '9.2.1': ['gaugeNeedle', ["5.00", "kg·m/s²"]],
  '9.2.2/explore': ['panGroup', ["7.0", "10.00"]],
  '9.2.2/lab': ['panGroup', ["7.0", "10.00"]],
  '9.2.3/explore': ['cart', ["9.0", "5.0"]],
  '9.2.3/lab': ['cart', ["9.0", "5.0"]],
  '9.2.4/explore': ['arrowR', ["7.81", "64.8"]],
  '9.2.4/lab': ['arrowR', ["7.81", "64.8"]],
  '9.2.4-zengin/explore': ['vR', ["9.62", "41.5"]],
  '9.2.4-zengin/lab': ['vR', ["9.62", "41.5"]],
  '9.2.4-destek/explore': ['vecR', ["5.00", "4"]],
  '9.2.4-destek/lab': ['vecR', ["5.00", "4"]],
  '9.2.5': ['parts', ["Güçlü nükleer", "1.00"]],
  '9.2.6': ['cart', ["0.00", "0.00"]],
  '9.2.6-zengin': ['car', ["63.6", "21.2"]],
  '9.2.7': ['groups', ["Teleferik", "Yönü değişmeden hat boyunca yer değiştirir"]],
  '9.3.1': ['block', ["400.0", "80.0"]],
  '9.3.2': ['probe', ["12.00", "113.33"]],
  '9.3.2-uboru': ['menL', ["25.0", "2.00"]],
  '9.3.3/explore': ['pistR', ["20.00", "8000"]],
  '9.3.3/lab': ['pistR', ["20.00", "8000"]],
  '9.3.4': ['pivot', ["101.33", "74.5"]],
  '9.3.4-manometre': ['liqL', ["14.0", "120"]],
  '9.3.5': ['block', ["0.00", "32.00"]],
  '9.3.5-tasirma': ['obj', ["0.00", "0.00"]],
  '9.3.5-zengin': ['carrier', ["10.25", "10.18"]],
  '9.3.5-destek': ['coins', ["0.68", "0.68"]],
  '9.3.6': ['block', ["4.00", "8.00"]],
  '9.3.7': ['pipe', ["4.96", "153.83"]],
  '9.3.7-kanat': ['wingGrp', ["6.44", "536"]],
  '9.3.7-zengin/explore': ['glider', ["192.4", "16.0"]],
  '9.3.7-zengin/lab': ['glider', ["192.4", "16.0"]],
  '9.3.7-destek': ['left', ["61.3", "1.93"]],
  '9.4.1': ['bA', ["39.1", "27.6"]],
  '9.4.1-genlesme': ['root', ["120.0", "2.300"]],
  '9.4.2': ['items', ["25.7", "46.7"]],
  '9.4.2-zengin': ['tC', ["64.4", "310.15"]],
  '9.4.3': ['b', ["24.9", "Sıvı"]],
  '9.4.4/explore': ['hotBlk', ["41.7", "0.0"]],
  '9.4.4/lab': ['hotBlk', ["41.7", "0.0"]],
  '9.4.4-buzsu': ['iceCubes', ["6.0", "0.30"]],
  '9.4.5': ['hotBlk', ["İletim", "Gerekir"]],
  '9.4.5-zengin': ['fan', ["7.50", "0.53"]],
  '9.4.6/explore': ['sample', ["864.0", "60"]],
  '9.4.6/lab': ['sample', ["864.0", "60"]],
  '9.4.6-zengin': ['ins', ["9.5", "0.43"]],
  '10.1.1': ['carA', ["0.00", "0.0"]],
  '10.1.1-destek': ['bike', ["40", "30"]],
  '10.1.2': ['carA', ["0.00", "0.00"]],
  '10.1.3': ['carA', ["0.00", "6"]],
  '10.1.3-fren': ['car', ["12.0", "26.7"]],
  '10.1.3-zengin/explore': ['carA', ["41.3", "70.0"]],
  '10.1.3-zengin/lab': ['carA', ["41.3", "70.0"]],
  '10.2.1': ['crate', ["0.00", "52.0 / 22.5"]],
  '10.2.2': ['load', ["2.00", "5.00"]],
  '10.2.3': ['hub', ["500", "390.0"]],
  '10.2.4': ['ball', ["3.20", "0.00"]],
  '10.2.5': ['hub', ["1010", "42"]],
  '10.2.5-zengin/explore': ['pods', ["137", "83"]],
  '10.2.5-zengin/lab': ['pods', ["137", "83"]],
  '10.3.1': ['valveWheel', ["6.00", "1.50"]],
  '10.3.2': ['carriers', ["2.00", "20.0"]],
  '10.3.3': ['carriers', ["12.0", "10.0"]],
  '10.3.3-direnc': ['slider', ["Tungsten", "2.24"]],
  '10.3.3-zengin': ['bands', ["123.6", "+23.6"]],
  '10.3.4/explore': ['rMats', ["8.00", "3.00"]],
  '10.3.4/lab': ['rMats', ["8.00", "3.00"]],
  '10.3.4-lamba': ['bulbs', ["18.0", "0.67"]],
  '10.3.4-olcum': ['bulb', ["0.98", "11.71"]],
  '10.3.4-zengin/explore': ['galv', ["+0.0", "+0.00"]],
  '10.3.4-zengin/lab': ['galv', ["+0.0", "+0.00"]],
  '10.3.4-destek': ['load1', ["10.00", "1.20"]],
  '10.3.5': ['cell1', ["3.00", "0.50"]],
  '10.3.5-zengin': ['wiper', ["6.00", "3.00"]],
  '10.3.6/explore': ['lever', ["220", "12.27"]],
  '10.3.6/lab': ['lever', ["220", "12.27"]],
  '10.3.7': ['lever', ["0.0", "0.0"]],
  '10.4.1/explore': ['bob', ["0.00",0]],
  '10.4.1/lab': ['bob', ["0.00",0]],
  '10.4.1-zengin': ['bob', ["1.99", "0.99"]],
  '10.4.2': ['beads', ["6.0", "1.50"]],
  '10.4.2-destek': ['beads', ["4.0", "2.0"]],
  '10.4.3': ['channels', ["5.00", "5.00"]],
  '10.4.4': ['leftBeads', ["12.00", "Sabit Uç"]],
  '10.4.4-ortam': ['laneA', ["0.000", "—"]],
  '10.4.4-girisim/explore': ['beads', ["0.00", "2.60"]],
  '10.4.4-girisim/lab': ['beads', ["0.00", "2.60"]],
  '10.4.5': ['geo', ["1.90", "0.95"]],
  '10.4.6': ['buildings', ["1.80", "0.06"]],
  '10.4.6-ses': ['pingPong', ["Keman", "440"]],
  '10.4.6-doppler': ['root', ["680.0", "325.2"]],
  '10.4.6-zengin': ['segs', ["236.0", "A#3"]],
  '10.4.7': ['station', ["91.2", "14.04"]],
  '11.1.1': ['ball', ["0.00", "45.00"]],
  '11.1.1-vakum': ['ball', ["1.10", "1.10"]],
  '11.1.2': ['ball', ["0.00", "0.00"]],
  '11.1.2-dusey': ['ball', ["10.00", "20.00"]],
  '11.1.2-zengin': ['rig', ["1.73", "10.4"]],
  '11.1.3': ['ballA', ["0.00", "2.65"]],
  '11.1.3-egik': ['ball', ["30.45", "5.33"]],
  '11.1.3-zengin': ['proj', ["71.6", "45.3"]],
  '11.1.3-destek': ['vecF', ["20.0", "15.0"]],
  '11.1.4/basic': ['pulleyStation', ["2.31", "19.23"]],
  '11.1.4/advanced': ['pulleyStation', ["2.31", "19.23"]],
  '11.1.4-destek': ['crate', ["5.00", "20.0"]],
  '11.1.5': ['box', ["20.00", "34.64"]],
  '11.1.5-asansor': ['cabin', ["600.0", "756.0"]],
  '11.1.6/explore': ['block', ["20.0", "30.0"]],
  '11.1.6/lab': ['block', ["20.0", "30.0"]],
  '11.1.7': ['block', ["12.00", "0.24"]],
  '11.1.8': ['canopy', ["0.00", "39.12"]],
  '11.1.9': ['puck', ["4.80", "9.60"]],
  '11.1.9-konik': ['bob', ["59.7", "1.90"]],
  '11.1.9-silindir': ['block', ["1646", "741"]],
  '11.1.9-zengin/explore': ['bodyGrp', ["97.4", "+5.6"]],
  '11.1.9-zengin/lab': ['bodyGrp', ["97.4", "+5.6"]],
  '11.1.10': ['bankGroup', ["13.66", "8.80–18.01"]],
  '11.1.10-yatay': ['car', ["18.71", "6.14"]],
  '11.1.10-kepler': ['root', ["1.66", "40.9"]],
  '11.1.10-zengin': ['deckPivot', ["101.7", "52.5"]],
  '11.2.1': ['q1', ["37.50", "2.40"]],
  '11.2.1-elektroskop': ['root', ["38.4", "4.7"]],
  '11.2.2': ['probe', ["9.84", "9.84"]],
  '11.2.2-zengin/explore': ['root', ["265.6", "3.19"]],
  '11.2.2-zengin/lab': ['root', ["265.6", "3.19"]],
  '11.2.3': ['cage', ["30", "0.0"]],
  '11.2.4': ['sensors', ["Çekme (N–S)", "0.09"]],
  '11.2.4-zengin': ['dipoles', ["+0.974", "449"]],
  '11.2.5': ['needle', ["1.33", "40"]],
  '11.2.6': ['winding', ["8.04", "1600"]],
  '11.2.7': ['magGrp', ["0.00", "6.00"]],
  '11.2.8': ['wire', ["2.40", "-2.40"]],
  '11.2.8-paralel': ['w1', ["0.480", "0.96"]],
  '11.2.8-lorentz': ['root', ["0.65", "1.30"]],
  '11.2.9': ['rotorGroup', ["3.721", "3.840"]],
  '11.2.10': ['coilGroup', ["86.6", "0.0866"]],
  '11.2.11': ['m1', ["-0.08", "-0.02"]],
  '11.2.11-ray/explore': ['rod', ["3.60", "1.80"]],
  '11.2.11-ray/lab': ['rod', ["3.60", "1.80"]],
  '11.2.11-zengin': ['target', ["36.8", "87.3"]],
  '11.2.12': ['rotorGroup', ["0.00", "11.78"]],
  '11.2.13': ['pRings', ["240.0", "8.00"]],
  '11.2.13-iletim': ['pulses', ["150", "333"]],
  '11.3.1': ['emitter', ["62.50", "2011"]],
  '11.3.2/reflection': ['mirror', ["35", "35"]],
  '11.3.2/image': ['mirror', ["2.80", "2.80"]],
  '11.3.2/combined': ['mirror', ["35° / 35°", "2.80"]],
  '11.3.2/periscope': ['periscope', ["45", "45"]],
  '11.3.3': ['mirror', ["1.80", "3.60"]],
  '11.3.4/rays': ['mirror', ["Çukur (Yakınsak)", "0 / 3"]],
  '11.3.4/image': ['mirror', ["2.00 / 4.00", "3.43"]],
  '11.3.4/combined': ['mirror', ["2.00 / 4.00", "3.43"]],
  '11.3.4-destek': ['objArr', ["22.5", "45.0"]],
  '11.3.5': ['incRay', ["35", "22.5"]],
  '11.3.5-zengin': ['slab', ["2.01", "27.7"]],
  '11.3.6': ['realCoin', ["1.95", "2.60"]],
  '11.3.7': ['source', ["60.7", "76.1"]],
  '11.3.8/prisms': ['prisms', [2,0]],
  '11.3.8/dispersion': ['prisms', ["59.77", "66.61"]],
  '11.3.9/rays': ['emitter', ["İnce Kenarlı", "0 / 3"]],
  '11.3.9/image': ['emitter', ["3.67", "1.08"]],
  '11.3.9/combined': ['emitter', ["3.67", "1.08"]],
  '11.3.10': ['obj', ["-2.83", "2.57"]],
  '11.3.10-goz': ['eyeGrp', ["-0.73", "Retina Önü"]],
  '11.3.10-zengin': ['tube', ["12.0×", "60"]],
  '12.1.1/explore': ['beamGroup', ["30.0", "-60.0"]],
  '12.1.1/lab': ['beamGroup', ["30.0", "-60.0"]],
  '12.1.1-makineler': ['root', ["44.4", "2.70"]],
  '12.1.1-destek': ['pivot', ["60.0", "50.0"]],
  '12.1.2/explore': ['comMarker', ["3.25", "110.0"]],
  '12.1.2/lab': ['comMarker', ["3.25", "110.0"]],
  '12.1.3/basic': ['p1', ["8.0", "0.0"]],
  '12.1.3/advanced': ['p1', ["8.0", "0.0"]],
  '12.1.3-zengin': ['block', ["33.1", "2.57"]],
  '12.1.4': ['p1', ["10.00", "0.00"]],
  '12.1.4-zengin': ['rocket', ["33.6", "35.1"]],
  '12.1.5': ['meshes', ["3.02", "2.82"]],
  '12.1.6': ['mass1', ["1.50", "7.55"]],
  '12.2.1': ['springItems', ["Yay A", "10.00"]],
  '12.2.1-destek': ['spring', ["1.50", "15"]],
  '12.2.2': ['blk', ["-24.0", "24.0"]],
  '12.2.2-bhh': ['root', ["0.99", "6.32"]],
  '12.2.2-zengin': ['massBlk', ["120.0", "25.0"]],
  '12.2.3': ['blk', ["48.0", "9.60"]],
  '12.2.4': ['blk', ["12.0", "10.67"]],
  '12.2.5': ['ball', ["48.0", "0.0"]],
  '12.2.6': ['ramp', ["79.4", "63.0"]],
  '12.2.6-zengin': ['ev', ["%70", "%14"]],
  '12.3.1': ['jawTop', ["1.40", "2.80"]],
  '12.3.2/explore': ['buoy', ["1.16", "1.16"]],
  '12.3.2/lab': ['buoy', ["1.16", "1.16"]],
  '12.3.3': ['screen', ["3.53", "0.127"]],
  '12.3.3-destek': ['slit1', ["2.99", "560"]],
  '12.3.4': ['surf', ["12.11", "6.06"]],
  '12.3.5': ['eGeo', ["Görünür Işık", "550 nm"]],
  '12.3.5-zengin': ['p2', ["12.50", "50.0"]],
  '12.3.6': ['prism', ["550", "545"]],
  '12.3.7': ['ringRig', ["Elektromanyetik (X Işını)", "3.0×10^18"]],
  '12.3.7-zengin': ['target', ["0.31", "103.9"]],
  '12.4.1': ['core', ["3200", "906"]],
  '12.4.2': ['electrons', ["3.44", "1.16"]],
  '12.4.2-compton': ['root', ["2.43", "52.43"]],
  '12.4.2-destek': ['packets', ["1.25", "3.75"]],
  '12.4.3': ['door', ["Işın algılandı · Kapama komutu", "14.40"]],
  '12.4.4': ['dome', ["4.79", "620"]],
  '12.4.4-zengin/explore': ['rbBody', ["7.50", "75.0"]],
  '12.4.4-zengin/lab': ['rbBody', ["7.50", "75.0"]],
  '12.4.4-destek': ['flapPivot', ["23.0", "YANIYOR"]],
  '12.4.5': ['magGroup', ["92.0", "0.000"]],
  '12.4.6': ['quarks', ["Baryon (Hadron)", "938.272"]],
  '12.4.7': ['nucleons', [2,2]],
  '12.4.8': ['rod', ["1.001", "≈200"]],
  '12.4.8-radyoaktivite': ['nuclei', ["100", "β⁻"]]
};

function near(actual, expected, tolerance = 1e-6) {
  if (!(Math.abs(actual - expected) <= tolerance)) throw Error(actual + ' ≠ ' + expected);
}

function mounted(item, root, depth = 0) {
  if (!item || typeof item !== 'object' || depth > 3) return false;
  if (item.isObject3D) {
    for (let p = item; p; p = p.parent) if (p === root) return true;
    return false;
  }
  if (item.isBufferGeometry || item.isMaterial) {
    let found = false;
    root.traverse(o => { if (o.geometry === item || o.material === item) found = true; });
    return found;
  }
  return Object.values(item).some(x => mounted(x, root, depth+1));
}

export function checkFrame(vp, row) {
  const {camera, THREE} = vp;
  const p = new THREE.Vector3(), scale = new THREE.Vector3();
  const projection = camera.projectionMatrix.elements;
  const faces = [];
  vp.simRoot.traverseVisible(obj => {
    if (!obj.userData.instrumentDisplay) return;
    obj.getWorldScale(scale);
    obj.getWorldPosition(p).applyMatrix4(camera.matrixWorldInverse);
    const depth = -p.z;
    p.applyMatrix4(camera.projectionMatrix);
    const x = Math.abs(p.x) + scale.x * projection[0] / (2 * depth);
    const y = Math.abs(p.y) + scale.y * projection[5] / (2 * depth);
    if (!(Math.max(x,y) <= 1 && Math.abs(p.z) <= 1)) throw Error('Clipped display ' + [x,y,p.z]);
    const face = {x:p.x, y:p.y, w:x-Math.abs(p.x), h:y-Math.abs(p.y)};
    for (const other of faces) {
      const dx = face.w+other.w-Math.abs(face.x-other.x);
      const dy = face.h+other.h-Math.abs(face.y-other.y);
      if (dx > .001 && dy > .001) (row.overlaps ??= []).push([dx,dy]);
    }
    faces.push(face);
    row.meters = (row.meters || 0) + 1;
  });
}

export function checkCatalogueModel(row, vp, g, s, m) {
  const code = row.code.slice(4);
  const key = code + (row.activeScreen ? '/' + row.activeScreen : '');
  const ref = references[key];
  if (!ref) throw Error('Missing apparatus reference: ' + key);
  const [anchor, readings] = ref;
  if (!row.modelChecks) {
    if (!mounted(g[anchor],vp.simRoot)) throw Error('Detached ' + anchor);
    readings.forEach((v,i) => {
      if (v !== m.metrics[i].value) throw Error('Initial reading ' + i + ': ' + m.metrics[i].value + ' ≠ ' + v);
    });
    row.anchor = anchor;
  }
  if (m.metrics.some(x => /undefined|NaN|Infinity/.test(String(x.value)))) throw Error('Invalid reading');
  const metric = (i,value,tol=.051) => near(parseFloat(String(m.metrics[i].value).replace(',','.')),value,tol);
  const rad = Math.PI/180;
  const clamp = (x,r) => Math.max(-r,Math.min(r,x));
  switch (code) {
    case '9.1.1-yontem':
      near(Math.atan2(g.bob.position.x-g.pivotX,g.pivotY-g.bob.position.y),
        s.angle*rad*Math.cos(Math.sqrt(10/s.length)*s.t));
      metric(1,2*Math.PI*Math.sqrt(s.length/10),.00051);
      break;
    case '9.2.2':
      metric(0,s.m1+s.m2);
      metric(1,Math.hypot(s.F1+s.F2*Math.cos(rad*s.theta),s.F2*Math.sin(rad*s.theta)),.0051);
      break;
    case '9.2.4':
      metric(2,s.magA*Math.cos(s.angA*rad)+s.magB*Math.cos(s.angB*rad),.0051);
      metric(3,s.magA*Math.sin(s.angA*rad)+s.magB*Math.sin(s.angB*rad),.0051);
      break;
    case '9.2.4-destek': {
      const magnitude = Math.hypot(s.ax+s.bx,s.ay+s.by);
      metric(0,magnitude,.0051);
      if (s.stepNo===3 && magnitude) {
        const {shaft,head}=g.vecR.userData;
        near(shaft.scale.y+head.scale.y,magnitude*g.cell);
      }
      break;
    }
    case '9.2.7': {
      const t=s.sceneT ?? s.t;
      switch (s.selected) {
        case 'cable': near(g.cabin.position.x,-2*Math.cos(.78*t)); break;
        case 'ferris': near(g.ferris.rotation.z,.72*t); break;
        case 'windmill': near(g.millRotor.rotation.z,-1.25*t); break;
        case 'gondola': near(g.gPiv.rotation.z,.64*Math.sin(1.9*t)); break;
        case 'bungee': near(g.bouncePod.position.y,1.25+.52*Math.cos(2.75*t)); break;
        case 'wheel': near(g.wheel.rotation.z,-(1.1*t%(5.2/.56))); break;
      }
      break;
    }
    case '9.3.1':
      near(g.ramp.rotation.z,s.inclineDeg*rad);
      metric(0,s.mass*10*Math.cos(s.inclineDeg*rad)/s.area);
      break;
    case '9.3.2': metric(0,s.density*s.gravity*s.depth/1000,.0051); break;
    case '9.3.2-uboru':
      metric(0,s.h1*s.rho1/s.rho2);
      near((g.menR.position.y-.87)/(g.menL.position.y-.87),s.rho1/s.rho2);
      break;
    case '9.3.7-kanat': {
      const roof = s.scene === 'roof';
      const top = s.vAir*(1+(roof ? .014 : .022)*s.camber);
      const bottom = roof ? 0 : s.vAir*(1-.008*s.camber);
      const pressure = s.rhoAir*(top**2-bottom**2)/2;
      metric(0, pressure*(roof ? 10 : 12)/1000, .0051);
      if (roof) near(g.roofCap.position.y,1.52+Math.min(.35,Math.max(0,(pressure-450)/1400)));
      for (const p of g.particles) {
        if (p.mesh.visible !== (p.isTop || !roof)) throw Error('Incorrect airflow visibility');
      }
      break;
    }
    case '9.3.3': metric(1,s.f1*s.a2/s.a1,.51); break;
    case '9.3.5-tasirma': {
      const litres = g.catchBeaker.fluid.visible ? 3*g.catchBeaker.fluid.scale.y/.78 : 0;
      metric(1,litres*s.rhoFluid*10/1000,.0051);
      if (s.finished) metric(0,s.rhoObj*s.volL*10/1000-litres*s.rhoFluid*10/1000,.0051);
      break;
    }
    case '9.3.6': metric(2,s.rhoL*10*s.area*s.blockH/1000,.0051); break;
    case '9.4.1':
      metric(0,20+1000*s.qKJ/(s.mA*4184));
      metric(1,20+1000*s.qKJ/(s.mB*s.cB));
      break;
    case '9.4.2-zengin': metric(1,s.tempC+273.15); metric(2,32+1.8*s.tempC); break;
    case '9.4.4-buzsu': {
      const initial = s.mWater * (334 + 4.184*s.tWater) + s.mIce * 2.1*s.tIce;
      const mass = s.mWater + s.mIce;
      const final = initial < 0 ? initial / (2.1*mass) : Math.max(0,initial/mass-334)/4.184;
      metric(0,final,.05001);
      near((g.mercury.scale.y-.18)*120/1.67-40,m.plot.point.y);
      if (s.finished) near(m.metrics[3].joules/1000,
        initial >= mass*334 ? s.mWater*4.184*(s.tWater-final) :
        initial <= 0 ? s.mIce*2.1*(final-s.tIce) :
        Math.max(s.mWater*4.184*s.tWater,-s.mIce*2.1*s.tIce));
      break;
    }
    case '9.4.4': metric(0,(s.m1*s.c1*s.t1+s.m2*4184*s.t2)/(s.m1*s.c1+s.m2*4184)); break;
    case '9.4.6': metric(0,100*s.kMat*s.area*(s.tHot-s.tCold)/s.thickCm); break;
    case '10.1.1': {
      const end=s.xB0+s.vB*s.tMax;
      const lo=Math.min(0,end), hi=Math.max(120,s.vA*s.tMax,s.xB0,end);
      const metres=car=>lo+(car.position.x+3.2)*(hi-lo)/6.4;
      near(metres(g.carA),s.simT*s.vA);
      near(metres(g.carB),s.simT*s.vB+s.xB0);
      break;
    }
    case '10.1.1-destek': {
      const x=s.x0+s.speed*(s.animT ?? s.timeS);
      near((g.bike.position.x+2.75)*140/5.5,x);
      near(m.plot.point.y,x);
      metric(0,x,.0051);
      break;
    }
    case '10.1.3-zengin': {
      const t=s.t>0 ? s.simT : s.timeS;
      const limit=Math.max(120,s.xA0+10*s.vA,10*s.vB0+50*s.aB);
      near((g.carA.group.position.x+2.75)*limit/5.4,s.xA0+t*s.vA);
      near((g.carB.group.position.x+2.75)*limit/5.4,s.vB0*t+s.aB*t*t/2);
      near(m.plot.point.x,t);
      break;
    }
    case '10.2.2':
      near((g.load.position.y-.25*g.load.scale.y)*40/2.1,Math.min(s.h,s.P*s.simT/(10*s.m)));
      near(g.cable.position.y-g.cable.scale.y/2,g.load.position.y+.3*g.load.scale.y);
      break;
    case '10.2.3':
    case '10.2.5': {
      const source=s.source ?? s.plant;
      for (const [id,obj] of Object.entries({hydro:g.hydro,thermal:g.thermal,wind:g.hub,solar:g.solar})) {
        if (obj.visible !== (source===id)) throw Error('Wrong generator: '+source+' / '+id);
      }
      if (s.plant) {
        const original=['wind','solar','hydro','thermal'].includes(s.plant);
        const extra=g.plants.active;
        if (original ? extra : (!extra?.visible || extra.name!==s.plant || !extra.children.length))
          throw Error('Incorrect 3D plant '+s.plant);
        const kw=m.plot.point.y;
        metric(0,kw,.5001);
        metric(3,kw*24/1000,.0501);
        if (s.plant==='tidal') near(kw,s.units*.5*1025*45*(s.resource*.28)**3*.40/1000);
        if (s.plant==='hydrogen') {
          near(kw,s.units*s.resource*18*33.3*.60);
          if (m.metrics[4].value!=='Enerji taşıyıcısı') throw Error('Hydrogen classification');
        }
      }
      if (s.source) {
        const output=s.P_in*{hydro:.78,wind:.42,solar:.22}[source]*{led:.80,incandescent:.10,heater:.95}[s.loadType];
        near(m.plot.point.y,output);
        metric(5,output*s.runHours/1000,.0051);
        if (g.heater.visible !== (s.loadType==='heater')) throw Error('Wrong electrical load');
      }
      break;
    }
    case '10.3.2': metric(0,s.V/s.R,.0051); break;
    case '10.3.3': metric(3,s.V/s.R,.0051); break;
    case '10.3.5-zengin': metric(1,s.emf/(s.rInt+s.rLoad),.0051); break;
    case '10.4.2': metric(3,s.v/s.f,.0051); break;
    case '10.4.2-destek':
      near((g.pin2.position.x-g.pin1.position.x)*12/g.span,s.lambdaCm);
      g.beads.forEach((bead,i)=>{
        const cm=12*i/(g.beads.length-1);
        near((bead.position.y-g.cy)/.27,s.ampCm*Math.cos(2*Math.PI*(cm/s.lambdaCm-s.t*s.freqHz)));
      });
      break;
    case '10.4.4': metric(0,Math.sqrt(s.F/s.mu1),.0051); break;
    case '10.4.4-girisim': {
      const c=Math.min(s.t*2.6,7.1)-2.35;
      const a=s.dir1==='up'?s.amp1:-s.amp1, b=s.dir2==='up'?s.amp2:-s.amp2;
      const pulse=x=>Math.exp(-((x/Math.max(.35,s.width))**2));
      for (const bead of g.beads) {
        const x=bead.x*5.62/3;
        near((bead.mesh.position.y-1.05)/.245,a*pulse(x-c)+b*pulse(x+c));
      }
      metric(0,(a+b)*pulse(c),.0051);
      break;
    }
    case '10.4.5': {
      const k=2*Math.PI*s.f/Math.sqrt(10*s.h1);
      near(g.surface.lateral,k*1.6*Math.sin(s.theta1*rad));
      near(g.surface.incidentX,k*1.6*Math.cos(s.theta1*rad));
      if (!g.surface.reflected) near(Math.hypot(g.surface.lateral,g.surface.transmittedX),1.6*2*Math.PI*s.f/Math.sqrt(10*s.h2));
      break;
    }
    case '10.4.7': metric(1,Math.hypot(s.dist,s.depth)/s.vP,.0051); break;

    case '11.1.1':
    case '11.1.1-vakum':
    case '11.1.2':
    case '11.1.2-dusey': {
      const gravity=s.g ?? ({moon:1.62,mars:3.72,jupiter:24.79}[s.planet] ?? 10);
      const t=s.tLocal ?? s.simT;
      const h=Math.max(0,(s.H ?? s.h0)+(s.v0 ?? 0)*t-gravity*t*t/2);
      const y0=(s.planet?.length ? .206 : .19)+.17*g.ball.scale.y;
      const scale=s.h0!=null ? 2.65/Math.max(1,s.h0+Math.max(0,s.v0)**2/(2*gravity)) :
        2.56/(s.planet ? 10 : s.mass ? 80 : 60);
      near((g.ball.position.y-y0)/scale,h);
      break;
    }
    case '11.1.3': metric(2,s.v0x*Math.sqrt(2*s.H/s.g)); break;
    case '11.1.4-destek': {
      const arrowLength = obj=>obj.userData.shaft.scale.y+obj.userData.head.scale.y;
      near(arrowLength(g.fNormA),arrowLength(g.fGravA));
      near(arrowLength(g.fNormA),s.mass*10*.014);
      if (s.fPull>3) near(arrowLength(g.fPullA),s.fPull*.014);
      break;
    }
    case '11.1.5': metric(0,s.m*10*Math.sin(s.alpha*rad),.0051); break;
    case '11.1.5-asansor': metric(0,s.m*10); break;
    case '11.1.6': metric(1,s.muS*s.m*10); break;
    case '11.1.10-yatay': {
      const scale=(1.82+.43*(s.r-20)/80)/s.r;
      near(g.car.group.position.x,s.carX*scale);
      near(g.car.group.position.z,-s.carY*scale);
      metric(1,s.m*s.v**2/s.r/1000,.0051);
      break;
    }
    case '11.2.1': near(g.q2.position.x-g.q1.position.x,s.d*.9); break;
    case '11.2.5': metric(0,.2*Math.abs(s.I)/s.r,.0051); break;
    case '11.2.6': metric(0,4*Math.PI*1e-4*s.N*Math.abs(s.I)/s.L,.0051); break;
    case '11.2.7': {
      if (s.device === 'crane') {
        near(g.magGrp.position.y,.80+1.05*s.liftPos);
        metric(1,10*s.loadKg/1000,.0051);
        near(g.ironLoad.scale.x,1+(s.loadKg-600)/4140);
      } else if (g.bulbMat.emissiveIntensity > 1) {
        near(g.armPivot.rotation.z,g.closedAngle);
      }
      break;
    }
    case '11.2.8-lorentz': {
      // R = mv / (|q| B), with the simulation's rounded mass-to-charge ratios.
      const ratio = {proton:1, alpha:2, deuteron:2, electron:1/1836.152673}[s.particle];
      const radiusM = 1.044e-8 * ratio * s.speedV * 1e5 / s.fieldB;
      const unit = radiusM < .0005 ? 'µm' : 'cm';
      if(m.metrics[0].unit !== unit || m.metrics[1].unit !== unit) throw Error('Lorentz unit mismatch');
      const radius = radiusM * (unit === 'µm' ? 1e6 : 100);
      metric(0,radius,.0051);
      metric(1,2*radius,.0051);
      break;
    }
    case '11.2.8': metric(0,Math.abs(s.B*s.I*s.L*Math.sin(rad*s.theta)),.0051); break;
    case '11.2.10': metric(1,s.B*s.A*Math.cos(s.thetaDeg*rad),.000051); break;
    case '11.2.13': metric(0,s.Vp*s.Ns/s.Np); break;
    case '11.3.1': metric(0,s.I*Math.cos(s.alpha*rad)/s.d**2,.0051); break;
    case '11.3.4':
    case '11.3.9':
      if (s.activeScreen !== 'rays') {
        near(g.objBox.position.x,-s.dObj);
        const f=(s.mirrorType==='convex'||s.lensType==='concave')?-s.f:s.f;
        if (Math.abs(s.dObj-f)>.01) metric(s.lensType?0:1,f*s.dObj/(s.dObj-f),.0051);
      }
      break;
    case '11.3.5': {
      const sin=s.n1*Math.sin(s.thetaI*rad)/s.n2;
      if (sin<=1) metric(1,Math.asin(sin)/rad);
      break;
    }
    case '12.1.2': metric(0,(s.x1*s.m1+s.x2*s.m2+3*s.mBeam)/(s.m1+s.m2+s.mBeam),.0051); break;
    case '12.1.3':
      for (const i of [1,2]) {
        const mesh = g['p'+i];
        near(mesh.position.x, s['x'+i]*.43);
        near(mesh.scale.x*.885, (.85+s['m'+i]*.1)*.43);
        near(mesh.position.y-.16*mesh.scale.y, .136);
      }
      near(s.m1*s.v1+s.m2*s.v2,s.m1*s.v1i+s.m2*s.v2i);
      break;
    case '12.1.3-zengin': {
      const v=s.mGram*s.v0/(s.mGram+1000*s.mBlock);
      metric(1,v,.0051);
      metric(0,100*Math.min(2*s.length,v*v/(2*10)));
      if (g.bullet.visible !== (s.phase<.72)) throw Error('Impact out of phase');
      if (s.phase<.72) near(g.pivot.rotation.z,0);
      near(1-Math.cos(g.peakArm.rotation.z),Math.min(2,v*v/((2*10)*s.length)));
      break;
    }
    case '12.1.4':
      for (const i of [1,2,3]) {
        const k='p'+i;
        if (!s[k]) continue;
        near(g[k].position.x,s[k].x*.66);
        near(g[k].position.z,-s[k].y*.66);
        near(g[k].scale.x*.37,s['r'+i]*.66);
        near(g[k].position.y-.0905*g[k].scale.y,.075);
      }
      break;
    case '12.3.7': {
      const modes={...g.instruments.modes,ultrasound:g.ultrasound,radar:g.radar,thermal:g.thermal};
      const active=Object.keys(modes).filter(id=>modes[id].visible);
      const ring=['xray','mri','pet'].includes(s.device);
      if (g.ringRig.visible!==ring || (ring ? active.length!==0 : active.join()!==s.device))
        throw Error('Incorrect imaging apparatus: '+s.device);
      const d=(s.targetDepthCm-5)/145;
      if (s.device==='sonar') near(g.instruments.echoTarget.position.y,1.42-1.12*d);
      if (s.device==='metal') near(g.instruments.coin.position.y,1.06-.79*d);
      if (s.device==='securityXray') near(g.instruments.bag.position.x,(s.beltPos-.5)*3.5);
      if (s.device==='radio') near(g.instruments.dish.rotation.z,.68-.06*Math.sin(s.animT*.55));
      if (s.device==='radar') near(g.radarTarget.position.x-g.target.position.x,.08);
      break;
    }
    case '12.4.6':
      if (g.display.sprite.userData.reading!==s.particle+'/'+m.metrics[3].value)
        throw Error('Particle readout does not match the speed ratio');
      break;
    case '12.1.5':
      metric(3,.4*s.mass*s.radius**2,.00051);
      [2/5,1/2,2/3,1].forEach((c,i)=>{
        const x=Math.min(s.L,0.5*10*Math.sin(s.theta*rad)*s.tRace**2/(1+c));
        near(g.meshes[i].rotation.z,-x/s.radius);
        near(g.meshes[i].position.x,-2.4+4.8*x/s.L);
        near(g.meshes[i].position.y-.24*g.meshes[i].scale.y,.07);
      });
      break;
    case '12.2.2': metric(0,-s.k*s.x); metric(3,.5*s.k*s.x**2,.0051); break;
    case '12.2.3':
      near(Number(m.metrics[1].value)+Number(m.metrics[3].value),.5*s.k*s.x0**2,.0101);
      metric(2,s.x0*Math.sqrt(s.k/s.m),.0051);
      break;
    case '12.2.4': metric(1,s.v0**2/(2*10*s.muK),.0051); break;
    case '12.3.1': metric(0,s.v/s.freq,.0051); break;
    case '12.3.2': {
      const r1=Math.hypot(s.px-s.d/2,s.py+1.1), r2=Math.hypot(s.px+s.d/2,s.py+1.1);
      const h=r=>Math.sin(2*Math.PI*(r*s.freq/s.v-s.phase));
      near(g.buoy.position.y,.52+.09*(h(r1)+h(r2)));
      metric(0,Math.abs(r1-r2),.0051);
      break;
    }
    case '12.3.3': metric(0,1000*s.L*Math.tan(Math.asin(s.lambda*1e-6/s.d)),.0051); break;
    case '12.3.4': metric(0,2000*s.L*Math.tan(Math.asin(s.lambda*1e-6/s.w)),.0051); break;
    case '12.4.1': if (s.lesson==='core') metric(1,2897772/s.T,.51); break;
    default: row.modelChecks=(row.modelChecks||0)+1; return;
  }
  row.modelChecks=(row.modelChecks||0)+1;
  row.analytical=(row.analytical||0)+1;
}
