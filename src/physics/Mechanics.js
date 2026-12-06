import { getElement } from '../elements/Registry.js';
// Клеточное приближение плавучести, а не решение уравнений Навье — Стокса.
// Неподвижные твёрдые клетки не перемещаются и не вытесняются.
export class Mechanics {
  constructor(grid) { this.grid = grid; this.tick = 0; this.moved = new Uint8Array(grid.elements.length); }
  step() {
    const g = this.grid; this.moved.fill(0);
    const move = (i, x, y, directions, material) => {
      for (const [dx, dy] of directions) {
        const nx = x + dx, ny = y + dy;
        if (!g.inBounds(nx, ny)) continue;
        const j = ny * g.width + nx, target = getElement(g.elements[j]);
        if (this.moved[j] || target.state === 'solid' || target.state === 'plasma') continue;
        const buoyant = dy < 0 && material.density < target.density;
        const sinking = dy > 0 && material.density > target.density;
        const lateral = dy === 0 && material.state === 'liquid' && target.state === 'gas' && material.density > target.density;
        if (buoyant || sinking || lateral) { g.swap(i, j); this.moved[i] = this.moved[j] = 1; return; }
      }
    };
    for (let y = g.height - 1; y >= 0; y--) for (let n = 0; n < g.width; n++) {
      const reverse = (this.tick + y) % 2 === 0, x = reverse ? g.width - 1 - n : n, i = y * g.width + x;
      if (this.moved[i]) continue;
      const material = getElement(g.elements[i]), d = reverse ? 1 : -1;
      if (material.state === 'granular' || material.state === 'liquid') {
        const dirs = [[0,1],[d,1],[-d,1]];
        if (material.state === 'liquid') dirs.push([d,0],[-d,0]);
        move(i,x,y,dirs,material);
      } else if (material.state === 'gas' || material.state === 'plasma') {
        move(i,x,y,[[0,-1],[d,-1],[-d,-1]],material);
      }
    }
    this.tick++;
  }
}
