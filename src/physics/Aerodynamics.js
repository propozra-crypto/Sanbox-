import { getElement } from '../elements/Registry.js';
import { AIR } from '../elements/Registry.js';
import { ABSOLUTE_ZERO, CELL_SIZE } from './PhaseTransitions.js';

const P0 = 101325, T0 = 22 - ABSOLUTE_ZERO;
const fluid = m => m.state === 'gas' || m.state === 'liquid';
// Ограниченная по времени визуальная модель потоков, не несжимаемый решатель Н–С.
export class Aerodynamics {
  constructor(grid, acoustics) {
    this.grid = grid; this.acoustics = acoustics;
    const n = grid.elements.length;
    this.nextX = new Float32Array(n); this.nextY = new Float32Array(n);
    this.visited = new Uint8Array(n); this.queue = new Int32Array(n);
  }
  step(dt) {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    const g = this.grid, { width:w, height:h } = g;
    // Для покоящейся среды при комнатной температуре адвекция не меняет поля.
    // Проверяем все клетки, в том числе моды и непосредственно изменённые массивы.
    let stationary=true, allGas=true;
    for(let i=0;i<g.elements.length;i++) {
      if(g.velocityX[i]!==0 || g.velocityY[i]!==0 || g.temperature[i]!==22) stationary=false;
      if(getElement(g.elements[i]).state!=='gas') allGas=false;
      if(!stationary && !allGas) break;
    }
    if(stationary) {
      if(allGas) g.pressure.fill(0); else this.closedGasPressure();
      return;
    }
    // Полулагранжева адвекция ближайшей клеткой, диффузия и затухание.
    // Ограничение шага предотвращает скачки на размерах поля.
    const t = Math.min(dt, 1 / 60), damping = Math.exp(-1.5 * t);
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const i=y*w+x, m=getElement(g.elements[i]);
      if (!fluid(m)) { this.nextX[i]=this.nextY[i]=0; continue; }
      const bx=Math.max(0,Math.min(w-1,Math.round(x-g.velocityX[i]*t/CELL_SIZE)));
      const by=Math.max(0,Math.min(h-1,Math.round(y-g.velocityY[i]*t/CELL_SIZE)));
      const src=by*w+bx, origin=fluid(getElement(g.elements[src])) ? src : i;
      let sx=0,sy=0,count=0;
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx=x+dx,ny=y+dy;
        if (!g.inBounds(nx,ny)) continue;
        const j=ny*w+nx; if (!fluid(getElement(g.elements[j]))) continue;
        sx+=g.velocityX[j]; sy+=g.velocityY[j]; count++;
      }
      const blend=Math.min(0.2, t*3);
      this.nextX[i]=(g.velocityX[origin]*(1-blend)+(count ? sx/count : 0)*blend)*damping;
      // Тепловая плавучесть: коэффициент расширения воздуха около 1/T0, воды ~0,00021 К⁻¹.
      const beta=m.state==='gas' ? 1/T0 : 0.00021;
      this.nextY[i]=(g.velocityY[origin]*(1-blend)+(count ? sy/count : 0)*blend - 9.81*beta*(g.temperature[i]-22)*t)*damping;
    }
    g.velocityX.set(this.nextX); g.velocityY.set(this.nextY);
    this.closedGasPressure();
  }
  closedGasPressure() {
    const g=this.grid, {width:w,height:h}=g;
    this.visited.fill(0); g.pressure.fill(0);
    for (let start=0;start<g.elements.length;start++) {
      if (this.visited[start] || getElement(g.elements[start]).state!=='gas') continue;
      let head=0,tail=0,temp=0,open=false; this.queue[tail++]=start; this.visited[start]=1;
      while(head<tail) {
        const i=this.queue[head++],x=i%w,y=Math.floor(i/w); temp+=Math.max(0,g.temperature[i]-ABSOLUTE_ZERO);
        if(x===0||y===0||x===w-1||y===h-1) open=true;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx=x+dx,ny=y+dy; if(!g.inBounds(nx,ny)) continue;
          const j=ny*w+nx;
          if(!this.visited[j] && getElement(g.elements[j]).state==='gas') {this.visited[j]=1;this.queue[tail++]=j;}
        }
      }
      if (!open) {
        // Фиксированное количество газа в замкнутом объёме, давление относительно атмосферы.
        const pressure=P0*(temp/tail/T0-1);
        for(let n=0;n<tail;n++) g.pressure[this.queue[n]]=pressure;
      }
    }
    const broken=[];
    for(let i=0;i<g.elements.length;i++) {
      const m=getElement(g.elements[i]); if(m.state!=='solid'||!(m.tensileStrength>0)) continue;
      const x=i%w,y=Math.floor(i/w); let p=0;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if(g.inBounds(x+dx,y+dy)) p=Math.max(p,g.pressure[(y+dy)*w+x+dx]);
      const strength=m.tensileStrength*1e6*Math.max(0.05, 1-Math.max(0,g.temperature[i]-22)/1000);
      if(p>strength) broken.push([i,p]);
    }
    for(const [i,p] of broken) { const x=i%w,y=Math.floor(i/w); g.set(x,y,AIR); this.acoustics.impulse(x,y,p); }
  }
}
