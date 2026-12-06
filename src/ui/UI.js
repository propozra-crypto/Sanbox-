import { elements, AIR, SAND, getElement } from '../elements/Registry.js';
import { addEnergy } from '../physics/PhaseTransitions.js';
import { catalog } from '../elements/Catalog.js';
import { linkedElement } from '../elements/CatalogLinks.js';
import { ModCreator, modToJSON } from './ModCreator.js';
import { saveSlot, loadSlot, preset } from './Scenes.js';

const $=s=>document.querySelector(s);
const normalize=s=>String(s ?? '').normalize('NFKC').toLocaleLowerCase('ru').replace(/\s+/g,'');
const formulas={0:'смесь газов',1:'H₂O',2:'SiO₂',3:'H₂O',4:'H₂O',5:'смесь силикатов',6:'Ag',7:'Al'};
const stateNames={solid:'твёрдое',granular:'сыпучее',liquid:'жидкость',gas:'газ',plasma:'энергия'};
const tabs=['Все','Избранное','Механизмы','Металлы и сплавы','Газы','Жидкости','Минералы','Химия и кислоты','Органика','Энергия','Таблица Менделеева','Моды (Свои)'];
function categoryFor(e) {
  if(e.custom) return 'Моды (Свои)'; if(e.kind) return 'Механизмы';
  if(e.atomicNumber) return e.state==='gas'?'Газы':e.state==='liquid'?'Жидкости':([5,14,15,16,32,33,34,52,53].includes(e.atomicNumber)?'Таблица Менделеева':'Металлы и сплавы');
  if([6,7,12,14,16,17,33,34,35].includes(e.id)) return 'Металлы и сплавы';
  if(e.state==='gas') return 'Газы'; if(e.state==='liquid') return 'Жидкости';
  if([2,3,5,202].includes(e.id)) return 'Минералы'; if(e.state==='plasma') return 'Энергия'; return 'Химия и кислоты';
}
function referenceCategory(e) {
  return ({'Химические элементы':'Таблица Менделеева','Фазы элементов':'Таблица Менделеева','Газы':'Газы','Жидкости':'Жидкости','Металлы и сплавы':'Металлы и сплавы','Минералы и материалы':'Минералы','Химические вещества':'Химия и кислоты','Органика и биоматериалы':'Органика','Игровые эффекты и частицы':'Энергия','Механизмы и блоки':'Механизмы'})[e.category];
}
export class UI {
  constructor(grid,renderer,canvas,simulation,storage) {
    this.grid=grid;this.renderer=renderer;this.canvas=canvas;this.simulation=simulation;this.storage=storage;this.mods=new ModCreator(storage);
    this.selected=SAND;this.size=4;this.shape='circle';this.tool='draw';this.category='Все';this.pointers=new Map();this.paused=false;this.visibleCount=60;
    try { const value=JSON.parse(storage.getItem('sandbox.favorites') || '[]'); this.favorites=new Set(Array.isArray(value)?value.filter(v=>typeof v==='string'):[]); } catch {this.favorites=new Set();}
    this.setupPalette();this.setupControls();this.setupScenes();this.setupMods();this.setupPointers();
    if(this.mods.error)this.toast(this.mods.error);
  }
  toast(text) {const el=$('#toast');el.textContent=text;el.classList.add('visible');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>el.classList.remove('visible'),3500);}
  setupPalette() {
    const nav=$('#categories');
    for(const tab of tabs) {const b=document.createElement('button');b.type='button';b.textContent=tab;b.dataset.tab=tab;b.addEventListener('click',()=>{this.category=tab;this.visibleCount=60;this.renderPalette();});nav.append(b);}
    $('#search').addEventListener('input',()=>{this.visibleCount=60;this.renderPalette();});
    this.renderPalette();
  }
  renderPalette() {
    for(const b of $('#categories').children)b.setAttribute('aria-pressed',String(b.dataset.tab===this.category));
    const active=elements.map(e=>({key:`r:${e.id}`,name:e.name,formula:e.formula||formulas[e.id]||'',category:categoryFor(e),color:`rgb(${e.color.join(',')})`,element:e}));
    const references=catalog.map(e=>{
      const element=linkedElement(e);
      return {key:`c:${e.id}`,name:e.name,formula:e.formula,category:referenceCategory(e),color:element?`rgb(${element.color.join(',')})`:e.color,...(element?{element}:{reference:e})};
    });
    const query=normalize($('#search').value), all=[...active,...references].filter(item=>
      (this.category==='Все'||(this.category==='Избранное'?this.favorites.has(item.key):item.category===this.category)) && (!query||normalize(`${item.name} ${item.formula}`).includes(query)));
    const list=$('#elements');list.replaceChildren();
    for(const item of all.slice(0,this.visibleCount)) {
      const card=document.createElement('div');card.className='element-card'+(item.reference?' reference':'')+(item.element && item.element.id===this.selected && this.tool==='draw'?' selected':'');
      const choose=document.createElement('button');choose.type='button';choose.className='choose';
      const swatch=document.createElement('span');swatch.className='swatch';swatch.style.background=item.color;
      const labels=document.createElement('span'), title=document.createElement('strong'),sub=document.createElement('small');title.textContent=item.name;sub.textContent=item.reference?'Только справка':item.formula||item.element.description;labels.append(title,sub);choose.append(swatch,labels);
      choose.addEventListener('click',()=>{if(item.reference)this.showReference(item.reference);else {this.selected=item.element.id;this.setTool('draw');this.renderPalette();}});
      const star=document.createElement('button');star.type='button';star.className='favorite';star.textContent=this.favorites.has(item.key)?'★':'☆';star.setAttribute('aria-label',`${this.favorites.has(item.key)?'Убрать из избранного':'Добавить в избранное'}: ${item.name}`);star.setAttribute('aria-pressed',String(this.favorites.has(item.key)));
      star.addEventListener('click',()=>{if(this.favorites.has(item.key))this.favorites.delete(item.key);else this.favorites.add(item.key);try{this.storage.setItem('sandbox.favorites',JSON.stringify([...this.favorites]));}catch{this.toast('Не удалось сохранить избранное');}this.renderPalette();});
      card.append(choose,star);list.append(card);
    }
    if(all.length>this.visibleCount) {const more=document.createElement('button');more.textContent=`Ещё (${all.length-this.visibleCount})`;more.addEventListener('click',()=>{this.visibleCount+=60;this.renderPalette();});list.append(more);}
    $('#palette-note').textContent=all.length ? `Найдено: ${all.length}. Карточки «Только справка» нельзя рисовать.` : 'Ничего не найдено. Измените поиск или категорию.';
  }
  showReference(e) {
    const fmt=(v,u='')=>v==null?'нет данных':`${v}${u}`;
    $('#details-title').textContent=`${e.name} · ${e.formula}`;
    $('#details-text').textContent=`${e.description} Состояние: ${fmt(e.state)}; плотность: ${fmt(e.density,' кг/м³')}; плавление: ${fmt(e.meltingPoint,' °C')}; кипение: ${fmt(e.boilingPoint,' °C')}; теплопроводность: ${fmt(e.thermalConductivity,' Вт/(м·К)')}; теплоёмкость: ${fmt(e.specificHeat,' Дж/(кг·К)')}; сопротивление: ${fmt(e.resistivity,' Ом·м')}; прочность: ${fmt(e.tensileStrength,' МПа')}; показатель преломления: ${fmt(e.refractiveIndex)}; горючесть: ${fmt(e.flammability)}. Это справочная запись, не доступная для рисования.`;
    $('#details-dialog').showModal();
  }
  setTool(tool) {this.tool=tool;for(const name of ['erase','pick','inspect','heat','shock','light']) $(`#${name}`).setAttribute('aria-pressed',String(name===tool));if(tool!=='inspect')$('#inspector').hidden=true;this.renderPalette();}
  setPaused(value) {this.paused=value;$('#pause').textContent=value?'▶ Пуск':'Ⅱ Пауза';$('#status').textContent=value?'● ПАУЗА':'● РАБОТАЕТ';}
  resetTransient() {this.simulation.acoustics.clear();this.simulation.optics.photons=[];this.simulation.machines.latched.fill(0);$('#inspector').hidden=true;}
  setupControls() {
    $('#brush').addEventListener('input',e=>{this.size=Number(e.target.value);$('#brush-value').textContent=e.target.value;});
    $('#shape').addEventListener('change',e=>this.shape=e.target.value);
    $('#time-scale').addEventListener('change',e=>this.simulation.setTimeScale(Number(e.target.value)));
    $('#view').addEventListener('change',e=>{this.renderer.mode=e.target.value;$('#scale').hidden=e.target.value!=='thermal';});
    $('#pause').addEventListener('click',()=>this.setPaused(!this.paused));
    $('#step').addEventListener('click',()=>{this.setPaused(true);this.simulation.step();this.renderer.render();});
    $('#clear').addEventListener('click',()=>{this.grid.clear();this.resetTransient();});
    for(const name of ['erase','pick','inspect','heat','shock','light']) $(`#${name}`).addEventListener('click',()=>this.setTool(this.tool===name?'draw':name));
    for(const b of document.querySelectorAll('[data-close]')) b.addEventListener('click',()=>document.getElementById(b.dataset.close).close());
  }
  setupScenes() {
    $('#scenes-open').addEventListener('click',()=>$('#scenes-dialog').showModal());
    for(const b of document.querySelectorAll('[data-preset]'))b.addEventListener('click',()=>{try{preset(this.grid,b.dataset.preset);this.resetTransient();this.setPaused(true);$('#scenes-dialog').close();this.toast('Сцена открыта на паузе');}catch(e){this.toast(e.message);}});
    for(let slot=1;slot<=3;slot++) {const row=document.createElement('div');row.className='slot';const label=document.createElement('span');label.textContent=`Слот ${slot}`;const buttons=document.createElement('div');const save=document.createElement('button');save.textContent='Сохранить';save.addEventListener('click',()=>{try{saveSlot(this.grid,slot,this.storage);this.toast(`Сцена сохранена: слот ${slot}`);}catch(e){this.toast(e.message);}});const load=document.createElement('button');load.textContent='Загрузить';load.addEventListener('click',()=>{try{loadSlot(this.grid,slot,this.storage);this.resetTransient();this.setPaused(true);$('#scenes-dialog').close();this.toast(`Загружен слот ${slot}`);}catch(e){this.toast(e.message);}});buttons.append(save,load);row.append(label,buttons);$('#slots').append(row);}
  }
  setupMods() {
    const dialog=$('#mod-dialog'), form=$('#mod-form'), message=$('#mod-message');
    const formData=()=>{const data=Object.fromEntries(new FormData(form));const state=data.structureState;delete data.structureState;data.state=state==='amorphous'?'solid':state;data.structure=state==='amorphous'?'amorphous':'crystalline';return data;};
    $('#mod-open').addEventListener('click',()=>{message.textContent='';dialog.showModal();});
    $('#json-mode').addEventListener('change',e=>{const json=e.target.checked;$('#mod-fields').hidden=json;$('#json-fields').hidden=!json;if(json && !$('#mod-json').value)$('#mod-json').value=JSON.stringify(formData(),null,2);});
    form.addEventListener('submit',e=>{e.preventDefault();try{const data=$('#json-mode').checked?JSON.parse($('#mod-json').value):formData();const added=this.mods.addMany(data);this.selected=added[0].id;this.category='Моды (Свои)';$('#search').value='';this.setTool('draw');this.renderPalette();message.textContent='';dialog.close();this.toast(`Добавлено элементов: ${added.length}`);}catch(err){message.textContent=err instanceof SyntaxError?'Некорректный JSON':err.message;}});
    $('#copy-json').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#mod-json').value);message.textContent='JSON скопирован';}catch{const text=$('#mod-json');text.focus();text.select();message.textContent='Выделите и скопируйте текст вручную';}});
    $('#export-mods').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(this.mods.mods.map(modToJSON),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='мои-элементы.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    $('#import-mods').addEventListener('click',()=>$('#mod-file').click());
    $('#mod-file').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>1024*1024)throw new Error('Файл превышает 1 МБ');const added=this.mods.addMany(JSON.parse(await file.text()));this.selected=added[0].id;this.category='Моды (Свои)';$('#search').value='';this.setTool('draw');this.renderPalette();dialog.close();this.toast(`Импортировано: ${added.length}`);}catch(err){message.textContent=err instanceof SyntaxError?'Некорректный JSON':err.message;}finally{e.target.value='';}});
  }
  point(event) {const rect=this.canvas.getBoundingClientRect();return {x:Math.floor((event.clientX-rect.left)*this.grid.width/rect.width),y:Math.floor((event.clientY-rect.top)*this.grid.height/rect.height)};}
  inspect(point) {
    if(!this.grid.inBounds(point.x,point.y))return;const i=point.y*this.grid.width+point.x,e=getElement(this.grid.elements[i]);
    const density=this.grid.mass[i]/(0.001**3);const formula=e.formula||formulas[e.id]||'нет данных';
    const el=$('#inspector');el.textContent=`${e.name} · ${formula}\nТемпература: ${this.grid.temperature[i].toFixed(1)} °C · Давление: ${(this.grid.pressure[i]/1000).toFixed(2)} кПа (избыточное)\nПлотность клетки: ${density.toFixed(2)} кг/м³ · Состояние: ${stateNames[e.state]||'неизвестно'}\n${e.description}. Данные модели приблизительны.`;el.style.whiteSpace='pre-line';el.hidden=false;
  }
  setupPointers() {
    this.canvas.addEventListener('pointerdown',event=>{event.preventDefault();this.canvas.setPointerCapture(event.pointerId);const p=this.point(event);this.pointers.set(event.pointerId,p);this.stroke(p,p);});
    this.canvas.addEventListener('pointermove',event=>{if(!this.pointers.has(event.pointerId))return;event.preventDefault();const p=this.point(event);this.stroke(this.pointers.get(event.pointerId),p);this.pointers.set(event.pointerId,p);});
    for(const t of ['pointerup','pointercancel','lostpointercapture'])this.canvas.addEventListener(t,e=>this.pointers.delete(e.pointerId));
  }
  stroke(from,to) {
    if(!this.grid.inBounds(to.x,to.y))return;
    if(this.tool==='inspect'){this.inspect(to);return;}
    if(this.tool==='pick'){this.selected=this.grid.elements[to.y*this.grid.width+to.x];this.setTool('draw');this.toast(`Выбрано: ${getElement(this.selected).name}`);return;}
    if(this.tool==='shock'){this.simulation.acoustics.impulse(to.x,to.y,2e6);return;}
    if(this.tool==='light'){this.simulation.optics.emit(to.x,to.y);return;}
    const steps=Math.max(Math.abs(to.x-from.x),Math.abs(to.y-from.y),1),start=-Math.floor((this.size-1)/2),end=start+this.size-1,center=(start+end)/2;
    for(let n=0;n<=steps;n++){const x=Math.round(from.x+(to.x-from.x)*n/steps),y=Math.round(from.y+(to.y-from.y)*n/steps);
      for(let dy=start;dy<=end;dy++)for(let dx=start;dx<=end;dx++){
        if(this.shape==='circle' && (dx-center)**2+(dy-center)**2>(this.size/2)**2)continue;
        if(this.shape==='frame' && dx!==start&&dx!==end&&dy!==start&&dy!==end)continue;
        const px=x+dx,py=y+dy;if(!this.grid.inBounds(px,py))continue;
        if(this.tool==='heat'){const i=py*this.grid.width+px;addEnergy(this.grid,i,this.grid.mass[i]*getElement(this.grid.elements[i]).heatCapacity*50);}
        else this.grid.set(px,py,this.tool==='erase'?AIR:this.selected);
      }
    }
  }
}
