import { getElement, AIR } from '../elements/Registry.js';

// Дискретная волна. Скорость визуализации ограничена числом подшагов,
// поэтому она НЕ соответствует скорости звука в реальном времени.
export class Acoustics {
  constructor(grid) {
    this.grid=grid; const n=grid.elements.length;
    this.current=new Float32Array(n); this.previous=new Float32Array(n); this.next=new Float32Array(n);
    this.active=false;
  }
  clear() { this.current.fill(0); this.previous.fill(0); this.next.fill(0); this.active=false; }
  impulse(x,y,pascals) {
    if(!this.grid.inBounds(x,y)||!Number.isFinite(pascals)) return;
    const i=y*this.grid.width+x; this.current[i]+=pascals; this.active=true;
  }
  step() {
    if(!this.active) return;
    const g=this.grid,w=g.width,h=g.height; let peak=0;
    for(let pass=0;pass<2;pass++) {
      this.next.fill(0);
      for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const i=y*w+x, m=getElement(g.elements[i]);
        if(m.state==='solid') continue;
        let lap=0;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx=x+dx,ny=y+dy;
          if(g.inBounds(nx,ny)) {const j=ny*w+nx; lap+=getElement(g.elements[j]).state==='solid'?0:this.current[j]-this.current[i];}
        }
        this.next[i]=(2*this.current[i]-this.previous[i]+0.2*lap)*0.985;
        peak=Math.max(peak,Math.abs(this.next[i]));
      }
      [this.previous,this.current,this.next]=[this.current,this.next,this.previous];
    }
    const broken=[];
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const i=y*w+x,m=getElement(g.elements[i]);
      if(m.state==='solid' && m.brittle && m.tensileStrength>0) {
        let shock=0; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if(g.inBounds(x+dx,y+dy)) shock=Math.max(shock,Math.abs(this.current[(y+dy)*w+x+dx]));
        const strength=m.tensileStrength*1e6*Math.max(0.05,1-Math.max(0,g.temperature[i]-22)/1000);
        if(shock>strength) broken.push(i);
      } else {
        g.pressure[i]+=this.current[i];
        const l=x>0?this.current[i-1]:this.current[i], r=x+1<w?this.current[i+1]:this.current[i];
        const u=y>0?this.current[i-w]:this.current[i], d=y+1<h?this.current[i+w]:this.current[i];
        // Ограниченный визуальный импульс, а не решённый акустический поток.
        g.velocityX[i]+=Math.max(-1,Math.min(1,(l-r)*1e-7));
        g.velocityY[i]+=Math.max(-1,Math.min(1,(u-d)*1e-7));
      }
    }
    for(const i of broken) g.set(i%w,Math.floor(i/w),AIR);
    this.active=peak>0.1;
    if(!this.active) { this.current.fill(0);this.previous.fill(0); }
  }
}
