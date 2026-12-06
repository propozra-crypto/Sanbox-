import { elements } from '../elements/Registry.js';

// WebGL2 используется только для визуализации. Физические поля остаются на CPU.
const vertex = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D ids;
uniform sampler2D palette;
uniform sampler2D fields;
uniform int mode;
uniform ivec2 size;
out vec4 outColor;
vec3 heat(float temp) {
  float t=clamp((temp+273.15)/5273.15,0.0,1.0)*5.0;
  vec3 a=vec3(10,18,75), b=vec3(26,91,206), c=vec3(55,205,170);
  vec3 d=vec3(250,218,55), e=vec3(246,86,35), f=vec3(255);
  if(t<1.0)return mix(a,b,t)/255.0;
  if(t<2.0)return mix(b,c,t-1.0)/255.0;
  if(t<3.0)return mix(c,d,t-2.0)/255.0;
  if(t<4.0)return mix(d,e,t-3.0)/255.0;
  return mix(e,f,t-4.0)/255.0;
}
void main() {
  ivec2 cell=ivec2(int(gl_FragCoord.x),size.y-1-int(gl_FragCoord.y));
  vec4 packed=texelFetch(ids,cell,0);
  ivec2 colorIndex=ivec2(round(packed.rg*255.0));
  vec3 color=texelFetch(palette,colorIndex,0).rgb;
  if(mode!=0) {
    vec4 v=texelFetch(fields,cell,0);
    if(mode==1) color=heat(v.r);
    if(mode==2) {
      float p=clamp(v.r/100000.0,-1.0,1.0), speed=min(1.0,length(v.gb)/2.0);
      color=vec3(35.0+220.0*max(0.0,p),30.0+200.0*speed,35.0+220.0*max(0.0,-p))/255.0;
      ivec2 anchor=ivec2(floor((vec2(cell)-vec2(4.0))/8.0))*8+ivec2(4);
      if(all(greaterThanEqual(anchor,ivec2(0))) && all(lessThan(anchor,size))) {
        vec2 velocity=texelFetch(fields,anchor,0).gb;
        float len=length(velocity);
        if(len>=0.03) {
          vec2 offset=vec2(cell-anchor), direction=velocity/len;
          float along=dot(offset,direction), across=abs(offset.x*direction.y-offset.y*direction.x);
          if(along>=0.0 && along<=3.0 && across<0.55)color=vec3(192,255,242)/255.0;
        }
      }
    }
    if(mode==3) {
      float n=min(1.0,abs(v.r)/12.0);
      color=v.g>0.5?vec3(255,210,55)/255.0:vec3(30.0+n*180.0,35.0+n*90.0,45.0+n*200.0)/255.0;
    }
  }
  if(packed.b>0.5) color=vec3(1.0,246.0/255.0,160.0/255.0);
  outColor=vec4(color,1.0);
}`;

function shader(gl, type, source) {
  const result=gl.createShader(type);gl.shaderSource(result,source);gl.compileShader(result);
  if(!gl.getShaderParameter(result,gl.COMPILE_STATUS)) {const message=gl.getShaderInfoLog(result);gl.deleteShader(result);throw new Error(message);}
  return result;
}
export class GpuRenderer {
  constructor(canvas,grid,gl) {
    this.canvas=canvas;this.grid=grid;this.gl=gl;this.mode='normal';this.optics=null;
    this.ids=new Uint8Array(grid.elements.length*4);this.fields=new Float32Array(grid.elements.length*4);
    this.palette=new Uint8Array(256*256*4);this.paletteLength=-1;
    this.init();
    this.lost=false;
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.lost=true;});
    canvas.addEventListener('webglcontextrestored',()=>{try{this.init();this.lost=false;}catch{this.lost=true;}});
  }
  init() {
    const gl=this.gl, vs=shader(gl,gl.VERTEX_SHADER,vertex), fs=shader(gl,gl.FRAGMENT_SHADER,fragment);
    const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    this.program=program;gl.useProgram(program);this.textures=[];
    for(let i=0;i<3;i++) {
      const tex=gl.createTexture();this.textures.push(tex);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    // Инициализируем все текстуры, даже если обычный режим не читает fields.
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.textures[2]);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,this.grid.width,this.grid.height,0,gl.RGBA,gl.FLOAT,this.fields);
    gl.uniform1i(gl.getUniformLocation(program,'ids'),0);gl.uniform1i(gl.getUniformLocation(program,'palette'),1);gl.uniform1i(gl.getUniformLocation(program,'fields'),2);
    gl.uniform2i(gl.getUniformLocation(program,'size'),this.grid.width,this.grid.height);
    this.modeUniform=gl.getUniformLocation(program,'mode');this.paletteLength=-1;
    gl.viewport(0,0,this.grid.width,this.grid.height);
  }
  render() {
    if(this.lost)return;
    const gl=this.gl,g=this.grid,w=g.width,h=g.height,mode=({normal:0,thermal:1,pressure:2,electric:3})[this.mode] ?? 0;
    if(this.paletteLength!==elements.length) {
      this.palette.fill(0);
      for(const e of elements) {const i=e.id*4;this.palette[i]=e.color[0];this.palette[i+1]=e.color[1];this.palette[i+2]=e.color[2];this.palette[i+3]=255;}
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.textures[1]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,this.palette);
      this.paletteLength=elements.length;
    }
    for(let i=0;i<g.elements.length;i++) {
      const j=i*4,id=g.elements[i];this.ids[j]=id&255;this.ids[j+1]=id>>8;this.ids[j+2]=0;this.ids[j+3]=255;
      if(mode===1)this.fields[j]=g.temperature[i];
      else if(mode===2){this.fields[j]=g.pressure[i];this.fields[j+1]=g.velocityX[i];this.fields[j+2]=g.velocityY[i];}
      else if(mode===3){this.fields[j]=g.voltage[i];this.fields[j+1]=g.charge[i];}
    }
    if(this.optics) for(const p of this.optics.photons) {const x=Math.floor(p.x),y=Math.floor(p.y);if(g.inBounds(x,y))this.ids[(y*w+x)*4+2]=255;}
    gl.useProgram(this.program);gl.uniform1i(this.modeUniform,mode);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.textures[0]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,this.ids);
    if(mode) {gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.textures[2]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,this.fields);}
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
}
