import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/Grid.js';
import { Simulation } from '../src/core/Simulation.js';
import { Aerodynamics } from '../src/physics/Aerodynamics.js';
import { AIR, WATER, GLASS } from '../src/elements/Registry.js';
import { createRenderer } from '../src/core/Renderer.js';

test('неподвижный воздух остаётся неподвижным и сбрасывает устаревшее давление',()=>{
 const g=new Grid(5,4);g.pressure.fill(42);new Aerodynamics(g,{impulse(){}}).step(1/60);
 assert.ok(g.pressure.every(v=>v===0));assert.ok(g.velocityX.every(v=>v===0));assert.ok(g.velocityY.every(v=>v===0));
});
test('ускорение не пропускает тёплый газ или заданную скорость',()=>{
 const g=new Grid(3,3),a=new Aerodynamics(g,{impulse(){}});g.temperature[4]=100;a.step(1/60);assert.ok(g.velocityY[4]<0);
 g.clear();g.velocityX[4]=0.2;a.step(1/60);assert.ok(g.velocityX.some(v=>v!==0));
});
test('замкнутый объём газа продолжает рассчитываться',()=>{
 const g=new Grid(3,3);for(let y=0;y<3;y++)for(let x=0;x<3;x++)g.set(x,y,GLASS);g.set(1,1,AIR);g.temperature[4]=100;
 new Aerodynamics(g,{impulse(){}}).step(1/60);assert.ok(g.pressure[4]>0);
});
test('при отсутствии WebGL2 включается 2D-отрисовка',()=>{
 const pixels=new Uint8ClampedArray(4*4*4);let calls=0;
 const context={createImageData:()=>({data:pixels}),putImageData:()=>calls++};
 const canvas={getContext:type=>type==='webgl2'?null:context};const g=new Grid(4,4);g.set(0,0,WATER);
 const renderer=createRenderer(canvas,g);renderer.render();assert.equal(calls,1);assert.equal(renderer.canvas,canvas);
});
test('частицы и нагрев продолжают рассчитываться после оптимизации',()=>{
 const g=new Grid(3,3),sim=new Simulation(g);g.set(1,0,WATER);g.temperature[1]=50;sim.step();
 assert.ok(g.elements.includes(WATER));assert.ok(g.temperature.some(t=>t!==22));
});
