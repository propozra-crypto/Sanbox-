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
        const lateral = dy === 0 && (material.state === 'liquid' || material.state === 'granular' && Math.abs(g.velocityX[i]) > 0.05) && target.state === 'gas' && material.density > target.density;
        if (buoyant || sinking || lateral) { g.swap(i, j); this.moved[i] = this.moved[j] = 1; return; }
      }
    };
    for (let y = g.height - 1; y >= 0; y--) for (let n = 0; n < g.width; n++) {
      const reverse = (this.tick + y) % 2 === 0, x = reverse ? g.width - 1 - n : n, i = y * g.width + x;
      if (this.moved[i]) continue;
      const material = getElement(g.elements[i]), d = reverse ? 1 : -1;
      // Воздух в окружении воздуха не может изменить положение.
      if (g.elements[i] === 0 && y > 0 &&
          g.elements[i-g.width] === 0 &&
          (x === 0 || g.elements[i-g.width-1] === 0) &&
          (x === g.width-1 || g.elements[i-g.width+1] === 0)) continue;
      if (material.state === 'granular' || material.state === 'liquid' || material.movable) {
        const dirs = [[0,1],[d,1],[-d,1]];
        if (material.movable && y > 0) {
          const above=getElement(g.elements[(y-1)*g.width+x]);
          if (above.state==='liquid' && above.density > material.density) dirs.unshift([0,-1]);
        }
        // Воздействие соседнего потока на сыпучие частицы — эвристика.
        if (material.state === 'granular') {
          let vx=g.velocityX[i], vy=g.velocityY[i];
          for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (g.inBounds(x+dx,y+dy)) {
            const j=(y+dy)*g.width+x+dx;
            if (getElement(g.elements[j]).state==='gas' && Math.hypot(g.velocityX[j],g.velocityY[j]) > Math.hypot(vx,vy)) { vx=g.velocityX[j]; vy=g.velocityY[j]; }
          }
          g.velocityX[i]=vx*0.9; g.velocityY[i]=vy*0.9;
          if(Math.abs(vx)>0.05) dirs.unshift([Math.sign(vx),0]);
          if(vy < -0.05) dirs.unshift([0,-1]);
        }
        if (material.state === 'liquid') dirs.push([d,0],[-d,0]);
        move(i,x,y,dirs,material);
      } else if (material.state === 'gas' || material.state === 'plasma') {
        move(i,x,y,[[0,-1],[d,-1],[-d,-1]],material);
      }
    }
    this.tick++;
  }
}
