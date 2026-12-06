import { getElement } from '../elements/Registry.js';
import { addEnergy, CELL_SIZE } from './PhaseTransitions.js';
export const AMBIENT_TEMPERATURE = 22;

// Явная схема конечных объёмов: поток через грань Q = k A ΔT dt / dx.
// Адаптивный шаг ограничивает сумму исходящих проводимостей каждой клетки.
export class Thermodynamics {
  constructor(grid) { this.grid = grid; this.energy = new Float64Array(grid.elements.length); this.conductance = new Float64Array(grid.elements.length); }
  step(dt) {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    const g = this.grid, size = g.elements.length;
    // Однородное температурное поле не создаёт потоков.
    let different = false;
    for (let i = 1; i < size; i++) if (g.temperature[i] !== g.temperature[0]) { different = true; break; }
    if (!different) return;
    let remaining = dt;
    while (remaining > 1e-12) {
      this.conductance.fill(0);
      const face = (a, b, action) => {
        const ka = getElement(g.elements[a]).conductivity, kb = getElement(g.elements[b]).conductivity;
        if (!(ka > 0 && kb > 0)) return;
        const conductance = 2 * ka * kb / (ka + kb) * CELL_SIZE;
        action(a, b, conductance);
      };
      const eachFace = action => {
        for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) {
          const i = y * g.width + x;
          if (x + 1 < g.width) face(i, i + 1, action);
          if (y + 1 < g.height) face(i, i + g.width, action);
        }
      };
      eachFace((a, b, c) => { this.conductance[a] += c; this.conductance[b] += c; });
      let substep = remaining;
      for (let i = 0; i < size; i++) if (this.conductance[i]) {
        substep = Math.min(substep, 0.9 * g.mass[i] * getElement(g.elements[i]).heatCapacity / this.conductance[i]);
      }
      if (!(substep > 0)) throw new Error('Недопустимая теплоёмкость клетки');
      this.energy.fill(0);
      eachFace((a, b, c) => { const q = c * (g.temperature[b] - g.temperature[a]) * substep; this.energy[a] += q; this.energy[b] -= q; });
      for (let i = 0; i < size; i++) if (this.energy[i]) addEnergy(g, i, this.energy[i]);
      remaining -= substep;
    }
  }
}
