import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/Grid.js';
import { elements, getElement } from '../src/elements/Registry.js';
import { referenceElements } from '../src/elements/categories/elements_baseline.js';
import { linkedElement } from '../src/elements/CatalogLinks.js';
import { catalog } from '../src/elements/Catalog.js';
import { Thermodynamics } from '../src/physics/Thermodynamics.js';
import { Mechanics } from '../src/physics/Mechanics.js';
import { Electrics } from '../src/physics/Electrics.js';
import { addEnergy } from '../src/physics/PhaseTransitions.js';

test('базовые элементы имеют устойчивые уникальные идентификаторы и физические поля',()=>{
  assert.equal(referenceElements.length,60);
  assert.equal(new Set(elements.map(e=>e.id)).size,elements.length);
  for(const e of referenceElements){
    const actual=getElement(e.id);assert.equal(e.id,100+e.atomicNumber);assert.equal(actual.name,e.name);
    assert.ok(e.density>0 && e.heatCapacity>0 && e.conductivity>0 && e.conductivity/(e.density*e.heatCapacity)<=0.0005);
    assert.ok(['solid','gas','liquid'].includes(e.state));assert.ok(/^#[0-9a-f]{6}$/i.test(e.color));
    assert.equal(linkedElement(catalog.find(c=>c.id===`элемент-${e.atomicNumber}`)).id,e.id);
  }
});
test('галлий и цезий при 25 °C твёрдые, гелий не имеет плавления при 1 атм',()=>{
  assert.equal(getElement(131).state,'solid'); assert.equal(getElement(155).state,'solid'); assert.equal(getElement(102).meltingPoint,null);
});
test('газообразный азот конденсируется и испаряется с учётом скрытой теплоты',()=>{
  const g=new Grid(1,1);g.set(0,0,107);g.temperature[0]=-195.8;const mass=g.mass[0],heat=mass*199180;
  addEnergy(g,0,-heat/2);assert.equal(g.elements[0],107);addEnergy(g,0,-heat/2);assert.equal(g.elements[0],200);assert.equal(g.mass[0],mass);
  addEnergy(g,0,heat);assert.equal(g.elements[0],107);assert.equal(g.mass[0],mass);
});
test('ртуть растекается, азот обменивается теплом',()=>{
  const g=new Grid(1,2);g.set(0,0,180);new Mechanics(g).step();assert.equal(g.elements[1],180);
  const t=new Grid(2,1);t.set(0,0,107);t.set(1,0,107);t.temperature[0]=50;t.temperature[1]=0;
  new Thermodynamics(t).step(0.001);assert.ok(t.temperature[0]<50 && t.temperature[1]>0);
});
test('неизвестное сопротивление разрывает цепь, а известное проводит',()=>{
  for(const id of [102,129,180]) { const g=new Grid(2,1);g.set(0,0,id);g.set(1,0,id);g.electrode[0]=1;g.electrode[1]=0;const before=g.temperature[0];new Electrics(g).step(0.01);
    assert.ok(Number.isFinite(g.temperature[0]));if(id===102)assert.equal(g.temperature[0],before);else assert.ok(g.temperature[0]>before);
  }
});
test('ссылки на газы не путают химические элементы',()=>{
  for(const id of ['Газы-1','Газы-8','Газы-9','Газы-13','Газы-14','Газы-15','Газы-16','Газы-17','Жидкости-14']) {
    const entry=catalog.find(c=>c.id===id);assert.equal(linkedElement(entry).name,entry.name);
  }
});

test('незарегистрированный фермий не связывается с жидким азотом',()=>{ assert.equal(linkedElement(catalog.find(c=>c.id==='элемент-100')),undefined); });
test('галлий плавится и кристаллизуется, сохраняя массу и скрытую теплоту',()=>{
 const g=new Grid(1,1);g.set(0,0,131);g.temperature[0]=29.7646;const mass=g.mass[0],heat=mass*80175;
 addEnergy(g,0,heat/2);assert.equal(g.elements[0],131);addEnergy(g,0,heat/2);assert.equal(g.elements[0],201);assert.equal(g.mass[0],mass);
 addEnergy(g,0,-heat);assert.equal(g.elements[0],131);assert.equal(g.mass[0],mass);
 assert.equal(linkedElement(catalog.find(c=>c.id==='элемент-31-жидкость')).id,201);
});
test('сыпучая соль падает и плавится с обратной кристаллизацией',()=>{
 const g=new Grid(1,2);g.set(0,0,202);new Mechanics(g).step();assert.equal(g.elements[1],202);
 g.temperature[1]=800.7;const mass=g.mass[1], heat=mass*481800;addEnergy(g,1,heat/2);assert.equal(g.elements[1],202);addEnergy(g,1,heat/2);assert.equal(g.elements[1],203);assert.equal(g.mass[1],mass);
 addEnergy(g,1,-heat);assert.equal(g.elements[1],202);assert.equal(g.mass[1],mass);
 for(const id of ['Минералы и материалы-16','Минералы и материалы-28'])assert.equal(linkedElement(catalog.find(c=>c.id===id)).id,202);
});
