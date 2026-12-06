// Условные игровые блоки: их электросигнал не является моделью электрической цепи.
export const machineDefinitions = [
  {id:20,name:'Вентилятор вправо',kind:'fan',direction:[1,0]},
  {id:21,name:'Вентилятор влево',kind:'fan',direction:[-1,0]},
  {id:22,name:'Вентилятор вверх',kind:'fan',direction:[0,-1]},
  {id:23,name:'Вентилятор вниз',kind:'fan',direction:[0,1]},
  {id:24,name:'Насос вправо',kind:'pump',direction:[1,0]},
  {id:25,name:'Поршень вправо',kind:'piston',direction:[1,0]},
  {id:26,name:'Нагревательный элемент',kind:'heater'},
  {id:27,name:'Элемент Пельтье',kind:'cooler'},
  {id:28,name:'Термодатчик',kind:'temperatureSensor'},
  {id:29,name:'Датчик давления',kind:'pressureSensor'},
  {id:30,name:'Детектор нейтронов',kind:'particleSensor'},
  {id:31,name:'Клапан вправо',kind:'valve',direction:[1,0]},
  {id:32,name:'Источник сигнала',kind:'source'}
];
export const machineMaterials = machineDefinitions.map(m => Object.freeze({
  ...m, description:'Механизм', state:'solid', density:2700, heatCapacity:900,
  conductivity:1, resistivity:1e12, breakdownField:1e7, color:[113,140,146]
}));
