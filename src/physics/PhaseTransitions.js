import { getElement } from '../elements/Registry.js';
export const ABSOLUTE_ZERO = -273.15;
export const CELL_SIZE = 0.001; // м: кубическая клетка 1 мм³
export const CELL_VOLUME = CELL_SIZE ** 3;

// Знак накопленной энергии: + для перехода вверх, − для перехода вниз.
// Масса сохраняется при смене фазы; давление считается постоянным (1 атм).
export function addEnergy(grid, i, joules) {
  if (!Number.isFinite(joules) || !joules) return;
  let remaining = joules;
  for (let iteration = 0; iteration < 12 && Math.abs(remaining) > 1e-18; iteration++) {
    const material = getElement(grid.elements[i]);
    const mass = grid.mass[i], capacity = mass * material.heatCapacity;
    if (!(capacity > 0)) return;
    const rising = remaining > 0;
    let latent = grid.phaseEnergy[i];
    // Сначала отменяем незавершённый переход противоположного направления.
    if (latent && Math.sign(latent) !== Math.sign(remaining)) {
      const used = Math.min(Math.abs(latent), Math.abs(remaining));
      grid.phaseEnergy[i] = latent + Math.sign(remaining) * used;
      remaining -= Math.sign(remaining) * used;
      continue;
    }
    const transition = rising
      ? ((material.state === 'solid' || material.state === 'granular') ? material.melt || material.sublime : material.state === 'liquid' ? material.boil : null)
      : (material.state === 'gas' ? material.boil || material.sublime : material.state === 'liquid' ? material.melt : null);
    if (!transition) {
      grid.temperature[i] = Math.max(ABSOLUTE_ZERO, grid.temperature[i] + remaining / capacity);
      return;
    }
    // Температура хранится в Float32: граница должна иметь ту же точность,
    // иначе округление создаёт ложную «недогретую» долю на каждом обращении.
    const threshold = Math.fround(transition.temperature);
    const distance = (threshold - grid.temperature[i]) * capacity;
    if ((rising && distance > 0) || (!rising && distance < 0)) {
      const used = Math.min(Math.abs(remaining), Math.abs(distance)) * Math.sign(remaining);
      grid.temperature[i] += used / capacity; remaining -= used;
      if (Math.abs(remaining) < 1e-18) return;
      grid.temperature[i] = threshold;
    }
    // Допускаем непосредственно заданную температуру за границей перехода.
    // Избыток sensible-энергии переносится в скрытую теплоту.
    const excess = (grid.temperature[i] - threshold) * capacity;
    if ((rising && excess > 0) || (!rising && excess < 0)) { remaining += excess; grid.temperature[i] = threshold; }
    const required = mass * transition.latentHeat;
    const used = Math.min(Math.abs(remaining), Math.max(0, required - Math.abs(latent))) * Math.sign(remaining);
    latent += used; remaining -= used; grid.phaseEnergy[i] = latent;
    if (Math.abs(latent) >= required * (1 - 1e-7)) {
      grid.elements[i] = transition.target;
      grid.phaseEnergy[i] = 0;
    } else return;
  }
}
