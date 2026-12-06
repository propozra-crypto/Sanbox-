import { getElement } from '../elements/Registry.js';
import { addEnergy } from './PhaseTransitions.js';

// Лучи визуально проходят ограниченное число клеток за кадр; в масштабе
// миллиметров реальный свет пересёк бы всё поле намного быстрее кадра.
export class Optics {
  constructor(grid) { this.grid=grid; this.photons=[]; }
  emit(x,y,dx=1,dy=0,energy=0.001) {
    const length=Math.hypot(dx,dy);
    if(!length||!Number.isFinite(length)||!(energy>0)||!Number.isFinite(energy)||!this.grid.inBounds(x,y)||this.photons.length>=256) return false;
    this.photons.push({x:x+0.5,y:y+0.5,dx:dx/length,dy:dy/length,energy,age:0}); return true;
  }
  step() {
    const g=this.grid, alive=[];
    for(const p of this.photons) {
      let active=true;
      for(let n=0;n<12 && active;n++) {
        const x=Math.floor(p.x),y=Math.floor(p.y),i=y*g.width+x;
        if(!g.inBounds(x,y)) {active=false;break;}
        const m=getElement(g.elements[i]);
        const speed=0.45/(m.refractiveIndex || 1);
        const nx=p.x+p.dx*speed, ny=p.y+p.dy*speed, tx=Math.floor(nx),ty=Math.floor(ny);
        if(!g.inBounds(tx,ty)) {active=false;break;}
        const target=getElement(g.elements[ty*g.width+tx]);
        if(!target.transparent) {
          if(target.reflective) {
            if(tx!==x) p.dx=-p.dx;
            if(ty!==y) p.dy=-p.dy;
            addEnergy(g,ty*g.width+tx,p.energy*0.05);
            p.energy*=0.95; // упрощённое отражение без спектра
          } else {addEnergy(g,ty*g.width+tx,p.energy);active=false;}
        } else {p.x=nx;p.y=ny;}
      }
      if(active && ++p.age<300 && p.energy>1e-12) alive.push(p);
    }
    this.photons=alive;
  }
}
