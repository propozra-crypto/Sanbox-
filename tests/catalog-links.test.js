import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/Grid.js';
import { getElement } from '../src/elements/Registry.js';
import { catalog } from '../src/elements/Catalog.js';
import { catalogLinks, linkedElement } from '../src/elements/CatalogLinks.js';
import { OXYGEN, LIQUID_OXYGEN, METHANE, CARBON_DIOXIDE } from '../src/elements/categories/reactive.js';
import { addEnergy } from '../src/physics/PhaseTransitions.js';
import { Thermodynamics } from '../src/physics/Thermodynamics.js';
import { Mechanics } from '../src/physics/Mechanics.js';
import { Chemistry } from '../src/physics/Chemistry.js';

const near=(a,b,eps)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
test('все явные ссылки ведут на зарегистрированные элементы и сохранённые записи справочника',()=>{
 for(const [catalogId, elementId] of Object.entries(catalogLinks)) {
   const entry=catalog.find(e=>e.id===catalogId); assert.ok(entry, catalogId); assert.equal(linkedElement(entry),getElement(elementId),catalogId);
 }
 assert.equal(catalog.find(e=>e.id==='Газы-0').name,'Кислород');
 assert.equal(catalog.find(e=>e.id==='Жидкости-15').name,'Жидкий кислород');
 assert.equal(catalog.find(e=>e.id==='Жидкости-0').name,'Дистиллированная вода');
 assert.equal(linkedElement(catalog.find(e=>e.id==='Газы-1')).formula,'N₂');
});
test('кислород постепенно конденсируется и испаряется, сохраняя массу',()=>{
 const g=new Grid(1,1);g.set(0,0,OXYGEN);g.temperature[0]=-182.96;
 const mass=g.mass[0], latent=mass*213060;
 addEnergy(g,0,-latent/2);assert.equal(g.elements[0],OXYGEN);near(g.temperature[0],-182.96,0.0001);
 addEnergy(g,0,-latent/2);assert.equal(g.elements[0],LIQUID_OXYGEN);assert.equal(g.mass[0],mass);
 addEnergy(g,0,latent/2);assert.equal(g.elements[0],LIQUID_OXYGEN);
 addEnergy(g,0,latent/2);assert.equal(g.elements[0],OXYGEN);assert.equal(g.mass[0],mass);
});
test('жидкий кислород стекает и передаёт тепло',()=>{
 const falling=new Grid(1,2);falling.set(0,0,LIQUID_OXYGEN);new Mechanics(falling).step();assert.equal(falling.elements[1],LIQUID_OXYGEN);
 const g=new Grid(2,1);g.set(0,0,LIQUID_OXYGEN);g.set(1,0,LIQUID_OXYGEN);g.temperature[0]=-200;g.temperature[1]=-190;
 new Thermodynamics(g).step(0.01);assert.ok(g.temperature[0]>-200 && g.temperature[1]<-190);
});
test('жидкий кислород доступен в реакции с метаном при пороговой температуре',()=>{
 const g=new Grid(3,2);g.set(0,0,METHANE);g.set(1,0,LIQUID_OXYGEN);g.temperature[0]=650;
 const initial=g.mass[0]+g.mass[1];new Chemistry(g).step(1);
 assert.ok(g.elements.includes(CARBON_DIOXIDE));
 const total=g.elements.reduce((sum,id,i)=>sum+(id===0?0:g.mass[i]),0);near(total,initial,1e-14);
});
