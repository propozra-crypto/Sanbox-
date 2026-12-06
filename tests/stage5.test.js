import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/Grid.js';
import { getElement, WATER } from '../src/elements/Registry.js';
import { validateMod, ModCreator, modToJSON } from '../src/ui/ModCreator.js';
import { capture, restore, saveSlot, loadSlot, preset } from '../src/ui/Scenes.js';
import { thermalColor } from '../src/core/Renderer.js';
import { Chemistry } from '../src/physics/Chemistry.js';
import { OXYGEN, CARBON_DIOXIDE } from '../src/elements/categories/reactive.js';
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};};
test('пользовательский элемент получает безопасные значения',()=>{
 const mod=validateMod({name:'Материал'},1000);assert.equal(mod.density,1000);assert.equal(mod.conductivity,0.1);assert.equal(mod.meltingPoint,null);assert.equal(mod.state,'solid');
 assert.equal(modToJSON(mod).color,'#a6b9c1');
});
test('небезопасные и некорректные свойства отвергаются',()=>{
 for(const input of [{name:'Test'},{name:'Тест',color:'<script>'},{name:'Тест',density:-2},{name:'Тест',density:0.1,specificHeat:100,thermalConductivity:500},{name:'Тест',state:'unknown'},{name:'Тест',reaction:'hydrogen',formula:'NaCl'},{name:'Тест',meltingPoint:5,boilingPoint:1}]) assert.throws(()=>validateMod(input,1000));
});
test('импорт пакетный, идентификаторы выделяются без коллизий и данные сохраняются',()=>{
 const st=storage(),creator=new ModCreator(st),a=creator.addMany([{name:'Свой материал',id:1},{name:'Другая смесь'}]);
 assert.equal(a.length,2);assert.ok(a[0].id>=1000);assert.notEqual(a[0].id,a[1].id);assert.equal(getElement(a[0].id).name,'Свой материал');
 const before=creator.mods.length;assert.throws(()=>creator.addMany([{name:'Вещество'}, {name:'Безопасность',density:-1}]));assert.equal(creator.mods.length,before);
 const saved=JSON.parse(st.getItem('sandbox.mods.v1'));assert.equal(saved.length,2);assert.equal(saved[0].id,a[0].id);
});
test('при ошибке хранилища мод не регистрируется',()=>{
 const bad={getItem:()=>null,setItem:()=>{throw Error('нет места');}},creator=new ModCreator(bad);const next=creator.nextId();
 assert.throws(()=>creator.addMany({name:'Свой образец'}));assert.equal(getElement(next),undefined);
});
test('пользовательский метан может использовать реакцию метана',()=>{
 const creator=new ModCreator(storage()),[m]=creator.addMany({name:'Газовый образец',formula:'CH4',reaction:'methane',state:'gas'});
 const g=new Grid(3,2);g.set(0,0,m.id);g.set(1,0,OXYGEN);g.temperature[0]=700;new Chemistry(g).step(1);assert.ok(g.elements.includes(CARBON_DIOXIDE));
});
test('сохранение полей и восстановление электродов',()=>{
 const st=storage(),g=new Grid(2,2);g.set(1,1,WATER);g.temperature[3]=42;g.velocityX[3]=1.5;g.electrode[0]=3;
 saveSlot(g,1,st);g.clear();loadSlot(g,1,st);assert.equal(g.elements[3],WATER);assert.equal(g.temperature[3],42);assert.equal(g.velocityX[3],1.5);assert.equal(g.electrode[0],3);assert.ok(Number.isNaN(g.electrode[1]));
});
test('повреждённая сцена не изменяет поле',()=>{
 const g=new Grid(2,2),state=capture(g);state.elements[0]=65535;assert.throws(()=>restore(g,state));assert.equal(g.elements[0],0);
 state.elements[0]=0;state.mass[2]=-1;assert.throws(()=>restore(g,state));assert.equal(g.elements[0],0);
});
test('каждый пресет строится и неизвестный не очищает поле',()=>{
 const g=new Grid();for(const id of ['hydrogen','wind','laboratory']){preset(g,id);assert.ok(g.elements.some(e=>e!==0));}
 const old=g.elements.slice();assert.throws(()=>preset(g,'bad'));assert.deepEqual(g.elements,old);
});
test('шкала тепловизора ограничена заданными температурами',()=>{
 assert.deepEqual(thermalColor(-300),thermalColor(-273.15));assert.deepEqual(thermalColor(6000),thermalColor(5000));assert.notDeepEqual(thermalColor(22),thermalColor(5000));
});
