import { AIR, WATER, STEAM, getElement } from '../elements/Registry.js';
import { OXYGEN, HYDROGEN, METHANE, CARBON_DIOXIDE, SODIUM, SODIUM_HYDROXIDE, LIQUID_OXYGEN, LITHIUM, POTASSIUM, LITHIUM_HYDROXIDE, POTASSIUM_HYDROXIDE } from '../elements/categories/reactive.js';
import { addEnergy } from './PhaseTransitions.js';

// Стехиометрия в молях; теплоты — приблизительные значения Дж на моль реакции.
// Концентрации, кинетика, смесь внутри клетки и энергия окружающего воздуха не моделируются.
export const reactions = [
  {name:'Горение водорода', reactants:[[HYDROGEN,2,0.002016],[OXYGEN,1,0.031998]], products:[[STEAM,2,0.018015]], minTemperature:500, heat:483600},
  {name:'Горение метана', reactants:[[METHANE,1,0.016043],[OXYGEN,2,0.031998]], products:[[CARBON_DIOXIDE,1,0.044009],[STEAM,2,0.018015]], minTemperature:600, heat:802000},
  {name:'Реакция натрия с водой', reactants:[[SODIUM,2,0.022990],[WATER,2,0.018015]], products:[[SODIUM_HYDROXIDE,2,0.039997],[HYDROGEN,1,0.002016]], minTemperature:-273.15, heat:368000},
  {name:'Реакция лития с водой', reactants:[[LITHIUM,2,0.00694],[WATER,2,0.018015]], products:[[LITHIUM_HYDROXIDE,2,0.023947],[HYDROGEN,1,0.002016]], minTemperature:-273.15, heat:444000},
  {name:'Реакция калия с водой', reactants:[[POTASSIUM,2,0.039098],[WATER,2,0.018015]], products:[[POTASSIUM_HYDROXIDE,2,0.056105],[HYDROGEN,1,0.002016]], minTemperature:-273.15, heat:392000}
];
export class Chemistry {
  constructor(grid) { this.grid=grid; this.used=new Uint8Array(grid.elements.length); }
  step(dt) {
    if(!(dt>0) || !Number.isFinite(dt)) return;
    const g=this.grid; this.used.fill(0);
    for(let y=0;y<g.height;y++) for(let x=0;x<g.width;x++) {
      const i=y*g.width+x; if(this.used[i]) continue;
      const mi=getElement(g.elements[i]);
      if (![HYDROGEN,METHANE,OXYGEN,LIQUID_OXYGEN,SODIUM,LITHIUM,POTASSIUM,WATER].includes(mi.reactantForm ?? mi.id) && !(mi.custom && mi.reaction!=='none')) continue;
      for(const [dx,dy] of [[1,0],[0,1]]) {
        if(!g.inBounds(x+dx,y+dy)) continue;
        const j=(y+dy)*g.width+x+dx; if(this.used[j]) continue;
        const mj=getElement(g.elements[j]);
        if (![HYDROGEN,METHANE,OXYGEN,LIQUID_OXYGEN,SODIUM,LITHIUM,POTASSIUM,WATER].includes(mj.reactantForm ?? mj.id) && !(mj.custom && mj.reaction!=='none')) continue;
        const customIds = new Map();
        if(mi.id===LIQUID_OXYGEN || mj.id===LIQUID_OXYGEN) customIds.set(OXYGEN,LIQUID_OXYGEN);
        for(const m of [mi,mj]) if(m.reactantForm !== undefined) customIds.set(m.reactantForm,m.id);
        for(const k of [i,j]) { const material=getElement(g.elements[k]); if(material.custom && material.reaction==='hydrogen') customIds.set(HYDROGEN,material.id); if(material.custom && material.reaction==='methane') customIds.set(METHANE,material.id); }
        const reaction=reactions.map(r=>customIds.size?{...r,reactants:r.reactants.map(a=>[customIds.get(a[0]) ?? a[0],a[1],a[2]])}:r).find(r => r.reactants.some(a=>a[0]===g.elements[i]) && r.reactants.some(a=>a[0]===g.elements[j]) && g.elements[i]!==g.elements[j]);
        if(reaction && Math.max(g.temperature[i],g.temperature[j]) >= reaction.minTemperature && this.apply(reaction,i,j)) break;
      }
    }
  }
  apply(reaction,i,j) {
    const g=this.grid, indices=[i,j], ordered=reaction.reactants.map(r=>indices.find(k=>g.elements[k]===r[0]));
    const extent=Math.min(...reaction.reactants.map((r,n)=>g.mass[ordered[n]]/(r[1]*r[2])));
    if(!(extent>0) || !Number.isFinite(extent)) return false;
    const products=reaction.products.map(([id,stoich,molarMass])=>({id,mass:extent*stoich*molarMass}));
    for(let n=0;n<ordered.length;n++) {
      const source=ordered[n], consumed=extent*reaction.reactants[n][1]*reaction.reactants[n][2];
      const remainder=g.mass[source]-consumed;
      if(remainder>g.mass[source]*1e-10) products.push({id:g.elements[source],mass:remainder,temp:g.temperature[source]});
    }
    // Продукты занимают клетки реагентов и соседние клетки воздуха; при нехватке места реакции нет.
    const slots=[i,j], candidates=new Set();
    for(const k of indices) { const x=k%g.width,y=Math.floor(k/g.width); for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if(g.inBounds(x+dx,y+dy)) {const q=(y+dy)*g.width+x+dx;if(q!==i&&q!==j&&!this.used[q]&&g.elements[q]===AIR)candidates.add(q);} }
    for(const q of candidates) if(slots.length<products.length) slots.push(q);
    if(slots.length<products.length) return false;
    const temp=(g.temperature[i]+g.temperature[j])/2;
    for(let n=0;n<products.length;n++) {
      const p=products[n], k=slots[n]; g.set(k%g.width,Math.floor(k/g.width),p.id);
      g.mass[k]=p.mass; g.temperature[k]=p.temp ?? temp; this.used[k]=1;
    }
    for(let n=products.length;n<slots.length;n++) {const k=slots[n];g.set(k%g.width,Math.floor(k/g.width),AIR);this.used[k]=1;}
    const total=products.reduce((a,p)=>a+p.mass,0);
    for(let n=0;n<products.length;n++) addEnergy(g,slots[n],reaction.heat*extent*products[n].mass/total);
    return true;
  }
}
