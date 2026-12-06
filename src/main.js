import { Grid } from './core/Grid.js';
import { Simulation } from './core/Simulation.js';
import { createRenderer } from './core/Renderer.js';
import { UI } from './ui/UI.js';
const canvas=document.querySelector('#simulation'),grid=new Grid(),simulation=new Simulation(grid),renderer=createRenderer(canvas,grid);
renderer.optics=simulation.optics;
let storage;try{storage=window.localStorage;}catch{storage={getItem(){return null;},setItem(){throw new Error('Хранилище недоступно');}};}
const ui=new UI(grid,renderer,renderer.canvas,simulation,storage);
let previous=0,accumulator=0;
function frame(time){
  if(previous && !ui.paused)accumulator+=Math.min(time-previous,100);
  if(ui.paused)accumulator=0;
  previous=time;
  // На медленном устройстве не накапливаем бесконечную очередь шагов:
  // симуляция замедлится, но интерфейс остаётся отзывчивым.
  if(accumulator>=1000/60){simulation.step();accumulator=Math.min(accumulator-1000/60,1000/60);}
  renderer.render();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
