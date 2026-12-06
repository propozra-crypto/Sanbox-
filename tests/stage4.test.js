import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/Grid.js';
import { AIR, WATER, SAND, SILVER, elements } from '../src/elements/Registry.js';
import { OXYGEN, HYDROGEN, METHANE, CARBON_DIOXIDE, SODIUM, SODIUM_HYDROXIDE } from '../src/elements/categories/reactive.js';
import { Chemistry } from '../src/physics/Chemistry.js';
import { Machines } from '../src/physics/Machines.js';
import { Acoustics } from '../src/physics/Acoustics.js';
import { metalsAlloys } from '../src/elements/categories/metals_alloys.js';
import { mineralsRocks } from '../src/elements/categories/minerals_rocks.js';
import { acidsChemicals } from '../src/elements/categories/acids_chemicals.js';
import { organicsBio } from '../src/elements/categories/organics_bio.js';
import { energySpecial } from '../src/elements/categories/energy_special.js';
import { catalog } from '../src/elements/Catalog.js';
const close=(a,b,tol=1e-14)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const speciesMass = g => g.elements.reduce((sum,id,i)=>sum+(id===AIR?0:g.mass[i]),0);

test('категории содержат оговорённое количество записей',()=>{
 assert.ok(metalsAlloys.length>=50);assert.ok(mineralsRocks.length>=60);assert.ok(acidsChemicals.length>=50);assert.ok(organicsBio.length>=40);assert.ok(energySpecial.length>=20);
 assert.ok(catalog.length>420);assert.equal(new Set(catalog.map(e=>e.id)).size,catalog.length);
 assert.equal(new Set(elements.map(e=>e.id)).size,elements.length);
});
test('метан не сгорает без кислорода или при низкой температуре',()=>{
 const g=new Grid(3,2), c=new Chemistry(g);g.set(0,0,METHANE);g.temperature[0]=700;c.step(1);
 assert.equal(g.elements[0],METHANE);g.set(1,0,OXYGEN);g.temperature[0]=22;c.step(1);assert.equal(g.elements[0],METHANE);assert.equal(g.elements[1],OXYGEN);
});
test('горение метана учитывает стехиометрию и массу',()=>{
 const g=new Grid(3,2),c=new Chemistry(g);g.set(0,0,METHANE);g.set(1,0,OXYGEN);g.temperature[0]=650;
 const before=speciesMass(g);c.step(1);assert.ok(g.elements.includes(CARBON_DIOXIDE));close(speciesMass(g),before);assert.ok(g.temperature.some(t=>t>650));
});
test('натрий и вода образуют гидроксид и водород',()=>{
 const g=new Grid(3,2),c=new Chemistry(g);g.set(0,0,SODIUM);g.set(1,0,WATER);const before=speciesMass(g);
 c.step(1);assert.ok(g.elements.includes(HYDROGEN));assert.ok(g.elements.includes(SODIUM_HYDROXIDE));close(speciesMass(g),before);
});
test('реакция не уничтожает продукты при нехватке места',()=>{
 const g=new Grid(2,1),c=new Chemistry(g);g.set(0,0,SODIUM);g.set(1,0,WATER);const before=speciesMass(g);
 c.step(1);assert.equal(g.elements[0],SODIUM);assert.equal(g.elements[1],WATER);close(before,speciesMass(g));
});
test('вентилятор создаёт направленный поток',()=>{
 const g=new Grid(3,1),m=new Machines(g,new Acoustics(g));g.set(1,0,20);m.step(1/60);assert.equal(g.velocityX[2],1);
});
test('нагреватель включается через источник и провод',()=>{
 const g=new Grid(4,1),m=new Machines(g,new Acoustics(g));g.set(0,0,32);g.set(1,0,SILVER);g.set(2,0,26);g.set(3,0,WATER);
 const temp=g.temperature[3];m.step(1);assert.equal(g.charge[1],1);assert.ok(g.temperature[3]>temp);
});
test('помпа и клапан перемещают жидкость только с сигналом',()=>{
 for(const id of [24,31]) {const g=new Grid(3,2),m=new Machines(g,new Acoustics(g));g.set(0,0,WATER);g.set(1,0,id);m.step(1);assert.equal(g.elements[0],WATER);g.set(1,1,32);m.step(1);assert.equal(g.elements[2],WATER);}
});
test('поршень толкает до трёх блоков один раз на сигнал',()=>{
 const g=new Grid(6,2),m=new Machines(g,new Acoustics(g));g.set(0,0,25);g.set(1,0,SAND);g.set(2,0,SAND);g.set(0,1,32);
 m.step(1);assert.equal(g.elements[1],AIR);assert.equal(g.elements[2],SAND);assert.equal(g.elements[3],SAND);m.step(1);assert.equal(g.elements[1],AIR);assert.equal(g.elements[4],AIR);
});
test('датчики выдают логический сигнал при пороге',()=>{
 const g=new Grid(3,2),m=new Machines(g,new Acoustics(g));g.set(0,0,28);g.set(1,0,SILVER);g.set(2,0,26);g.temperature[3]=100;
 m.step(1);assert.equal(g.charge[0],1);assert.equal(g.charge[1],1);
});
