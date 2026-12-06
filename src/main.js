import { Grid } from './core/Grid.js';
import { Simulation } from './core/Simulation.js';
import { Renderer } from './core/Renderer.js';
import { UI } from './ui/UI.js';

const canvas = document.querySelector('#simulation');
const grid = new Grid();
const simulation = new Simulation(grid);
const renderer = new Renderer(canvas, grid);
renderer.optics = simulation.optics;
new UI(grid, renderer, canvas, simulation);
// Ограниченный фиксированный шаг не пытается догонять время после фонового режима.
let previous = 0, accumulator = 0;
function frame(time) {
  if (previous) accumulator += Math.min(time - previous, 100);
  previous = time;
  while (accumulator >= 1000 / 60) { simulation.step(); accumulator -= 1000 / 60; }
  renderer.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
