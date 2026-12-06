import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/Grid.js';
import { Mechanics } from '../src/physics/Mechanics.js';
import { AIR, WATER, SAND, elements } from '../src/elements/Registry.js';

test('сетка инициализирует типизированные поля и сбрасывает их', () => {
  const g = new Grid();
  assert.equal(g.elements.length, 240 * 160);
  assert.ok(g.elements instanceof Uint16Array);
  assert.ok(g.temperature instanceof Float32Array);
  assert.ok(g.charge instanceof Uint8Array);
  assert.ok(g.pressure instanceof Float32Array);
  assert.ok(g.phaseEnergy instanceof Float32Array);
  g.set(0, 0, WATER); g.temperature[0] = 80; g.pressure[0] = 5; g.clear();
  assert.equal(g.elements[0], AIR); assert.equal(g.temperature[0], 22); assert.equal(g.pressure[0], 0);
});
test('песок падает и вытесняет воду вместе с её параметрами', () => {
  const g = new Grid(1, 2); g.set(0, 0, SAND); g.set(0, 1, WATER);
  g.temperature[0] = 50; g.temperature[1] = 10; g.phaseEnergy[0] = 12;
  new Mechanics(g).step();
  assert.deepEqual([...g.elements], [WATER, SAND]);
  assert.deepEqual([...g.temperature], [10, 50]);
  assert.equal(g.phaseEnergy[1], 12);
});
test('реестр и границы защищают сетку', () => {
  const g = new Grid(2, 2); g.set(-1, 1, SAND); g.set(0, 0, 400);
  assert.deepEqual([...g.elements], [AIR, AIR, AIR, AIR]);
  assert.deepEqual(elements.slice(0, 8).map(e => e.name), ['Воздух', 'Вода', 'Песок', 'Лёд', 'Водяной пар', 'Стекло', 'Серебро', 'Алюминий']);
});
test('вода растекается по нижней границе', () => {
  const g = new Grid(3, 2); g.set(1, 1, WATER);
  new Mechanics(g).step();
  assert.equal(g.elements[4], AIR);
  assert.equal([...g.elements].filter(id => id === WATER).length, 1);
});
