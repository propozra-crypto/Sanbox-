import { AIR, getElement } from '../elements/Registry.js';
import { CELL_VOLUME } from '../physics/PhaseTransitions.js';
import { AMBIENT_TEMPERATURE } from '../physics/Thermodynamics.js';

export class Grid {
  constructor(width = 240, height = 160) {
    this.width = width;
    this.height = height;
    const size = width * height;
    this.elements = new Uint16Array(size);
    this.temperature = new Float32Array(size);
    this.charge = new Uint8Array(size);
    this.pressure = new Float32Array(size); // избыточное давление, Па
    this.velocityX = new Float32Array(size); // м/с
    this.velocityY = new Float32Array(size); // м/с
    this.phaseEnergy = new Float32Array(size);
    this.mass = new Float64Array(size); // кг; сохраняется при фазовых переходах
    this.voltage = new Float32Array(size); // В
    this.electrode = new Float32Array(size); // В, NaN — не электрод
    this.isotopeAtoms = new Float64Array(size); // число нераспавшихся атомов
    this.neutrons = new Float64Array(size); // ожидаемое число нейтронов
    this.clear();
  }
  clear() {
    this.elements.fill(AIR);
    this.temperature.fill(AMBIENT_TEMPERATURE);
    this.mass.fill(getElement(AIR).density * CELL_VOLUME);
    this.voltage.fill(0);
    this.electrode.fill(NaN);
    this.neutrons.fill(0);
    this.isotopeAtoms.fill(0);
    this.charge.fill(0);
    this.pressure.fill(0);
    this.velocityX.fill(0); this.velocityY.fill(0);
    this.phaseEnergy.fill(0);
  }
  inBounds(x, y) { return x >= 0 && x < this.width && y >= 0 && y < this.height; }
  set(x, y, id) {
    if (!this.inBounds(x, y) || !getElement(id)) return;
    const i = y * this.width + x;
    this.elements[i] = id;
    this.temperature[i] = getElement(id).initialTemperature ?? AMBIENT_TEMPERATURE;
    this.mass[i] = getElement(id).density * CELL_VOLUME;
    this.voltage[i] = 0; this.electrode[i] = NaN; this.neutrons[i] = 0;
    this.isotopeAtoms[i] = getElement(id).isotope?.molarMass ? this.mass[i] / getElement(id).isotope.molarMass * 6.02214076e23 : 0;
    this.charge[i] = this.pressure[i] = this.phaseEnergy[i] = 0;
    this.velocityX[i] = this.velocityY[i] = 0;
  }
  swap(a, b) {
    for (const field of [this.elements, this.temperature, this.charge, this.phaseEnergy, this.mass, this.velocityX, this.velocityY, this.voltage, this.electrode, this.neutrons, this.isotopeAtoms]) {
      const value = field[a]; field[a] = field[b]; field[b] = value;
    }
  }
}
