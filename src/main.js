import { Grid } from './core/Grid.js';
import { Simulation } from './core/Simulation.js';
import { Renderer } from './core/Renderer.js';
import { UI } from './ui/UI.js';
const canvas=document.querySelector('#simulation'),grid=new Grid(),simulation=new Simulation(grid),renderer=new Renderer(canvas,grid);
renderer.optics=simulation.optics;
let storage;try{storage=window.localStorage;}catch{storage={getItem(){return null;},setItem(){throw new Error('Хранилище недоступно');}};}
const ui=new UI(grid,renderer,canvas,simulation,storage);
let previous=0,accumulator=0;
function frame(time){
  if(previous && !ui.paused)accumulator+=Math.min(time-previous,100);
  if(ui.paused)accumulator=0;
  previous=time;
  while(accumulator>=1000/60){simulation.step();accumulator-=1000/60;}
  renderer.render();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
