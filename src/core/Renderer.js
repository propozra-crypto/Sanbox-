import { GpuRenderer } from './GpuRenderer.js';
import { getElement } from '../elements/Registry.js';
export function thermalColor(temp) {
  const t=Math.max(0,Math.min(1,(temp+273.15)/5273.15));
  const stops=[[10,18,75],[26,91,206],[55,205,170],[250,218,55],[246,86,35],[255,255,255]];
  const scaled=t*(stops.length-1), i=Math.min(stops.length-2,Math.floor(scaled)), f=scaled-i;
  return stops[i].map((v,k)=>Math.round(v*(1-f)+stops[i+1][k]*f));
}
export class Renderer {
  constructor(canvas,grid) { this.canvas=canvas;this.grid=grid;this.context=canvas.getContext('2d');this.image=this.context.createImageData(grid.width,grid.height);this.mode='normal'; }
  render() {
    const g=this.grid,pixels=this.image.data;
    for(let i=0;i<g.elements.length;i++) {
      let color=getElement(g.elements[i]).color;
      if(this.mode==='thermal') color=thermalColor(g.temperature[i]);
      else if(this.mode==='pressure') {
        const p=Math.max(-1,Math.min(1,g.pressure[i]/100000));
        const speed=Math.min(1,Math.hypot(g.velocityX[i],g.velocityY[i])/2);
        color=[Math.round(35+220*Math.max(0,p)),Math.round(30+200*speed),Math.round(35+220*Math.max(0,-p))];
      } else if(this.mode==='electric') {
        const v=Math.min(1,Math.abs(g.voltage[i])/12); color=g.charge[i]?[255,210,55]:[Math.round(30+v*180),Math.round(35+v*90),Math.round(45+v*200)];
      }
      const p=i*4;pixels[p]=color[0];pixels[p+1]=color[1];pixels[p+2]=color[2];pixels[p+3]=255;
    }
    this.context.putImageData(this.image,0,0);
    if(this.mode==='pressure') {
      this.context.strokeStyle='#c0fff2';this.context.lineWidth=0.5;
      for(let y=4;y<g.height;y+=8)for(let x=4;x<g.width;x+=8){const i=y*g.width+x, vx=g.velocityX[i],vy=g.velocityY[i],len=Math.hypot(vx,vy);if(len<0.03)continue;this.context.beginPath();this.context.moveTo(x,y);this.context.lineTo(x+vx/len*3,y+vy/len*3);this.context.stroke();}
    }
    if(this.optics) {this.context.fillStyle='#fff6a0';for(const p of this.optics.photons)this.context.fillRect(Math.floor(p.x),Math.floor(p.y),1,1);}
  }
}

// Создаём WebGL до 2D: один canvas не может иметь два разных контекста.
export function createRenderer(canvas, grid) {
  let gl;
  try { gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false}); } catch { gl=null; }
  if(gl) {
    try { return new GpuRenderer(canvas,grid,gl); }
    catch {
      // Если шейдер не скомпилировался, используем новый canvas для 2D.
      const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;
    }
  }
  return new Renderer(canvas,grid);
}
