import { getElement } from '../elements/Registry.js';
import { addEnergy, CELL_SIZE } from './PhaseTransitions.js';

// Стационарная резистивная сеть с заданными потенциалами электродов.
// Пробой — грубая модель проводящего канала без плазменной динамики.
export class Electrics {
  constructor(grid) { this.grid = grid; }
  step(dt) {
    const g = this.grid;
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    let electrodes = 0;
    for (const v of g.electrode) if (Number.isFinite(v)) electrodes++;
    if (electrodes < 2) return;
    const neighbors = (i, cb) => {
      const x = i % g.width, y = Math.floor(i / g.width);
      if (x > 0) cb(i - 1); if (x + 1 < g.width) cb(i + 1);
      if (y > 0) cb(i - g.width); if (y + 1 < g.height) cb(i + g.width);
    };
    const resistance = (a,b) => {
      const ma = getElement(g.elements[a]), mb = getElement(g.elements[b]);
      const field = Math.abs(g.voltage[a] - g.voltage[b]) / CELL_SIZE;
      // Последовательные половины двух клеток, площадь грани = CELL_SIZE².
      const rhoA = field >= ma.breakdownField ? 1e-3 : ma.resistivity;
      const rhoB = field >= mb.breakdownField ? 1e-3 : mb.resistivity;
      if (!Number.isFinite(rhoA) || !Number.isFinite(rhoB) || rhoA <= 0 || rhoB <= 0) return Infinity;
      return (rhoA + rhoB) / (2 * CELL_SIZE);
    };
    for (let i = 0; i < g.voltage.length; i++) if (Number.isFinite(g.electrode[i])) g.voltage[i] = g.electrode[i];
    // Ограниченное число итераций: приближение, не гарантия сходимости сети.
    for (let pass = 0; pass < 40; pass++) for (let i = 0; i < g.voltage.length; i++) {
      if (Number.isFinite(g.electrode[i])) continue;
      let total = 0, weighted = 0;
      neighbors(i, j => { const conductance = 1 / resistance(i,j); total += conductance; weighted += conductance * g.voltage[j]; });
      if (total > 0) g.voltage[i] = weighted / total;
    }
    for (let i = 0; i < g.voltage.length; i++) neighbors(i, j => {
      if (j <= i) return;
      const r = resistance(i,j), dv = g.voltage[i] - g.voltage[j];
      const q = dv * dv / r * dt;
      if (!Number.isFinite(q) || q <= 0) return;
      const a = getElement(g.elements[i]), b = getElement(g.elements[j]);
      // Тепло распределено пропорционально сопротивлению половин клетки.
      const field = Math.abs(dv) / CELL_SIZE;
      const ra = field >= a.breakdownField ? 1e-3 : a.resistivity;
      const rb = field >= b.breakdownField ? 1e-3 : b.resistivity;
      addEnergy(g, i, q * ra / (ra + rb)); addEnergy(g, j, q * rb / (ra + rb));
    });
  }
}

// Ожидаемое число событий (не трассировка отдельных частиц).
// Параметры изотопа: период полураспада с, энергия на распад Дж,
// нейтронов на распад и дочерний элемент (опционально).
export function decayIsotope(grid, i, dt, isotope) {
  if (!(dt > 0) || !Number.isFinite(dt) || !(isotope.halfLife > 0) || !(grid.isotopeAtoms[i] > 0)) return 0;
  const count = grid.isotopeAtoms[i] * -Math.expm1(-Math.LN2 * dt / isotope.halfLife);
  grid.isotopeAtoms[i] -= count;
  grid.neutrons[i] += count * (isotope.neutronsPerDecay || 0);
  addEnergy(grid, i, count * (isotope.heatPerDecay || 0));
  return count;
}
export class Radiation {
  constructor(grid) { this.grid = grid; }
  step(dt) {
    for (let i = 0; i < this.grid.elements.length; i++) {
      if (!(this.grid.isotopeAtoms[i] > 0)) continue;
      const isotope = getElement(this.grid.elements[i]).isotope;
      if (isotope) decayIsotope(this.grid, i, dt, isotope);
    }
  }
}
