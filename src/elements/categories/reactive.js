// Приближённые свойства вблизи нормальных условий; см. ограничения в README.
export const OXYGEN=8, HYDROGEN=9, METHANE=10, CARBON_DIOXIDE=11, SODIUM=12, SODIUM_HYDROXIDE=13, LIQUID_OXYGEN=15;
export const reactiveMaterials = [
 {id:OXYGEN,name:'Кислород',formula:'O₂',state:'gas',density:1.33,heatCapacity:918,conductivity:0.0263,resistivity:1e16,color:[124,166,214],molarMass:0.031998,boil:{temperature:-182.96,latentHeat:213060,target:LIQUID_OXYGEN}},
 {id:LIQUID_OXYGEN,name:'Жидкий кислород',formula:'O₂',state:'liquid',density:1141,heatCapacity:1700,conductivity:0.15,resistivity:1e16,color:[132,200,225],molarMass:0.031998,initialTemperature:-190,boil:{temperature:-182.96,latentHeat:213060,target:OXYGEN},oxidizer:OXYGEN},
 {id:HYDROGEN,name:'Водород',formula:'H₂',state:'gas',density:0.083,heatCapacity:14300,conductivity:0.18,resistivity:1e16,color:[223,217,185],molarMass:0.002016},
 {id:METHANE,name:'Метан',formula:'CH₄',state:'gas',density:0.667,heatCapacity:2220,conductivity:0.034,resistivity:1e16,color:[133,188,151],molarMass:0.016043},
 {id:CARBON_DIOXIDE,name:'Углекислый газ',formula:'CO₂',state:'gas',density:1.83,heatCapacity:844,conductivity:0.0166,resistivity:1e16,color:[109,116,128],molarMass:0.044009},
 {id:SODIUM,name:'Натрий',formula:'Na',state:'solid',density:968,heatCapacity:1230,conductivity:142,resistivity:4.7e-8,color:[214,202,183],molarMass:0.022990},
 {id:SODIUM_HYDROXIDE,name:'Гидроксид натрия',formula:'NaOH',state:'solid',density:2130,heatCapacity:1500,conductivity:0.5,resistivity:1e10,color:[215,215,205],molarMass:0.039997}
].map(m => Object.freeze({...m,description:m.state==='gas'?'Газ':m.state==='liquid'?'Криогенная жидкость':'Реагент',breakdownField:3e6,transparent:m.state==='gas',refractiveIndex:m.state==='gas'?1.0003:undefined}));
