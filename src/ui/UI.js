import { elements, SAND, getElement } from '../elements/Registry.js';
import { addEnergy } from '../physics/PhaseTransitions.js';

export class UI {
  constructor(grid, renderer, canvas, simulation) {
    this.grid = grid; this.renderer = renderer; this.canvas = canvas;
    this.heating = false; this.selected = SAND; this.radius = 4; this.pointers = new Map();
    const palette = document.querySelector('#elements');
    for (const element of elements) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'element';
      button.innerHTML = `<span class="swatch" style="background:rgb(${element.color.join(',')})"></span><span><strong>${element.name}</strong><small>${element.description}</small></span>`;
      button.addEventListener('click', () => { this.selected = element.id; this.heating = false; document.querySelector('#heat').setAttribute('aria-pressed', 'false'); this.updateSelection(palette); });
      button.dataset.id = element.id; palette.append(button);
    }
    this.updateSelection(palette);
    document.querySelector('#time-scale').addEventListener('change', event => simulation.setTimeScale(Number(event.target.value)));
    const heat = document.querySelector('#heat');
    heat.addEventListener('click', () => { this.heating = !this.heating; heat.setAttribute('aria-pressed', String(this.heating)); this.updateSelection(palette); });
    const brush = document.querySelector('#brush');
    brush.addEventListener('input', () => { this.radius = Number(brush.value); document.querySelector('#brush-value').textContent = brush.value; });
    document.querySelector('#clear').addEventListener('click', () => grid.clear());
    const thermal = document.querySelector('#thermal');
    thermal.addEventListener('click', () => { renderer.thermal = !renderer.thermal; thermal.setAttribute('aria-pressed', String(renderer.thermal)); });
    canvas.addEventListener('pointerdown', event => {
      event.preventDefault(); canvas.setPointerCapture(event.pointerId);
      const point = this.point(event); this.pointers.set(event.pointerId, point); this.stroke(point, point);
    });
    canvas.addEventListener('pointermove', event => {
      if (!this.pointers.has(event.pointerId)) return;
      event.preventDefault(); const point = this.point(event);
      this.stroke(this.pointers.get(event.pointerId), point); this.pointers.set(event.pointerId, point);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, event => this.pointers.delete(event.pointerId));
  }
  updateSelection(palette) {
    for (const button of palette.children) {
      const selected = Number(button.dataset.id) === this.selected && !this.heating;
      button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', String(selected));
    }
  }
  point(event) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: Math.floor((event.clientX - rect.left) * this.grid.width / rect.width), y: Math.floor((event.clientY - rect.top) * this.grid.height / rect.height) };
  }
  stroke(from, to) {
    const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1);
    for (let n = 0; n <= steps; n++) {
      const x = Math.round(from.x + (to.x - from.x) * n / steps), y = Math.round(from.y + (to.y - from.y) * n / steps);
      for (let dy = -this.radius; dy <= this.radius; dy++) for (let dx = -this.radius; dx <= this.radius; dx++) {
        if (dx * dx + dy * dy <= this.radius * this.radius && this.grid.inBounds(x + dx, y + dy)) {
          if (this.heating) { const i = (y + dy) * this.grid.width + x + dx; addEnergy(this.grid, i, this.grid.mass[i] * getElement(this.grid.elements[i]).heatCapacity * 50); }
          else this.grid.set(x + dx, y + dy, this.selected);
        }
      }
    }
  }
}
