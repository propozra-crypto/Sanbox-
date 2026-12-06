import { Grid } from '../src/core/Grid.js';
import { Simulation } from '../src/core/Simulation.js';
import { SAND, WATER } from '../src/elements/Registry.js';
const samples=30;
for (const scene of ['воздух','песок','вода и нагрев']) {
  const grid=new Grid(), sim=new Simulation(grid);
  if(scene!=='воздух') for(let y=80;y<160;y++)for(let x=0;x<240;x++)grid.set(x,y,scene==='песок'?SAND:WATER);
  if(scene==='вода и нагрев')grid.temperature[70*240+120]=100;
  for(let n=0;n<10;n++)sim.step();
  const times=[];
  for(let n=0;n<samples;n++) {const start=performance.now();sim.step();times.push(performance.now()-start);}
  times.sort((a,b)=>a-b);console.log(`${scene}: медиана ${times[Math.floor(samples/2)].toFixed(2)} мс, p95 ${times[Math.ceil(samples*0.95)-1].toFixed(2)} мс/шаг`);
}
