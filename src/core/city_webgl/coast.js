// Eastern science quay. Repeated geometry shares one draw call per material.
export function createCoast(T, scene) {
  const root = new T.Group(),
    cube = new T.BoxGeometry(),
    dummy = new T.Object3D();
  root.name = 'Bilim Kordonu';
  scene.add(root);
  function batch(color, items, geometry = cube) {
    const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({ color }), items.length);
    items.forEach(([x, y, z, w, h, d, angle = 0], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.y = angle;
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  // Tile colour carries an aggregate grain and offset joints; no external textures.
  function surface(mesh,x,z,tiles){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');
    const pixels=ctx.createImageData(256,256);
    let seed=187;
    for(let j=0;j<256;j++)for(let i=0;i<256;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      let shade=255-(seed>>>24)*(tiles?.09:.21);
      if(tiles){
        const row=j>>5;
        const col=(i+32*(row%2))%64;
        shade-=8*((row+(i>>6))%3);
        if(col===0||j%32===0)shade-=55;
      }
      const k=4*(256*j+i);
      pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=shade;
      pixels.data[k+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    const tex=new T.CanvasTexture(canvas);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.repeat.set(x,z);tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    mesh.material.map=tex;
    mesh.material.roughness=.84;
  }
  const terrace=batch(0xece2cd, [
    [221, 0, -15, 66, 6.3, 330]
  ]);
  surface(terrace,11,55,true);
  batch(0xd0c2a8,[
    [169, 0, 28, 42, 6.3, 12]
  ]);
  const road = batch(0x455362, [[221, 3.16, -15, 11, 0.1, 329]]);
  batch(
    0xfff3d6,
    row(53, (i) => [221, 3.23, i * 6 - 172, 0.18, 0.03, 3])
  );
  surface(road,1,30,false);
  const edges=[-1,1];
  batch(0xf8f3d9,edges.map(a=>[221+5.1*a,3.231,-15,.11,.02,328]));
  batch(0x9eaaa8,edges.flatMap(a=>row(110,i=>[221+5.62*a,3.23,i*3-178.5,.29,.24,2.95])));
  // Low planted sea wall and a steel railing, open at the access bridge.
  batch(0x789382,edges.flatMap(a=>row(8,i=>[221+31*a,3.18,-154+40*i,3.2,.17,26])));
  const uprights=edges.flatMap(a=>row(83,i=>[221+32.8*a,3.73,i*4-179,.075,1.2,.075])).filter(([x,,z])=>x>220||z<22||z>34);
  batch(0x435762,[...uprights,...[188.2,253.8].flatMap(x=>[3.62,4.23].flatMap(y=>[[x,y,-79,.1,.1,202],[x,y,92,.1,.1,116]]))]);
  const benches = row(8, (i) => [194, 3.82, -136 + i * 40, 5, 0.24, 1.5]);
  batch(
    0x92593a,
    benches.flatMap(([x, y, z]) => [
      [x, y, z, 5, 0.24, 1.5],
      [x, 4.4, z - 0.7, 5, 1.1, 0.18]
    ])
  );
  batch(
    0x385268,
    benches.flatMap(([x, , z]) => [-1, 1].map((a) => [x + a * 1.65, 3.44, z, 0.32, 0.62, 1.4]))
  );
  batch(
    0xf6f7eb,
    row(8, (i) => [221, 3.24, 25 + i * 0.85, 10, 0.03, 0.42])
  );
  const solar = new T.Group();
  solar.position.set(239, 8, -15);
  scene.add(solar);
  const glass = batch(
    0x174977,
    row(6, (i) => [((i % 3) - 1) * 4.1, 0, Math.floor(i / 3) * 2.6 - 1.3, 4, 0.22, 2.5])
  );
  glass.material.roughness=.14;
  solar.add(glass);
  solar.add(batch(0x809ab3,[
    ...row(25,i=>[i*.51-6.12,.117,0,.02,.02,5.1]),
    ...row(11,i=>[0,.118,i*.51-2.55,12.2,.02,.02])
  ]));
  batch(
    0x405165,
    [-1, 1].map((a) => [239 + 4 * a, 5.55, -15, 0.25, 4.9, 0.25])
  );
  const poles = row(21, (i) => [213, 6.3, i * 16 - 174, 0.22, 6.4, 0.22]);
  batch(0x324454,[...poles,...poles.flatMap(([x,,z])=>[[x,3.53,z,.46,.78,.46],[x+.85,9.63,z,2,.16,.19],[x+1.52,9.54,z,1.3,.25,.64]])]).castShadow=true;
  const lights = batch(
    0xffdc95,
    poles.map(([x, , z]) => [x+1.55,9.38,z,1.21,.14,.55])
  );
  const trees = row(20, (i) => [251, 6.3, i * 16 - 168, 0.55, 6.3, 0.55]);
  batch(0x805536,trees,new T.CylinderGeometry(.52,.85,1,9)).castShadow=true;
  const leaves = batch(
    0x38876b,
    trees.flatMap(([x,,z],j)=> row(7,i=>[x+1.45*Math.sin(i*2.4),8.2+i*.63+Math.cos(j),z+1.45*Math.cos(i*2.4),1.8,2.1,1.9,i+j])),
    new T.IcosahedronGeometry(1, 0)
  );
  leaves.castShadow=true;
  trees.forEach((_,j)=>row(7,i=>leaves.setColorAt(j*7+i,new T.Color().setHSL(.22+.035*(j%4),.4,.35+i*.05))));
  leaves.material.color.setHex(0xffffff);
  const hills = row(46, (i) => [
    Math.sin(i * 2.4) * 645,
    -8,
    Math.cos(i * 2.4) * 645,
    140,
    107 + 50 * Math.sin(i * 14),
    125
  ]);
  batch(0x79968e, hills, new T.IcosahedronGeometry(1,1));
  const skyline = row(54, (i) => [
    i * 14 - 380,
    0,
    -375 + 12 * Math.sin(i * 5),
    12,
    29 + 32 * Math.sin(i * 8) ** 2,
    16
  ]);
  batch(0x9eb4bb, skyline);
  const windows = batch(
    0x64849c,
    skyline.flatMap(([x, , z, , h]) => row(Math.floor(h/7), (i) => [x, h * 0.5 - 2 - i * 3.5, z + 8.1, 10, 1.7, 0.2]))
  );
  return (camera, night, rain, power, angle) => {
    solar.rotation.x = (angle * Math.PI) / 180;
    windows.material.emissive.setHex(night ? 0xffb968 : 0).multiplyScalar(power);
    lights.material.emissive.setHex(night ? 0xffce75 : 0).multiplyScalar(power);
    road.material.roughness = rain ? 0.17 : 0.88;
    leaves.visible = lights.visible = camera.position.distanceToSquared(root.position) < 650 ** 2;
  };
}
