import { stations } from './stations.js';

// Local coordinates in each pavilion are schematic. Measurements use SI models.
export function createExhibits(T, scene) {
  const box = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 18, 12);
  const drum = new T.CylinderGeometry(1, 1, 1, 20),
    ring = new T.TorusGeometry(1, 0.055, 8, 40);
  const materials = new Map(),
    roots = [];
  const steel=0x485f71, concrete=0xd5d7ce, glass=0x24526d, copper=0xd68b56;
  const wheel=new T.CylinderGeometry(1,1,1,16);
  const paint=new T.MeshStandardMaterial({roughness:.57});
  // Batch by primitive shape in the parent's coordinates so moving assemblies keep their pivots.
  function batch(parent,i) {
    const buckets=new Map();
    for(const child of parent.children){
      if(!child.isMesh||child.material.map||child.userData.independent) continue;
      const list=buckets.get(child.geometry)||[];
      list.push(child);buckets.set(child.geometry,list);
    }
    for(const [geometry,list] of buckets){
      if(list.length<2)continue;
      const mesh=new T.InstancedMesh(geometry,paint,list.length);
      list.forEach((child,index)=>{
        child.updateMatrix();
        mesh.setMatrixAt(index,child.matrix);
        mesh.setColorAt(index,child.material.color);
        parent.remove(child);
      });
      mesh.userData.station=i;
      mesh.castShadow=mesh.receiveShadow=true;
      parent.add(mesh);
    }
  }
  const white = 0xfff5e0,
    blue = 0x155271,
    mint = 0x18ab99,
    gold = 0xffac38,
    red = 0xe35140;
  function add(parent, shape, color, x, y, z, w, h, d) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.48 }));
    const o = new T.Mesh(shape, materials.get(color));
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  const block = (p, ...args) => add(p, box, ...args);
  const sphere = (p, c, x, y, z, r) => add(p, ball, c, x, y, z, r, r, r);
  for (const [i, s] of stations.entries()) {
    const g = new T.Group();
    g.name = s.name;
    g.position.set(s.x, 3.22, s.z);
    scene.add(g);
    roots.push(g);
    const pad = block(g, white, 0, 0.18, 0, 21, 0.36, 24);
    pad.receiveShadow = true;
    pad.userData.station = i;

    block(g, i % 2 ? blue : mint, 0, 0.36, 11.85, 20.9, 0.12, .28);
    block(g, steel, 0, 1, -9, 19, 2, 1.6);
  }
  const room = new T.Group();
  scene.add(room);
  room.position.set(221, 3.15, -191);
  block(room, white, 0, -0.15, 0, 27, 0.4, 22);
  block(room, blue, 0, 5, -8, 25, 10, 1);
  block(room, mint, 0, 10, 0, 26, 0.4, 18);
  for (const a of [-1, 1]) block(room, blue, a * 12, 5, 0, 0.6, 10, 17);
  block(room, white, 0, 0, 13, 7, 0.4, 6);
  const trophies = stations.map((s, i) => {
    const x = (i % 8) * 2.8 - 9.8,
      y = 2.2 + 4 * Math.floor(i / 8);
    block(room, mint, x, y - 1, -6, 2.6, 0.4, 3);
    const medal=add(room,drum,gold,x,y,-6,.84,.15,.84);
    medal.rotation.x=Math.PI/2;
    medal.userData.independent=true;
    add(room,ring,copper,x,y,-6.15,.92,.92,.92);
    return medal;
  });
  for(const a of [-1,1])for(let j=0;j<8;j++)block(room,copper,11.5*a,5,j*2-7,.16,9.9,.23);
  for(let j=0;j<18;j++)block(room,steel,j*1.35-11.5,9.65,0,.14,.4,18);
  batch(room,-1);
  trophies.forEach((t) => (t.visible = false));
  let rider = null;
  const rail = block(roots[0], red, 0, 0, 6, 1, 0.3, 2.8);
  const coach = block(roots[0], gold, 0, 0, 6, 2, 1.1, 2);
  for(const a of [-1,1]){
    block(rail,steel,0,.8,a*.42,1,.7,.08);
    block(coach,red,0,.64,a*.45,1,.4,.1);
    block(coach,steel,-.42,.78,a*.25,.12,.75,.4);
    for(const b of [-1,1])add(coach,wheel,steel,b*.33,-.48,a*.45,.13,.09,.21).rotation.x=Math.PI/2;
  }
  for(let j=0;j<20;j++)block(rail,concrete,j*.05-.475,.7,0,.008,.14,1);
  batch(rail,0);batch(coach,0);
  rail.userData.station = coach.userData.station = 0;
  roots.forEach((root, i) => root.children.forEach((o) => (o.userData.station = i)));
  function ramp(height, progress) {
    const length = Math.hypot(18, height);
    const angle = -Math.atan2(height, 18);
    rail.position.set(0, 1 + height / 2, 6);
    rail.rotation.z = coach.rotation.z = angle;
    rail.scale.x = length;
    coach.position.set(-9 + 18 * progress, 1.8 + height * (1 - progress), 6);
  }
  ramp(8, 0);
  function build(i) {
    const s = stations[i],
      root = roots[i],
      g = new T.Group();
    root.add(g);
    const label = document.createElement('canvas');
    label.width = 768;
    label.height = 104;
    const ctx = label.getContext('2d');
    ctx.fillStyle = '#103650';
    ctx.fillRect(0,0,768,104);
    ctx.fillStyle=i%2?'#ffa943':'#1fa992';
    ctx.fillRect(0,0,100,104);ctx.fillRect(0,98,768,6);
    ctx.fillStyle = '#fff6d9';
    ctx.font = 'bold 36px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(String(i+1).padStart(2,'0'),50,64,90);
    ctx.font='bold 44px system-ui';
    ctx.fillText(s.name,432,64,630);
    const texture = new T.CanvasTexture(label);
    texture.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(
      new T.PlaneGeometry(11,1.49),
      new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide })
    );
    sign.position.set(0,1.22,10.97);
    block(g,steel,0,1.18,10.83,11.25,1.62,.25);
    // Glazed service gallery behind each model with shade fins and a cantilevered canopy.
    block(g,glass,0,3.25,-9,18.8,5.5,1.55);
    block(g,white,0,6,-9,20,.4,3.6);
    block(g,i%2?gold:mint,0,5.77,-7.35,20,.18,.26);
    for(let n=-9;n<=9;n++)block(g,n%3?steel:white,n,3.28,-8.14,n%3?.065:.19,5.2,n%3?.18:.54);
    for(let n=0;n<4;n++)block(g,steel,0,1.6+n*1.1,-8.15,19,.085,.19);
    for(let n=-9;n<=9;n+=3)block(g,concrete,n,6.26,-9,2.6,.18,2.3);
    for(let j=-10;j<=10;j++)block(g,concrete,j,.365,0,.025,.015,23);
    for(let j=-11;j<12;j++)block(g,concrete,0,.365,j,20,.015,.025);
    for(const side of [-1,1]){
      block(g,concrete,side*9.85,.9,2,.86,1,15);
      block(g,0x548458,side*9.85,1.48,2,.77,.32,15);
      for(let j=0;j<10;j++)block(g,copper,side*9.85,1.75,-4.8+j*1.5,.23,.45,.23);
    }
    g.add(sign);
    const moving = new T.Group();
    g.add(moving);
    let tick = () => {};
    switch (s.id) {
      case 'park':
        for (const a of [-1, 1]) block(g, blue, a * 2.5, 4, -1, 0.65, 9, 0.65).rotation.z = a * 0.5;
        for(const a of [-1,1])block(g,steel,a*2.5,4,1,.4,9,.4).rotation.z=a*.5;
        moving.position.y = 8;
        add(moving,ring,white,0,0,.6,6.8,6.8,6.8);
        add(moving,wheel,steel,0,0,0,.8,3,.8).rotation.x=Math.PI/2;
        add(moving, ring, red, 0, 0, 0, 7, 7, 7);
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4;
          block(moving, blue, 0, 0, 0, 0.18, 14, 0.2).rotation.z = a;
          const px=7*Math.cos(a),py=7*Math.sin(a);
          sphere(moving,j%2?gold:mint,px,py,0,.96);
          add(moving,wheel,glass,px,py,0,.67,1.58,.67).rotation.x=Math.PI/2;
          for(let k=0;k<4;k++)sphere(moving,white,6.84*Math.cos(a+k*.19),6.84*Math.sin(a+k*.19),.8,.14);
        }
        tick = (t, x, y) => (moving.rotation.z = (t * y) / 25);
        break;
      case 'race':
        block(g, blue, 0, 0.5, 0, 20, 0.2, 7);
        for (let j = -9; j < 10; j += 3) block(g, white, j, 0.62, 2, 1, 0.04, 0.23);
        block(moving,red,0,1.25,0,4.1,.76,1.89);
        block(moving,glass,-.2,1.88,0,1.92,.57,1.71);
        block(moving,red,-.35,2.2,0,1.6,.12,1.82);
        for(const side of [-1,1]){
          block(moving,white,2.06,1.39,.65*side,.05,.21,.4);
          block(moving,glass,.92,1.85,0,.57,.13,1.68).rotation.z=-.83;
          block(moving,red,-.27,1.88,.86*side,.13,.68,.06);
          for(const x of [-1.31,1.31]){
            add(moving,wheel,0x151c23,x,1.02,side*.94,.45,.33,.45).rotation.x=Math.PI/2;
            add(moving,wheel,concrete,x,1.02,side*1.11,.26,.03,.26).rotation.x=Math.PI/2;
          }
          for(let j=0;j<14;j++)block(g,j%2?red:white,j*1.4-9,.65,side*3.2,1.4,.15,.49);
        }
        tick = (t, x, y) => {
          const u = Math.min(1, (t * x) / (2 * y));
          moving.position.x = -8 + 16 * u * (2 - u);
        };
        break;
      case 'air':
        block(g, blue, 0, 0.5, 0, 19, 0.2, 5);
        add(moving,ball,white,0,0,0,7,1,1.1);
        add(moving,ball,glass,5,.39,0,1.14,.4,.67);
        for(const side of [-1,1]){
          block(moving,mint,-1,0,side*3.68,2.35,.34,7.5).rotation.y=-.32*side;
          block(moving,white,-5,.26,side*1.8,1.27,.25,3).rotation.y=-.36*side;
          add(moving,drum,steel,0,-.64,side*3.1,.53,1.92,.53).rotation.z=Math.PI/2;
          for(let j=0;j<11;j++)sphere(moving,glass,-3+j*.67,.23,side*1,.13);
        }
        for(let j=-4;j<=4;j++)block(g,white,2*j,.623,0,1,.032,.25);
        block(moving, red, -5, 1, 0, 2, 3, 0.5);
        tick = (t, x, y) => (moving.position.y = 1.6 + Math.min(t, 1) * Math.min(10, y / 900));
        break;
      case 'port':
        block(g, mint, 0, 1, 0, 19, 1.8, 16);
        block(moving, blue, 0, 0, 0, 13, 2.3, 5);
        block(moving, white, -4, 2, 0, 3, 3, 4);
        add(moving,ball,blue,6,0,0,2.7,1.12,2.49);
        block(moving,white,-4,3.6,0,4,.26,4.7);
        block(moving,glass,-4,2.9,0,3.22,.67,4.14);
        block(moving,steel,-4,4.46,0,.12,2,.12);
        for(const side of [-1,1]){
          block(moving,red,0,-.59,side*2.5,13,.37,.08);
          for(let j=0;j<3;j++){
            block(moving,[gold,red,mint][j],-.86+j*2.4,2.27,side*1.12,2.32,2.24,2.19);
            for(let k=0;k<5;k++)block(moving,copper,-1.72+j*2.4+k*.43,2.27,side*2.24,.07,2,.08);
          }
        }
        tick = (t, x, y) => (moving.position.y = 2.9 - y * 0.85);
        break;
      case 'bridge': {
        block(g, blue, 0, 3, 0, 20, 0.8, 5);
        const cables = [];
        for (const a of [-1, 1]) {
          block(g, red, a * 8, 6, 0, 1, 12, 1);
          const cable=block(g,gold,0,0,0,1,.25,.25);
          cable.userData.independent=true;
          cables.push(cable);
          block(g,white,0,3.93,2.4*a,20,.14,.18);
          for(let j=-9;j<=9;j++)block(g,steel,j,3.6,2.4*a,.09,.8,.09);
          for(let j=0;j<5;j++)block(g,concrete,a*8,3.5+j*1.9,0,1.36,.25,2.8);
        }
        tick = (t, x) =>
          cables.forEach((o, j) => {
            const angle = (x * Math.PI) / 180,
              side = j ? 1 : -1;
            const l = 8 / Math.max(Math.sin(angle), Math.cos(angle));
            o.position.set((side * l * Math.cos(angle)) / 2, 3 + (l * Math.sin(angle)) / 2, 0);
            o.scale.x = l;
            o.rotation.z = angle * side;
          });
        break;
      }
      case 'sport':
        block(g, red, 0, 0.5, 0, 20, 0.2, 13);
        add(g, ring, white, 0, 0.64, 0, 3, 3, 3).rotation.x = Math.PI / 2;
        sphere(moving,0xe67825,0,0,0,.58);
        for(const side of [-1,1]){
          block(g,white,0,.62,side*6,19,.04,.12);
          block(g,white,side*9,.62,0,.12,.04,12);
          block(g,steel,side*9,2.9,0,.18,5,.18);
          block(g,white,side*8.9,5,0,.14,1.85,3.5);
          add(g,ring,red,side*8,4.4,0,.81,.81,.81).rotation.x=Math.PI/2;
        }
        block(g,white,0,.62,0,.13,.04,12);
        tick = (t, x, y) => {
          const u = Math.min(1, (t * x) / (Math.SQRT2 * y));
          moving.position.set(-8 + 16 * u, 1.4 + 16 * u * (1 - u), 0);
        };
        break;
      case 'scope':
        add(g, drum, white, 0, 2, 0, 6, 4, 6);
        sphere(g, blue, 0, 4, 0, 5.9);
        add(moving, drum, mint, 0, 0, 0, 1, 1, 1).rotation.z = -0.85;
        moving.position.set(4, 8, 0);
        tick = (t, x) => moving.scale.setScalar(0.7 + x / 1800);
        moving.children[0].scale.y = 10;
        for(const y of [-4,3,4.8])add(moving,drum,steel,Math.sin(.85)*y,Math.cos(.85)*y,0,1.26,.6,1.26).rotation.z=-.85;
        for(let n=0;n<24;n++)block(g,glass,5.99*Math.cos(n*Math.PI/12),2.1,5.99*Math.sin(n*Math.PI/12),.15,1.9,1.27).rotation.y=-n*Math.PI/12;
        add(g,ring,copper,0,4,0,6,6,6).rotation.x=Math.PI/2;
        break;
      case 'grid':
        for (let j = -1; j <= 1; j++) add(g, drum, blue, 5 * j, 3, 0, 1.8, 5, 1.8);
        for(let j=-1;j<=1;j++){
          for(let k=0;k<9;k++)add(g,drum,copper,5*j,1+k*.48,0,1.92,.12,1.92);
          for(const side of [-1,1])add(g,drum,white,5*j+side*.86,6.1,0,.31,1.45,.31);
        }
        block(moving,gold,0,0,0,14,.3,.6);
        tick = (t, x, y) => (moving.position.y = 6 + y / 500);
        break;
      case 'dam':
        block(g, white, 0, 6, 1, 18, 12, 2);
        for(let j=-4;j<=4;j++){
          block(g,steel,j*2,12.74,1,.09,1.56,.1);
          block(g,concrete,j*2,6,2.12,.5,12,.45);
          block(g,blue,j*2,10.5,2.34,1.24,2,.16);
        }
        block(g,steel,0,13.4,1,18,.13,.13);
        block(moving, 0x2b9fd1, 0, 0.5, 4, 17, 1, 5);
        tick = (t, x) => {
          moving.scale.y = x / 3;
          moving.position.y = 0.5 + x / 6;
        };
        break;
      case 'hospital':
        block(g, white, 0, 5, 0, 13, 10, 5);
        for (const a of [0, 1]) block(g, red, 0, 6, 2.6, a ? 2 : 7, a ? 7 : 2, 0.5);
        for(const side of [-1,1]){
          block(g,concrete,side*7.7,4.1,0,3.5,7.6,7);
          for(let j=0;j<3;j++)for(let k=0;k<3;k++)block(g,glass,side*(4.9+k*1.65),2+j*2.35,3.52,1.34,1.6,.22);
        }
        block(g,mint,0,10.15,0,13.5,.35,5.7);
        block(moving,mint,0,1,5,9,.5,2);
        tick = (t, x, y) => (moving.position.y = 1 + y / 20);
        break;
      case 'sound':
      case 'wave_resonance':
        block(g, blue, 0, 1, 0, 19, 1.8, 13);
        for(const side of [-1,1]){
          block(g,steel,9*side,3.2,0,.52,6,12);
          if(i===10){
            block(g,steel,7.54*side,4.8,-3.6,3.1,6.6,2);
            for(const h of [3.5,6.4]){
              add(g,drum,0x141822,7.54*side,h,-2.5,1.33,.42,1.33).rotation.x=Math.PI/2;
              sphere(g,blue,7.54*side,h,-2.36,.68);
            }
          }
        }
        for(let j=0;j<18;j++)block(moving,i===10?(j%2?mint:gold):0x268cb2,j-8.5,3,0,i===10?.72:1,i===10?1:1.6,i===10?4:10);
        tick = (t, x, y) =>
          moving.children.forEach(
            (o, j) => (o.position.y = 4 + 1.7 * Math.sin(j * (i === 10 ? x / 450 : x) - 3 * t))
          );
        break;
      case 'quantum':
        add(g,drum,steel,0,.86,0,6,.86,6);
        add(g,ring,mint,0,1.32,0,5.5,5.5,5.5).rotation.x=Math.PI/2;
        for(let j=0;j<10;j++)sphere(g,j%2?red:mint,Math.cos(j*2)*1.2,7+Math.sin(j*2)*1.24,Math.sin(j),1);
        moving.position.y = 7;
        for (let j = 0; j < 3; j++) add(moving, ring, blue, 0, 0, 0, 7, 7, 7).rotation.y = (j * Math.PI) / 3;
        sphere(moving, gold, 7, 0, 0, 0.75);
        tick = (t, x, y) => (moving.rotation.z = t * y);
        break;
      case 'quake':
        for (let j = 0; j < 4; j++) {
          block(moving, white, 0, 1 + j * 3, 0, 10, 0.65, 8);
          for(let k=-3;k<=3;k++){
            block(moving,glass,k*1.33,2.45+j*3,3.6,1.21,2.38,.2);
            block(moving,copper,k*1.33+.63,2.45+j*3,3.66,.09,2.52,.36);
          }
          for (const a of [-1, 1]) block(moving, mint, a * 4, 2 + j * 3, 0, 0.6, 3, 6);
        }
        tick = (t, x, y) =>
          (moving.rotation.z = 0.09 * Math.sin((2 * Math.PI * t) / y) * Math.exp(-t * 0.34));
        break;
      case 'rocket':
        add(moving, drum, white, 0, 5, 0, 1.7, 9, 1.7);
        add(g,drum,steel,0,.55,0,5,.4,5);
        for(const side of [-1,1]){
          block(g,steel,-4+side,7,-2,.23,14,.23);
          add(moving,drum,red,side*1.98,3,0,.57,5,.57);
          add(moving,drum,steel,side*1.98,.61,0,.7,.5,.7);
        }
        for(let j=0;j<7;j++){
          block(g,copper,-4,1+j*2,-2,2,.16,.2);
          block(g,steel,-4,2+j*2,-2,2.81,.12,.17).rotation.z=j%2?.78:-.78;
        }
        for(let y of [2,7,9])add(moving,drum,steel,0,y,0,1.74,.32,1.74);
        add(moving, new T.ConeGeometry(1.7, 4, 16), red, 0, 11.5, 0, 1, 1, 1);
        tick = (t, x, y) => (moving.position.y = Math.min(12, (y * t * t) / 2));
        break;
      case 'wind_power':
        block(g, white, 0, 5, -1, 0.8, 10, 0.8);
        moving.position.y = 10;
        sphere(moving,white,0,0,.3,.84);
        block(g,steel,0,10,-1.2,1.33,1.22,2);
        add(g,drum,concrete,0,.89,-1,2,.98,2);
        for (let j = 0; j < 3; j++) {
          const a = (j * Math.PI * 2) / 3;
          add(moving,ball,white,-3*Math.sin(a),3*Math.cos(a),0,.47,3.44,.22).rotation.z=a;
          block(moving,red,-6*Math.sin(a),6*Math.cos(a),0,.39,.58,.23).rotation.z=a;
        }
        tick = (t, x) => (moving.rotation.z = t * x * 0.28);
        break;
    }
    batch(g,i);
    if(!['sound','wave_resonance'].includes(s.id))batch(moving,i);
    g.traverse((o) => {
      if (o.isMesh) {
        o.userData.station = i;
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return { g, tick };
  }
  let run = null;
  const details = [];
  return {
    start(s, x, y, time) {
      run = { s, x, y, time };
      rider = null;
    },
    room(done) {
      trophies.forEach((o, i) => (o.visible = done[i]));
    },
    ride(height, time) {
      rider = { height, time };
    },
    cancel() {
      rider = null;
    },
    pick(ray) {
      return ray
        .intersectObjects(roots, true)
        .find((h) => h.object.parent.visible && roots[h.object.userData.station]?.visible)?.object.userData
        .station;
    },
    update(camera, time, settings, reduced) {
      room.visible = camera.position.distanceToSquared(room.position) < 180 ** 2;
      const height = rider?.height ?? (run?.s.id === 'park' ? run.x : 8);
      const duration = Math.hypot(18, height) * Math.sqrt(2 / (settings.gravity * height));
      const age = rider ? time - rider.time : run?.s.id === 'park' ? time - run.time : 0;
      const progress = Math.min(1, age / duration) ** 2;
      ramp(height, progress);
      if (rider) {
        camera.position.copy(roots[0].position).add(coach.position);
        camera.position.y += 1.6;
        camera.lookAt(camera.position.x + 18, camera.position.y - height, camera.position.z);
        if (age >= duration + 0.3) rider = null;
      }
      roots.forEach((r, i) => {
        const distance = camera.position.distanceToSquared(r.position);
        r.visible = distance < 400 ** 2;
        const near = distance < 105 ** 2;
        if (near && !details[i]) details[i] = build(i);
        if (!details[i]) return;
        details[i].g.visible = near;
        if (!near) return;
        const s = stations[i],
          active = run?.s === s;
        const x = active ? run.x : s.initial;
        details[i].tick(
          active ? time - run.time : reduced ? 0 : time,
          x,
          active ? run.y : s.solve(x, settings)
        );
      });
    }
  };
}
