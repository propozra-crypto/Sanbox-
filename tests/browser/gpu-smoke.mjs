import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const server=createServer(async (req,res)=>{
  try {const file=path.join(root,new URL(req.url,'http://localhost').pathname);const data=await readFile(file);res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'text/html');res.end(data);} catch {res.statusCode=404;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
  const result=await page.evaluate(async()=>{
    const {Grid}=await import('/src/core/Grid.js');const {createRenderer}=await import('/src/core/Renderer.js');
    const {WATER,SAND,registerCustom}=await import('/src/elements/Registry.js');
    const canvas=document.createElement('canvas');canvas.width=4;canvas.height=3;document.body.append(canvas);
    const g=new Grid(4,3),r=createRenderer(canvas,g);if(!r.gl)throw Error('WebGL2 не запустился');
    const read=(x,y)=>{const buf=new Uint8Array(4);r.gl.readPixels(x,2-y,1,1,r.gl.RGBA,r.gl.UNSIGNED_BYTE,buf);return [...buf];};
    g.set(0,0,WATER);g.set(3,2,SAND);r.render();const top=read(0,0),bottom=read(3,2),air=read(1,1);const error=r.gl.getError();
    r.mode='thermal';g.temperature[0]=5000;r.render();const thermal=read(0,0);
    r.mode='electric';g.charge[0]=1;r.render();const electric=read(0,0);
    registerCustom({id:60000,name:'Мод',color:[10,100,200]});g.elements[0]=60000;r.mode='normal';r.render();const mod=read(0,0);
    r.optics={photons:[{x:3.5,y:2.5}]};r.render();const photon=read(3,2);
    const fallbackCanvas=document.createElement('canvas');fallbackCanvas.width=4;fallbackCanvas.height=3;
    const original=fallbackCanvas.getContext.bind(fallbackCanvas);fallbackCanvas.getContext=(type,...args)=>type==='webgl2'?null:original(type,...args);
    const fallback=createRenderer(fallbackCanvas,g);fallback.render();
    return {top,bottom,air,error,thermal,electric,mod,photon,fallback:!!fallback.context};
  });
  const {getElement,WATER,SAND,AIR}=await import('../../src/elements/Registry.js');
  assert.deepEqual(result.top.slice(0,3),getElement(WATER).color);assert.deepEqual(result.bottom.slice(0,3),getElement(SAND).color);
  assert.deepEqual(result.air.slice(0,3),getElement(AIR).color);assert.equal(result.error,0);assert.deepEqual(result.thermal.slice(0,3),[255,255,255]);
  assert.deepEqual(result.electric.slice(0,3),[255,210,55]);assert.deepEqual(result.mod.slice(0,3),[10,100,200]);assert.deepEqual(result.photon.slice(0,3),[255,246,160]);assert.ok(result.fallback);assert.deepEqual(errors,[]);
  console.log('WebGL2: цвета, ориентация, режимы, моды, фотоны и 2D fallback проверены');
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
