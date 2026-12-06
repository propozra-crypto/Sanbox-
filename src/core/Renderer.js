import { getElement } from '../elements/Registry.js';

export class Renderer {
  constructor(canvas, grid) {
    this.canvas = canvas; this.grid = grid;
    this.context = canvas.getContext('2d');
    this.image = this.context.createImageData(grid.width, grid.height);
    this.thermal = false;
  }
  render() {
    const { elements, temperature } = this.grid, pixels = this.image.data;
    for (let i = 0; i < elements.length; i++) {
      let color = getElement(elements[i]).color;
      if (this.thermal) {
        const t = Math.max(0, Math.min(1, (temperature[i] + 20) / 120));
        color = [Math.round(255 * t), Math.round(255 * Math.max(0, 1 - Math.abs(2 * t - 1))), Math.round(255 * (1 - t))];
      }
      const p = i * 4;
      pixels[p] = color[0]; pixels[p + 1] = color[1]; pixels[p + 2] = color[2]; pixels[p + 3] = 255;
    }
    this.context.putImageData(this.image, 0, 0);
    if (this.optics) { this.context.fillStyle = '#fff6a0'; for (const p of this.optics.photons) this.context.fillRect(Math.floor(p.x), Math.floor(p.y), 1, 1); }
  }
}
