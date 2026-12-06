import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/Grid.js';
import { WATER } from '../src/elements/Registry.js';
import { SODIUM,LITHIUM,POTASSIUM,MOLTEN_SODIUM,MOLTEN_LITHIUM,MOLTEN_POTASSIUM,LITHIUM_HYDROXIDE,POTASSIUM_HYDROXIDE,SODIUM_HYDROXIDE,HYDROGEN } from '../src/elements/categories/reactive.js';
import { addEnergy } from '../src/physics/PhaseTransitions.js';
import { Chemistry } from '../src/physics/Chemistry.js';
import { Mechanics } from '../src/physics/Mechanics.js';

for(const [solid,liquid,temperature,latent] of [[SODIUM,MOLTEN_SODIUM,97.79,113090],[LITHIUM,MOLTEN_LITHIUM,180.5,432276],[POTASSIUM,MOLTEN_POTASSIUM,63.5,59594]]) {
 test(`фаза металла ${solid}: плавление и обратная кристаллизация`,()=>{
   const g=new Grid(1,1);g.set(0,0,solid);g.temperature[0]=temperature;const mass=g.mass[0],heat=mass*latent;
   addEnergy(g,0,heat/2);assert.equal(g.elements[0],solid);addEnergy(g,0,heat/2);assert.equal(g.elements[0],liquid);assert.equal(g.mass[0],mass);
   addEnergy(g,0,-heat/2);assert.equal(g.elements[0],liquid);addEnergy(g,0,-heat/2);assert.equal(g.elements[0],solid);assert.equal(g.mass[0],mass);
 });
 test(`расплав металла ${solid} движется как жидкость`,()=>{const g=new Grid(1,2);g.set(0,0,liquid);new Mechanics(g).step();assert.equal(g.elements[1],liquid);});
}
for(const [metal,product] of [[SODIUM,SODIUM_HYDROXIDE],[MOLTEN_SODIUM,SODIUM_HYDROXIDE],[LITHIUM,LITHIUM_HYDROXIDE],[MOLTEN_LITHIUM,LITHIUM_HYDROXIDE],[POTASSIUM,POTASSIUM_HYDROXIDE],[MOLTEN_POTASSIUM,POTASSIUM_HYDROXIDE]]) {
 test(`металл ${metal} реагирует с водой с сохранением массы`,()=>{
  const g=new Grid(3,2);g.set(0,0,metal);g.set(1,0,WATER);const mass=g.mass[0]+g.mass[1];new Chemistry(g).step(1);
  assert.ok(g.elements.includes(product));assert.ok(g.elements.includes(HYDROGEN));
  const sum=g.elements.reduce((a,id,i)=>a+(id===0?0:g.mass[i]),0);assert.ok(Math.abs(sum-mass)<1e-14,`${sum} != ${mass}`);
 });
}
test('лёгкая частица лития всплывает в более плотной жидкости',()=>{
 const g=new Grid(1,3);g.set(0,0,WATER);g.set(0,1,LITHIUM);g.set(0,2,WATER);new Mechanics(g).step();assert.equal(g.elements[0],LITHIUM);
});
