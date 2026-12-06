import { getElement, AIR, WATER, SAND, GLASS, ALUMINUM } from '../elements/Registry.js';
import { OXYGEN, HYDROGEN, METHANE, SODIUM } from '../elements/categories/reactive.js';

const fields=['elements','temperature','charge','pressure','velocityX','velocityY','phaseEnergy','mass','voltage','electrode','isotopeAtoms','neutrons'];
export function capture(grid) {
  const state={version:1,width:grid.width,height:grid.height};
  for(const field of fields) state[field]=Array.from(grid[field],v=>Number.isNaN(v)?null:v);
  return state;
}
export function restore(grid, state) {
  if(!state || state.version!==1 || state.width!==grid.width || state.height!==grid.height) throw new Error('Размер или формат сохранения не подходит');
  const size=grid.width*grid.height;
  for(const f of fields) {
    if(!Array.isArray(state[f]) || state[f].length!==size) throw new Error('Сохранение повреждено');
    for(const v of state[f]) {
      if(f==='electrode' && v===null) continue;
      if(typeof v!=='number'||!Number.isFinite(v)) throw new Error('Некорректное значение в сохранении');
      if(f==='elements' && (!Number.isInteger(v)||!getElement(v))) throw new Error('Для сцены нужен отсутствующий пользовательский элемент');
      if(f==='temperature' && (v < -273.151 || v>1e7)) throw new Error('Недопустимая температура');
      if(f==='mass' && (v<=0 || v>1)) throw new Error('Недопустимая масса');
      if(f==='charge' && (!Number.isInteger(v)||v<0||v>255)) throw new Error('Недопустимый заряд');
      if((f==='neutrons'||f==='isotopeAtoms') && v<0) throw new Error('Недопустимое число частиц');
      if(Math.abs(v)>1e30) throw new Error('Значение вне допустимого диапазона');
    }
  }
  for(const f of fields) grid[f].set(f==='electrode'?state[f].map(v=>v===null?NaN:v):state[f]);
}
export function saveSlot(grid, slot, storage=globalThis.localStorage) {
  if(![1,2,3].includes(slot)) throw new Error('Неизвестный слот');
  try { storage.setItem(`sandbox.scene.${slot}`,JSON.stringify(capture(grid))); } catch { throw new Error('Не удалось сохранить сцену на устройстве'); }
}
export function loadSlot(grid,slot,storage=globalThis.localStorage) {
  if(![1,2,3].includes(slot)) throw new Error('Неизвестный слот');
  let raw; try { raw=storage.getItem(`sandbox.scene.${slot}`); } catch { throw new Error('Не удалось прочитать сохранение'); }
  if(!raw) throw new Error('Слот пуст');
  let parsed; try {parsed=JSON.parse(raw);}catch{throw new Error('Сохранение повреждено');} restore(grid,parsed);
}
// Сцены создаются в масштабе 240×160. Запуск остаётся на паузе.
export function preset(grid, type) {
  if(grid.width!==240||grid.height!==160) throw new Error('Пресеты рассчитаны на поле 240 × 160');
  if(!['hydrogen','wind','laboratory'].includes(type)) throw new Error('Неизвестная сцена');
  grid.clear();
  const rect=(x1,y1,x2,y2,id)=>{for(let x=x1;x<=x2;x++){grid.set(x,y1,id);grid.set(x,y2,id);}for(let y=y1;y<=y2;y++){grid.set(x1,y,id);grid.set(x2,y,id);}};
  if(type==='hydrogen') {
    rect(65,35,175,130,14);
    for(let y=80;y<120;y++) for(let x=85;x<115;x++) grid.set(x,y,HYDROGEN);
    for(let y=80;y<120;y++) for(let x=115;x<145;x++) grid.set(x,y,OXYGEN);
    grid.temperature[100*grid.width+114]=600;
  } else if(type==='wind') {
    rect(20,45,220,115,GLASS);
    for(let y=65;y<95;y+=4) grid.set(22,y,20);
    for(let y=80;y<105;y++) for(let x=150;x<165;x++) grid.set(x,y,SAND);
  } else {
    rect(20,65,90,130,GLASS);rect(145,65,215,130,GLASS);
    for(let y=110;y<130;y++) for(let x=25;x<85;x++) grid.set(x,y,WATER);
    for(let y=102;y<110;y++) for(let x=45;x<65;x++) grid.set(x,y,SODIUM);
    for(let y=100;y<120;y++) for(let x=150;x<175;x++) grid.set(x,y,METHANE);
    for(let y=100;y<120;y++) for(let x=175;x<200;x++) grid.set(x,y,OXYGEN);
    grid.set(120,100,ALUMINUM);
  }
}
