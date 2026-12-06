import { elements, registerCustom } from '../elements/Registry.js';

const STORAGE_KEY = 'sandbox.mods.v1';
const validStates = ['solid','granular','liquid','gas','plasma'];
const asNumber = (value, fallback, min, max, label) => {
  if (value === '' || value == null) return fallback;
  const n=Number(value);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${label}: допустимо от ${min} до ${max}`);
  return n;
};
// JSON — данные, а не код; идентификаторы для загруженных модов выделены отдельно.
export function validateMod(input, id) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Ожидается объект элемента');
  const name=String(input.name ?? '').trim();
  if (!name || name.length>80 || !/[А-Яа-яЁё]/.test(name)) throw new Error('Укажите название на русском языке (до 80 символов)');
  const formula=String(input.formula ?? '').trim().slice(0,40);
  const color=String(input.color ?? '#a6b9c1');
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error('Цвет должен иметь вид #RRGGBB');
  const state=String(input.state || 'solid');
  if (!validStates.includes(state)) throw new Error('Неизвестное состояние');
  const normalized=formula.normalize('NFKC').toUpperCase();
  const reaction=String(input.reaction || 'none');
  if (!['none','hydrogen','methane'].includes(reaction)) throw new Error('Неизвестная реакция');
  if ((reaction==='hydrogen' && normalized!=='H2') || (reaction==='methane' && normalized!=='CH4')) throw new Error('Формула должна соответствовать выбранной реакции: H2 или CH4');
  const meltingPoint=asNumber(input.meltingPoint,null,-273.15,10000,'Температура плавления');
  const boilingPoint=asNumber(input.boilingPoint,null,-273.15,10000,'Температура кипения');
  if (meltingPoint !== null && boilingPoint !== null && boilingPoint < meltingPoint) throw new Error('Температура кипения ниже температуры плавления');
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId<1000 || numericId>65535) throw new Error('Недопустимый номер пользовательского элемента');
  const density=asNumber(input.density,1000,0.1,30000,'Плотность');
  const heatCapacity=asNumber(input.specificHeat,1000,100,20000,'Теплоёмкость');
  const conductivity=asNumber(input.thermalConductivity,0.1,0,500,'Теплопроводность');
  if (conductivity / (density * heatCapacity) > 0.0005) throw new Error('Слишком высокая температуропроводность для устойчивого расчёта');
  return { id:numericId, name, formula, color:[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)), colorHex:color.toLowerCase(),
    state, structure:input.structure === 'amorphous' ? 'amorphous' : 'crystalline',
    density, heatCapacity, conductivity, resistivity:asNumber(input.resistivity,1e12,1e-9,1e18,'Сопротивление'),
    tensileStrength:asNumber(input.tensileStrength,0,0,10000,'Прочность'), flammability:asNumber(input.flammability,0,0,100,'Горючесть'),
    meltingPoint, boilingPoint, reaction, breakdownField:3e6, description:'Пользовательский элемент', custom:true };
}
export function modToJSON(m) {
  return { id:m.id, name:m.name, formula:m.formula, color:m.colorHex, state:m.state, structure:m.structure, density:m.density,
    meltingPoint:m.meltingPoint, boilingPoint:m.boilingPoint, thermalConductivity:m.conductivity, specificHeat:m.heatCapacity,
    resistivity:m.resistivity, tensileStrength:m.tensileStrength, flammability:m.flammability, reaction:m.reaction };
}
export class ModCreator {
  constructor(storage=globalThis.localStorage) { this.storage=storage; this.mods=[]; this.error=''; this.load(); }
  nextId() { let id=1000; while(elements.some(e=>e.id===id)) id++; if(id>65535) throw new Error('Закончились номера элементов'); return id; }
  load() {
    try {
      const data=JSON.parse(this.storage?.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(data) || data.length>500) throw new Error('Некорректный список элементов');
      for (const item of data) { try { const m=validateMod(item,item.id); registerCustom(m); this.mods.push(m); } catch { this.error='Некоторые пользовательские элементы не удалось загрузить.'; } }
    } catch { this.error='Не удалось прочитать пользовательские элементы.'; }
  }
  addMany(data) {
    const list=Array.isArray(data)?data:[data];
    if (!list.length || list.length>100 || this.mods.length+list.length>500) throw new Error('Можно импортировать от 1 до 100 элементов за раз, не более 500 всего');
    const start=this.nextId(), taken=new Set(elements.map(e=>e.id)); let candidate=start;
    const validated=list.map(item=>{while(taken.has(candidate) && candidate<=65535) candidate++; const m=validateMod(item,candidate);taken.add(candidate++);return m;});
    // Записываем до регистрации: при отказе хранилища реестр остаётся неизменным.
    const all=[...this.mods,...validated];
    try { this.storage.setItem(STORAGE_KEY, JSON.stringify(all.map(modToJSON))); } catch { throw new Error('Не удалось сохранить элементы на устройстве'); }
    for(const mod of validated) registerCustom(mod);
    this.mods=all; return validated;
  }
}
