import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/Grid.js';
import { AIR, WATER, ICE, SAND, SILVER } from '../src/elements/Registry.js';
import { Aerodynamics } from '../src/physics/Aerodynamics.js';
import { Acoustics } from '../src/physics/Acoustics.js';
import { Optics } from '../src/physics/Optics.js';
import { catalog } from '../src/elements/Catalog.js';
import { periodicData } from '../src/elements/categories/elements_periodic.js';
import { gases } from '../src/elements/categories/gases.js';
import { liquids } from '../src/elements/categories/liquids.js';

test('поля скорости и давления — float и очищаются', () => {
  const g=new Grid(2,2);
  assert.ok(g.pressure instanceof Float32Array && g.velocityX instanceof Float32Array && g.velocityY instanceof Float32Array);
  g.pressure[0]=1234.5; g.velocityX[0]=2; g.velocityY[0]=-3; g.clear();
  assert.equal(g.pressure[0],0); assert.equal(g.velocityX[0],0); assert.equal(g.velocityY[0],0);
});
test('горячий газ создаёт восходящий поток', () => {
  const g=new Grid(3,3), a=new Aerodynamics(g,new Acoustics(g));
  g.temperature[4]=100; a.step(1/60); assert.ok(g.velocityY[4]<0);
});
test('газ в закрытом сосуде повышает давление при нагреве', () => {
  const g=new Grid(3,3), a=new Aerodynamics(g,new Acoustics(g));
  for(let y=0;y<3;y++) for(let x=0;x<3;x++) if(x!==1||y!==1) g.set(x,y,ICE);
  g.temperature[4]=122; a.step(1/60);
  assert.ok(Math.abs(g.pressure[4]-101325*100/295.15)<1);
});
test('перегрев замкнутого газа разрушает стенку', () => {
  const g=new Grid(3,3), shock=new Acoustics(g), a=new Aerodynamics(g,shock);
  for(let y=0;y<3;y++) for(let x=0;x<3;x++) if(x!==1||y!==1) g.set(x,y,ICE);
  g.temperature[4]=4000; a.step(1/60); assert.ok(g.elements.some((id,i)=>i!==4 && id===AIR)); assert.ok(shock.active);
});
test('ударная волна распространяется и может разрушать лёд', () => {
  const g=new Grid(7,3), shock=new Acoustics(g); g.set(4,1,ICE);
  shock.impulse(1,1,1e8); for(let i=0;i<4;i++) shock.step();
  assert.ok(shock.current.some((p,i)=>i!==8 && Math.abs(p)>0)); assert.equal(g.elements[11],AIR);
});
test('луч проходит через воду и поглощается песком', () => {
  const g=new Grid(4,1); g.set(1,0,WATER); g.set(2,0,SAND);
  const optics=new Optics(g); assert.ok(optics.emit(0,0,1,0,0.1)); const t=g.temperature[2];
  optics.step(); assert.equal(optics.photons.length,0); assert.ok(g.temperature[2]>t);
});
test('луч отражается от серебра', () => {
  const g=new Grid(8,1); g.set(4,0,SILVER); const optics=new Optics(g); optics.emit(2,0);
  optics.step(); assert.ok(optics.photons.length===0 || optics.photons[0].dx<0);
});
test('справочник охватывает элементы и не подменяет неизвестные данные', () => {
  assert.equal(periodicData.length,118); assert.ok(gases.length>=35 && liquids.length>=40); assert.ok(catalog.length>=220);
  assert.equal(new Set(catalog.map(e=>e.id)).size,catalog.length);
  assert.equal(catalog.find(e=>e.name==='Метан').density,null);
  for(const e of catalog) for(const key of ['id','name','formula','category','state','density','meltingPoint','boilingPoint','thermalConductivity','specificHeat','resistivity','tensileStrength','refractiveIndex','flammability','color','description']) assert.ok(key in e,`${e.id}: ${key}`);
});
