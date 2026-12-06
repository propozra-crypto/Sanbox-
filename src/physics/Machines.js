import { AIR, SILVER, ALUMINUM, getElement } from '../elements/Registry.js';
import { addEnergy } from './PhaseTransitions.js';

// Двоичный игровой сигнал не связан с напряжением и током резистивной сети.
export class Machines {
  constructor(grid, acoustics) { this.grid=grid; this.acoustics=acoustics; this.latched=new Uint8Array(grid.elements.length); }
  step(dt) {
    if(!(dt>0)||!Number.isFinite(dt)) return;
    const g=this.grid, w=g.width, size=g.elements.length;
    const neighbors = i => {
      const x=i%w,y=Math.floor(i/w), result=[];
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if(g.inBounds(x+dx,y+dy)) result.push((y+dy)*w+x+dx);
      return result;
    };
    // Заряд здесь — мгновенный логический сигнал; проводит только серебро/алюминий.
    g.charge.fill(0);
    const queue=[];
    for(let i=0;i<size;i++) {
      const m=getElement(g.elements[i]); if(!m.kind) continue;
      const ns=neighbors(i);
      const active=m.kind==='source' || m.kind==='temperatureSensor' && ns.some(j=>g.temperature[j]>=60) ||
        m.kind==='pressureSensor' && ns.some(j=>g.pressure[j]>=100000) ||
        m.kind==='particleSensor' && ns.some(j=>g.neutrons[j]>0);
      if(active) { g.charge[i]=1; queue.push(i); }
    }
    for(let head=0;head<queue.length;head++) for(const j of neighbors(queue[head])) {
      if(!g.charge[j] && (g.elements[j]===SILVER || g.elements[j]===ALUMINUM)) {g.charge[j]=1;queue.push(j);}
    }
    for(let i=0;i<size;i++) {
      const m=getElement(g.elements[i]); if(!m.kind) {this.latched[i]=0;continue;}
      const x=i%w,y=Math.floor(i/w), ns=neighbors(i), powered=ns.some(j=>g.charge[j]);
      if(m.kind==='fan') {
        const [dx,dy]=m.direction,nx=x+dx,ny=y+dy;
        if(g.inBounds(nx,ny)) { const j=ny*w+nx, target=getElement(g.elements[j]); if(target.state==='gas') {g.velocityX[j]=dx;g.velocityY[j]=dy;} }
      } else if(m.kind==='heater' || m.kind==='cooler') {
        if(powered) for(const j of ns) addEnergy(g,j,(m.kind==='heater'?1:-1)*0.01*dt/ns.length);
      } else if(m.kind==='pump' || m.kind==='valve') {
        const [dx,dy]=m.direction, sx=x-dx,sy=y-dy,tx=x+dx,ty=y+dy;
        if(powered && g.inBounds(sx,sy) && g.inBounds(tx,ty)) {
          const a=sy*w+sx,b=ty*w+tx,src=getElement(g.elements[a]);
          if((src.state==='gas' || src.state==='liquid') && g.elements[a]!==AIR && g.elements[b]===AIR) {
            g.swap(a,b); g.velocityX[b]=dx;g.velocityY[b]=dy;
          }
        }
      } else if(m.kind==='piston') {
        if(powered && !this.latched[i]) this.push(i,m.direction);
        this.latched[i]=powered?1:0;
      }
    }
  }
  push(i,[dx,dy]) {
    const g=this.grid,w=g.width,x=i%w,y=Math.floor(i/w); let n=1;
    while(n<=4) {
      const nx=x+n*dx,ny=y+n*dy; if(!g.inBounds(nx,ny)) return false;
      const id=g.elements[ny*w+nx],material=getElement(id);
      if(id===AIR) break;
      if(material.kind || material.state==='gas' || material.state==='liquid') return false;
      n++;
    }
    if(n>4) return false;
    for(let k=n;k>1;k--) g.swap((y+(k-1)*dy)*w+x+(k-1)*dx,(y+k*dy)*w+x+k*dx);
    if(n>1) this.acoustics.impulse(x+dx,y+dy,1000);
    return true;
  }
}
