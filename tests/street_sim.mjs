import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createTraffic,signalAt} from '../src/core/city_webgl/street_sim.js';
import {createStreet} from '../src/core/city_webgl/street.js';
assert.equal(signalAt(14).light,'amber');
assert.equal(signalAt(20).walk,true);
assert.equal(signalAt(33).light,'green');
const world=createTraffic(),states=new Set();
for(let i=0;i<60*100;i++){
  world.step(1/60);
  for(const c of world.cars){
    assert.ok(Number.isFinite(c.x+c.z)&&c.speed>=0&&c.speed<=10);
    states.add(c.state);
    for(const p of world.people)assert.ok(Math.hypot(c.x-p.x,c.z-p.z)>2.6);
    for(const d of world.cars)if(c!==d)assert.ok(Math.hypot(c.x-d.x,c.z-d.z)>4.4);
  }
  for(const p of world.people){
    states.add(p.state);
    assert.ok(Number.isFinite(p.x+p.z+p.phase));
  }
}
for(const s of ['wait','walk','cross','light','queue','turn'])assert.ok(states.has(s),s);
assert.ok(world.people.every(p=>p.travel>40));
const w=createTraffic(),c=w.cars[0],z=c.z+18;
for(let i=0;i<300;i++)w.step(1/60,{pos:{x:c.x,z},radius:.5});
assert.equal(c.state,'yield');
assert.ok(c.z<=z-3&&c.speed<.01);
for(let i=0;i<100;i++)w.step(1/60);
assert.ok(c.speed>2);
const a=createTraffic(),b=createTraffic();
for(let i=0;i<120;i++)a.step(1/30);
for(let i=0;i<480;i++)b.step(1/120);
assert.deepEqual(a.cars,b.cars);
const ctx={window:{},console};
vm.runInNewContext(readFileSync(new URL('../vendor/three-lab-bundle.js',import.meta.url),'utf8'),ctx);
const T=ctx.window.THREE;
const scene=new T.Scene(),street=createStreet(T,scene);
const peers=Array.from({length:40},(_,n)=>({number:n+1,pos:[215,20]}));
for(let vehicle=0;vehicle<4;vehicle++){
  const pos={x:220,z:20,y:4};
  const rig={getPlayer:()=>({pos,visible:true,active:true,vehicle,phase:0,color:0x332211,yaw:0,jump:0,distance:3,speed:1,steer:.13}), setDynamicObstacles:list=>assert.equal(list.length,54)};
  street.update(rig,1,1/60,1,false,peers,{position:pos});
  for(const mesh of scene.children){
    assert.ok(mesh.count<=mesh.instanceMatrix.count);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  }
}
console.log('Street motion, yielding, queue, pedestrian clearance, replay and 40-peer render batches passed.');
