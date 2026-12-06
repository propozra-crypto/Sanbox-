import { Thermodynamics } from '../physics/Thermodynamics.js';
import { Mechanics } from '../physics/Mechanics.js';
import { Electrics, Radiation } from '../physics/Electrics.js';
import { Aerodynamics } from '../physics/Aerodynamics.js';
import { Acoustics } from '../physics/Acoustics.js';
import { Optics } from '../physics/Optics.js';
import { Chemistry } from '../physics/Chemistry.js';
import { Machines } from '../physics/Machines.js';

export class Simulation {
  constructor(grid) {
    this.grid = grid; this.timeScale = 1;
    this.mechanics = new Mechanics(grid);
    this.thermodynamics = new Thermodynamics(grid);
    this.electrics = new Electrics(grid);
    this.radiation = new Radiation(grid);
    this.acoustics = new Acoustics(grid);
    this.aerodynamics = new Aerodynamics(grid, this.acoustics);
    this.optics = new Optics(grid);
    this.chemistry = new Chemistry(grid);
    this.machines = new Machines(grid, this.acoustics);
  }
  setTimeScale(value) {
    if (![1,10,50].includes(value)) throw new RangeError('Недопустимый масштаб времени');
    this.timeScale = value;
  }
  step(dt = 1 / 60) {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    const elapsed = dt * this.timeScale;
    this.chemistry.step(elapsed);
    this.machines.step(elapsed);
    this.mechanics.step(); // клеточный автомат: один проход на кадр, не модель скорости в СИ
    this.electrics.step(elapsed);
    this.radiation.step(elapsed);
    this.thermodynamics.step(elapsed);
    this.aerodynamics.step(elapsed);
    this.acoustics.step();
    this.optics.step();
  }
}
