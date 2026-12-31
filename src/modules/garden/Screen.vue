<script setup lang="ts">
import {ref,computed,reactive,onMounted,onUnmounted} from 'vue'
import {browserSlot,downloadSnapshot} from '../../core/browser-snapshot'
import {browserTime} from '../../core/browser-time'
import {initial,advance,count,at as itemAt,plant,buySeed,water,harvest,harvestAll,startCross,claimCross,placeDecor,remove,move,expand} from './index'
import {unlocked,label,ornaments,decorIndex,decorAllowed,decorSlots} from './catalog'
import {decode,encode,saveKey} from './save'
import GardenStage from './GardenStage.vue'
import PlotPanel from './PlotPanel.vue'
import PlantPanel from './PlantPanel.vue'
import CrossPanel from './CrossPanel.vue'
import AlbumPanel from './AlbumPanel.vue'
import DecorPanel from './DecorPanel.vue'
import ExhibitionsPanel from './ExhibitionsPanel.vue'
import {claimExhibition} from './exhibitions'
const emit=defineEmits<{return:[]}>()
const slot=browserSlot(saveKey)
const raw=slot.read(),loaded=raw?decode(raw):null
if(raw&&!loaded)slot.protect()
const s=reactive(loaded??initial(browserTime()))
const status=ref(slot.status())
const tabs=[{id:'garden',label:'Сад',icon:'❀'},{id:'plant',label:'Посадка',icon:'♧'},{id:'cross',label:'Селекция',icon:'✣'},{id:'album',label:'Гербарий',icon:'▤'},{id:'decor',label:'Декор',icon:'◇'},{id:'shows',label:'Выставки',icon:'♜'}] as const
type Tab=typeof tabs[number]['id']
const tab=ref<Tab>('garden'),selected=ref<number|null>(null),moving=ref<number|null>(null)
const seed=ref<number|null>(null),decor=ref<number|null>(null),view=ref(false),menu=ref(false),message=ref('')
const empty=computed(()=>selected.value!==null&&unlocked(s.capacity,selected.value)&&s.cells[selected.value]===null)
const emptyDecor=computed(()=>selected.value!==null&&decorIndex(selected.value)>=0&&!itemAt(s,selected.value))
const movingDecor=computed(()=>moving.value!==null&&decorIndex(moving.value)>=0)
const decorMode=computed(()=>tab.value==='decor'||movingDecor.value)
const decorChoice=computed(()=>movingDecor.value?decorSlots[decorIndex(moving.value!)].decor:decor.value)
function save(recover=false){status.value=slot.write(encode(s),recover)}
function pulse(){if(advance(s,browserTime()))save()}
function action(fn:()=>boolean,ok:string,no='Сейчас это действие недоступно.'){
 const discovered=advance(s,browserTime()),success=fn()
 if(success||discovered)save()
 message.value=success?ok:no
 return success
}
function switchTab(t:Tab){
 tab.value=t;moving.value=null;seed.value=null;decor.value=null;message.value='';view.value=false
 if(t==='garden'||t==='shows'||t==='album'||(t==='decor'&&!emptyDecor.value)||(t==='plant'&&!empty.value))selected.value=null
}
function chooseSeed(id:number){
 seed.value=id
 if(empty.value&&selected.value!==null){
  if(action(()=>plant(s,selected.value!,id),label(id)+' посажен.'))seed.value=null
 }else message.value='Выбери свободную клумбу.'
}
function chooseDecor(id:number){
 decor.value=id
 if(emptyDecor.value&&selected.value!==null&&decorAllowed(selected.value,id)){
  if(action(()=>placeDecor(s,selected.value!,id),ornaments[id].name+' установлено.'))decor.value=null
 }else message.value='Выбери подсвеченную площадку аллеи.'
}
function select(i:number){
 if(view.value)return
 const zone=decorIndex(i)>=0
 if(!zone&&!unlocked(s.capacity,i)){
  if(moving.value!==null||decorMode.value){message.value='Это закрытая клумба.';return}
  switchTab('garden');message.value='Расширь поляну, чтобы открыть эти места.';return
 }
 if(moving.value!==null){
  if(action(()=>move(s,moving.value!,i),'Перемещено.','Выбери свободное подходящее место.')){moving.value=null;selected.value=i}
  return
 }
 const f=itemAt(s,i)
 if(tab.value==='decor'&&!zone){message.value='На клумбах растут цветы. Выбери площадку аллеи.';return}
 selected.value=i
 if(!f){
  if(zone){tab.value='decor';seed.value=null;if(decor.value!==null)chooseDecor(decor.value);else message.value='Выбери украшение для площадки.'}
  else {tab.value='plant';decor.value=null;if(seed.value!==null)chooseSeed(seed.value);else message.value='Выбери цветок для этой клумбы.'}
 }else {tab.value='garden';seed.value=null;decor.value=null;message.value=''}
}
const exportSave=()=>downloadSnapshot(encode(s),'Fellaria-Garden-Save.json')
async function importSave(e:Event){
 const input=e.target as HTMLInputElement,file=input.files?.[0];input.value=''
 if(!file)return
 if(file.size>100000){message.value='Файл слишком большой.';return}
 try{
  const value=decode(await file.text())
  if(!value){message.value='Сохранение сада повреждено или имеет неизвестную версию.';return}
  if(status.value==='conflict'){message.value='Сад открыт в другой вкладке. Перезагрузи игру перед импортом.';return}
  Object.assign(s,value);advance(s,browserTime());save(true);switchTab('garden');menu.value=false;message.value='Сад восстановлен.'
 }catch{message.value='Не удалось открыть файл.'}
}
let timer:ReturnType<typeof setInterval>|undefined,stop:(()=>void)|undefined
onMounted(()=>{
 pulse();save()
 timer=setInterval(pulse,1000)
 stop=slot.listen(()=>{pulse();save()},v=>{status.value=v})
})
onUnmounted(()=>{if(timer!==undefined)clearInterval(timer);stop?.()})
function claim(){
 if(action(()=>claimCross(s),'Семена нового сорта в запасе.')){switchTab('plant');message.value='Семена нового сорта в запасе.'}
}
const at=()=>selected.value!
</script>
<template>
 <main class="app-shell">
  <header class="topbar">
   <div class="brand"><span class="brand-ornament" aria-hidden="true">❀</span><div><h1>Сад Фелларии</h1><span>V0.1.1 · Цветочная аллея</span></div></div>
   <div class="top-actions"><div class="wallet" aria-label="Монеты"><span>◈</span><strong>{{s.coins.toLocaleString('ru-RU')}}</strong></div><button class="menu-toggle" aria-label="Меню" @click="menu=!menu">☰</button></div>
  </header>
  <div v-if="status==='protected'||status==='conflict'||status==='unavailable'" class="warning">{{status==='protected'?'Старая копия защищена. Импортируй исправное сохранение.':status==='conflict'?'Сад изменён в другой вкладке. Экспортируй прогресс или перезагрузи.':'Хранилище недоступно. Экспортируй прогресс через меню.'}}</div>
  <div class="workspace">
   <section class="garden-view" aria-label="Поляна">
    <GardenStage :s="s" :selected="selected" :moving="moving" :view="view"  :placing="seed!==null||(!movingDecor&&moving!==null)" :decor-mode="decorMode" :decor-choice="decorChoice" @select="select" @view="view=!view"/>
    <div class="garden-caption"><span>✿ <b>{{count(s)}}</b> / 40 сортов</span><button class="text-btn" aria-label="Собрать всё" @click="switchTab('garden');action(()=>harvestAll(s)>0,'Семена собраны.','Пока нечего собирать.')">✦ Собрать всё</button></div>
   </section>
   <section class="control-panel" aria-label="Управление садом">
    <nav class="tabs" aria-label="Разделы"><button v-for="t in tabs" :key="t.id" :aria-pressed="tab===t.id" @click="switchTab(t.id)"><span aria-hidden="true">{{t.icon}}</span>{{t.label}}</button></nav>
    <div v-if="message" class="notice" role="status">{{message}}<button aria-label="Закрыть уведомление" @click="message=''">×</button></div>
    <div class="control-content">
     <PlotPanel v-if="tab==='garden'" :s="s" :selected="selected" :moving="moving" @water="action(()=>water(s,at()),'Цветок полит.')" @harvest="action(()=>harvest(s,at()),'Семена собраны.')" @collect="action(()=>harvestAll(s)>0,'Семена собраны.')" @expand="action(()=>expand(s),'Поляна расширена.')" @move="moving=selected" @remove="action(()=>remove(s,at()),'Предмет возвращён в запас.');selected=null" @cross="switchTab('cross')" @plant="switchTab('plant')" @decor="switchTab('decor')" @cancel="moving=null"/>
     <PlantPanel v-else-if="tab==='plant'" :s="s" :chosen="seed" :has-plot="empty" @choose="chooseSeed" @buy="id=>action(()=>buySeed(s,id),'Семена куплены.')"/>
     <CrossPanel v-else-if="tab==='cross'" :s="s" :selected="selected" @start="(a,b)=>action(()=>startCross(s,a,b),'Селекция началась.')" @claim="claim"/>
     <AlbumPanel v-else-if="tab==='album'" :s="s"/>
     <DecorPanel v-else-if="tab==='decor'" :s="s" :chosen="decor" :has-place="emptyDecor" @choose="chooseDecor"/>
     <ExhibitionsPanel v-else :s="s" @claim="id=>action(()=>claimExhibition(s,id),'Награда за выставку получена.')"/>
    </div>
   </section>
  </div>
  <div v-if="menu" class="overlay" @click.self="menu=false">
   <section class="menu-panel" role="dialog" aria-label="Меню сада"><div class="menu-heading"><h2>Меню сада</h2><button aria-label="Закрыть меню" @click="menu=false">×</button></div><p v-if="message" class="hint" role="status">{{message}}</p><p class="hint">Цветы растут даже при закрытой игре. Сад имеет отдельное сохранение.</p><button class="primary wide" @click="exportSave">Экспорт сада</button><label class="secondary file-label">Импорт сада<input type="file" accept=".json,application/json" @change="importSave"/></label><p class="subtle">Импорт заменит текущий сад. Сначала сохрани копию.</p><button class="secondary wide" @click="menu=false">Вернуться в сад</button><button class="primary wide" v-on:click="emit('return')">В алхимический сад</button></section>
  </div>
 </main>
</template>
