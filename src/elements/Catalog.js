import { periodicData } from './categories/elements_periodic.js';
import { gases } from './categories/gases.js';
import { liquids } from './categories/liquids.js';

// Справочник отделён от симулятора: неполные константы не подменяются выдуманными.
const blank = { density:null, meltingPoint:null, boilingPoint:null, thermalConductivity:null, specificHeat:null, resistivity:null, tensileStrength:null, refractiveIndex:null, flammability:null, color:'#808080' };
const periodic = periodicData.map(e => ({ ...blank, ...e, id: `элемент-${e.number}`, category:'Химические элементы', description:`Химический элемент № ${e.number}.` }));
const states = periodic.flatMap(e => ['жидкость','газ'].filter(s => s !== e.state).map((s,i) => ({ ...blank, id:`элемент-${e.number}-${i ? 'газ' : s}`, name:`${e.name} (${s === 'газ' ? 'пар' : 'жидкость'})`, formula:e.formula, category:'Фазы элементов', state:s, meltingPoint:e.meltingPoint, boilingPoint:e.boilingPoint, description:'Справочная фаза; свойства при температуре фазы не определены.' })));
const entries = (arr,category,state) => arr.map(([name,formula],i) => ({ ...blank, id:`${category}-${i}`, name, formula, category, state, description:'Справочная запись; физические свойства уточняются.' }));
export const catalog = [...periodic, ...states, ...entries(gases,'Газы','газ'), ...entries(liquids,'Жидкости','жидкость')];
