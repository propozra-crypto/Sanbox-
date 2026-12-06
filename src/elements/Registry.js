// Приблизительные свойства при 20–25 °C и атмосферном давлении.
// Плотность кг/м³, теплоёмкость Дж/(кг·К), теплопроводность Вт/(м·К),
// удельное электрическое сопротивление Ом·м, напряжённость пробоя В/м.
export const AIR = 0, WATER = 1, SAND = 2, ICE = 3, STEAM = 4;
export const elements = Object.freeze([
  Object.freeze({ id: AIR, name: 'Воздух', description: 'Газ', color: [16,25,36], density: 1.204, heatCapacity: 1005, conductivity: 0.026, resistivity: 1e16, breakdownField: 3e6, state: 'gas' }),
  Object.freeze({ id: WATER, name: 'Вода', description: 'Жидкость', color: [56,151,219], density: 998.2, heatCapacity: 4182, conductivity: 0.6, resistivity: 1.82e5, breakdownField: 65e6, state: 'liquid', melt: { temperature: 0, latentHeat: 334000, target: ICE }, boil: { temperature: 100, latentHeat: 2257000, target: STEAM } }),
  Object.freeze({ id: SAND, name: 'Песок', description: 'Сыпучее', color: [224,192,120], density: 2650, heatCapacity: 730, conductivity: 1.4, resistivity: 1e12, breakdownField: 1e7, state: 'granular' }),
  Object.freeze({ id: ICE, name: 'Лёд', description: 'Твёрдое тело', color: [168,222,238], density: 916.7, heatCapacity: 2100, conductivity: 2.2, resistivity: 1e8, breakdownField: 1e7, state: 'solid', initialTemperature: 0, melt: { temperature: 0, latentHeat: 334000, target: WATER } }),
  Object.freeze({ id: STEAM, name: 'Водяной пар', description: 'Газ', color: [185,198,210], density: 0.598, heatCapacity: 2000, conductivity: 0.025, resistivity: 1e16, breakdownField: 3e6, state: 'gas', initialTemperature: 100, boil: { temperature: 100, latentHeat: 2257000, target: WATER } })
]);
export const getElement = id => elements[id];
