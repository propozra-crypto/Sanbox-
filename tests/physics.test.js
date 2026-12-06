import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/Grid.js';
import { ICE, WATER, STEAM, AIR } from '../src/elements/Registry.js';
import { addEnergy, ABSOLUTE_ZERO } from '../src/physics/PhaseTransitions.js';
import { Thermodynamics } from '../src/physics/Thermodynamics.js';
import { Mechanics } from '../src/physics/Mechanics.js';
import { Electrics, decayIsotope } from '../src/physics/Electrics.js';
import { Simulation } from '../src/core/Simulation.js';

const near = (a,b,tol) => assert.ok(Math.abs(a-b) <= tol, `${a} != ${b}`);
test('закон Фурье сохраняет энергию и сближает температуры', () => {
  const g = new Grid(2,1); g.set(0,0,WATER); g.set(1,0,WATER);
  g.temperature[0] = 80; g.temperature[1] = 20;
  const capacity = g.mass[0] * 4182;
  new Thermodynamics(g).step(1);
  near((g.temperature[0] + g.temperature[1]) * capacity, 100 * capacity, 1e-7);
  assert.ok(g.temperature[0] < 80 && g.temperature[1] > 20);
});
test('лёд постепенно плавится и замерзает с сохранением массы', () => {
  const g = new Grid(1,1); g.set(0,0,ICE); g.temperature[0] = 0;
  const mass = g.mass[0], latent = mass * 334000;
  addEnergy(g,0,latent/2); assert.equal(g.elements[0],ICE); assert.equal(g.temperature[0],0);
  addEnergy(g,0,latent/2); assert.equal(g.elements[0],WATER); assert.equal(g.mass[0],mass);
  addEnergy(g,0,-latent); assert.equal(g.elements[0],ICE); assert.equal(g.temperature[0],0);
});
test('кипение и конденсация требуют скрытой теплоты', () => {
  const g = new Grid(1,1); g.set(0,0,WATER); g.temperature[0] = 100;
  const q = g.mass[0] * 2257000;
  addEnergy(g,0,q * 0.25); assert.equal(g.elements[0],WATER); assert.equal(g.temperature[0],100);
  addEnergy(g,0,q * 0.75); assert.equal(g.elements[0],STEAM);
  addEnergy(g,0,-q); assert.equal(g.elements[0],WATER);
});
test('температура ограничена абсолютным нулём', () => {
  const g = new Grid(1,1); g.set(0,0,AIR); addEnergy(g,0,-1e8);
  near(g.temperature[0], ABSOLUTE_ZERO, 1e-4);
});
test('лёгкий газ всплывает в более плотном газе', () => {
  const g = new Grid(1,2); g.set(0,1,STEAM); new Mechanics(g).step();
  assert.equal(g.elements[0],STEAM);
});
test('нагрев электрической сетью и электродные граничные условия', () => {
  const g = new Grid(2,1); g.set(0,0,WATER); g.set(1,0,WATER);
  g.electrode[0]=1; g.electrode[1]=0;
  new Electrics(g).step(1000000);
  assert.ok(g.temperature[0] > 22 && g.temperature[1] > 22);
  assert.equal(g.voltage[0],1); assert.equal(g.voltage[1],0);
});
test('распад за период полураспада и выход нейтронов', () => {
  const g = new Grid(1,1); g.isotopeAtoms[0] = 1000;
  near(decayIsotope(g,0,10,{halfLife:10,neutronsPerDecay:2,heatPerDecay:0}),500,1e-9);
  near(g.isotopeAtoms[0],500,1e-9); near(g.neutrons[0],1000,1e-9);
});
test('масштаб времени проверяется', () => {
  const sim = new Simulation(new Grid(1,1)); sim.setTimeScale(50); assert.equal(sim.timeScale,50);
  assert.throws(() => sim.setTimeScale(2));
});
