import { reactiveMaterials } from './categories/reactive.js';
import { machineMaterials } from './categories/machines.js';
import { referenceElements } from './categories/elements_baseline.js';
// Приблизительные свойства при 20–25 °C и атмосферном давлении.
// Плотность кг/м³, теплоёмкость Дж/(кг·К), теплопроводность Вт/(м·К),
// удельное электрическое сопротивление Ом·м, напряжённость пробоя В/м.
export const AIR = 0, WATER = 1, SAND = 2, ICE = 3, STEAM = 4, GLASS = 5, SILVER = 6, ALUMINUM = 7;
export const elements = [
  Object.freeze({ id: AIR, name: 'Воздух', description: 'Газ', color: [16,25,36], density: 1.204, heatCapacity: 1005, conductivity: 0.026, resistivity: 1e16, breakdownField: 3e6, state: 'gas', refractiveIndex: 1.00027, transparent: true }),
  Object.freeze({ id: WATER, name: 'Вода', description: 'Жидкость', color: [56,151,219], density: 998.2, heatCapacity: 4182, conductivity: 0.6, resistivity: 1.82e5, breakdownField: 65e6, state: 'liquid', refractiveIndex: 1.333, transparent: true, melt: { temperature: 0, latentHeat: 334000, target: ICE }, boil: { temperature: 100, latentHeat: 2257000, target: STEAM } }),
  Object.freeze({ id: SAND, name: 'Песок', description: 'Сыпучее', color: [224,192,120], density: 2650, heatCapacity: 730, conductivity: 1.4, resistivity: 1e12, breakdownField: 1e7, state: 'granular' }),
  Object.freeze({ id: ICE, name: 'Лёд', description: 'Твёрдое тело', color: [168,222,238], density: 916.7, heatCapacity: 2100, conductivity: 2.2, resistivity: 1e8, breakdownField: 1e7, state: 'solid', tensileStrength: 1, brittle: true, transparent: true, refractiveIndex: 1.31, initialTemperature: 0, melt: { temperature: 0, latentHeat: 334000, target: WATER } }),
  Object.freeze({ id: STEAM, name: 'Водяной пар', description: 'Газ', color: [185,198,210], density: 0.598, heatCapacity: 2000, conductivity: 0.025, resistivity: 1e16, breakdownField: 3e6, state: 'gas', transparent: true, refractiveIndex: 1.0003, initialTemperature: 100, boil: { temperature: 100, latentHeat: 2257000, target: WATER } }),
  Object.freeze({ id: GLASS, name: 'Стекло', description: 'Твёрдое тело', color: [130,180,190], density: 2500, heatCapacity: 840, conductivity: 1, resistivity: 1e12, breakdownField: 1e7, state: 'solid', tensileStrength: 40, brittle: true, transparent: true, refractiveIndex: 1.5 }),
  Object.freeze({ id: SILVER, name: 'Серебро', description: 'Металл', color: [200,210,220], density: 10490, heatCapacity: 235, conductivity: 429, resistivity: 1.59e-8, breakdownField: Infinity, state: 'solid', tensileStrength: 170, reflective: true }),
  Object.freeze({ id: ALUMINUM, name: 'Алюминий', description: 'Металл', color: [165,177,185], density: 2700, heatCapacity: 897, conductivity: 237, resistivity: 2.65e-8, breakdownField: Infinity, state: 'solid', tensileStrength: 90, reflective: true }),
  Object.freeze({ id: 14, name: 'Железо', formula: 'Fe', description: 'Металл', density: 7874, heatCapacity: 449, conductivity: 80, resistivity: 9.71e-8, breakdownField: Infinity, state: 'solid', tensileStrength: 200, color: [149,156,160] }),
  ...reactiveMaterials,
  ...referenceElements.map(e => Object.freeze({
    ...e, color: [1,3,5].map(i => parseInt(e.color.slice(i,i+2),16)),
    description: e.atomicNumber === 7 ? 'Азот: моделируется кипение и конденсация' : e.atomicNumber === 31 ? 'Галлий: моделируется плавление и затвердевание' : 'Элемент: свойства при 25 °C; переходы и реакции пока не моделируются',
    ...(e.atomicNumber === 7 ? { boil: { temperature: -195.8, latentHeat: 199180, target: 200 } } : {}),
    ...(e.atomicNumber === 31 ? { melt: { temperature: 29.7646, latentHeat: 80175, target: 201 }, resistivity: 2.7e-7 } : {}),
    breakdownField: Infinity, transparent: e.state === 'gas',
    reflective: e.atomicNumber === 80,
    // При неизвестном сопротивлении сеть рассматривает грань как разрыв.
  })),
  Object.freeze({id:200, name:'Жидкий азот', formula:'N₂', state:'liquid', description:'Криогенная жидкость: кипение и конденсация при 1 атм',
    density:806.1, heatCapacity:2041.5, conductivity:0.1448, resistivity:null, breakdownField:Infinity,
    color:[145,195,216], initialTemperature:-196, boil:{temperature:-195.8,latentHeat:199180,target:107}}),
  Object.freeze({id:201, name:'Жидкий галлий', formula:'Ga', state:'liquid', description:'Расплав галлия: свойства около точки плавления',
    density:6095, heatCapacity:381.5, conductivity:32, resistivity:1/2.22e6, breakdownField:Infinity,
    color:[185,189,197], initialTemperature:30, reflective:true, melt:{temperature:29.7646,latentHeat:80175,target:131}}),
  Object.freeze({id:202,name:'Поваренная соль',formula:'NaCl',state:'granular',description:'Кристаллическая соль; растворение пока не моделируется',
    density:2165,heatCapacity:854,conductivity:6.15,resistivity:null,breakdownField:Infinity,color:[235,232,220],
    meltingPoint:800.7,refractiveIndex:1.544,melt:{temperature:800.7,latentHeat:481800,target:203}}),
  Object.freeze({id:203,name:'Расплавленная соль',formula:'NaCl',state:'liquid',description:'Расплав хлорида натрия; электролиз пока не моделируется',
    density:1556,heatCapacity:830,conductivity:0.5,resistivity:1/87.09,breakdownField:Infinity,color:[248,195,110],initialTemperature:810,
    melt:{temperature:800.7,latentHeat:481800,target:202}}),
  ...machineMaterials
];
const byId = new Array(65536);
for (const element of elements) byId[element.id] = element;
export function registerCustom(element) {
  if (!Number.isInteger(element.id) || element.id < 1000 || element.id > 65535 || byId[element.id] !== undefined) throw new Error('Недопустимый или занятый номер элемента');
  const frozen = Object.freeze(element); elements.push(frozen); byId[frozen.id] = frozen; return frozen;
}
export const getElement = id => byId[id];
