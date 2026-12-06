import { Thermodynamics } from '../physics/Thermodynamics.js';
import { Mechanics } from '../physics/Mechanics.js';
import { Electrics, Radiation } from '../physics/Electrics.js';

export class Simulation {
  constructor(grid) {
    this.grid = grid; this.timeScale = 1;
    this.mechanics = new Mechanics(grid);
    this.thermodynamics = new Thermodynamics(grid);
    this.electrics = new Electrics(grid);
    this.radiation = new Radiation(grid);
  }
  setTimeScale(value) {
    if (![1,10,50].includes(value)) throw new RangeError('Недопустимый масштаб времени');
    this.timeScale = value;
  }
  step(dt = 1 / 60) {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    const elapsed = dt * this.timeScale;
    this.mechanics.step(); // клеточный автомат: один проход на кадр, не модель скорости в СИ
    this.electrics.step(elapsed);
    this.radiation.step(elapsed);
    this.thermodynamics.step(elapsed);
  }
}
