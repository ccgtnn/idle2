<script setup lang="ts">
import ExperimentBook from './experiments/ExperimentBook.vue'
import SkyBook from './sky/SkyBook.vue'
import CareBook from './care/CareBook.vue'
import NetBook from './net/NetBook.vue'
import WingBook from './wings/WingBook.vue'
import {substitutes} from './rare'
import {computed,ref,nextTick,reactive,onMounted,onUnmounted} from 'vue'
import {useGrove} from './useGrove'
import {art} from './assets'
import {compost} from './supplies'
import {bank,resources,sum} from './catalog'
import {gatherAll,swap} from './grove'
import {element} from './traits'
import {visitors} from './traps'
import {possible} from './lab'
import JournalLink from './JournalLink.vue'
import JournalBook from './JournalBook.vue'
import MagicStage from './MagicStage.vue'
import HuntBook from './HuntBook.vue'
import {legends} from './legends'
import TrapBook from './TrapBook.vue'
import JourneyBook from './journey/JourneyBook.vue'
import TrialBook from './trial/TrialBook.vue'
import LabBook from './LabBook.vue'
import RankBook from './RankBook.vue'
import PlantBook from './PlantBook.vue'
const props=defineProps<{hosted?:boolean}>()
const emit=defineEmits<{classic:[]}>()
const {s,act,notify,status,message,download,load,error}=useGrove({reactive,ref,onMounted,onUnmounted},!!props.hosted)
const careFrom=ref(0),skyPath=ref(0)
function care(){careFrom.value=tab.value;show(10)}
const wingFrom=ref(0)
function wings(){wingFrom.value=tab.value;show(8)}
const prior=ref(0),preferred=ref(0)
const i=ref(4),moving=ref(false),side=ref(0),tab=ref(0),recipe=ref(0),bag=ref(false),menu=ref(false),stock=ref(false)
const panel=ref<HTMLElement>(),book=ref<HTMLElement>(),world=ref<HTMLElement>()
const tabs=['Растения','Ловушки','Алхимия','Атлас']
const icons=[art('plant',0),art('wing',2),art('bottle',3),art('plant',5)]
const activeElement=computed(()=>{const p=s.beds[i.value];return p?element(p):0})
function show(k:number,scroll=true){
 if(k===3)atlasPane.value=0
 if(k===4&&tab.value!==4)prior.value=tab.value
 tab.value=k;moving.value=false
 nextTick(()=>{
  if(book.value)book.value.scrollTop=0
  if((k===6||k===7||k===8||k===9||k===10||k===11||k===12)&&innerWidth<=760){
   book.value?.scrollIntoView({block:'start'})
   return
  }
  if(scroll&&innerWidth<=760&&panel.value&&(panel.value.getBoundingClientRect().top>innerHeight*.52||panel.value.getBoundingClientRect().top<0))
   panel.value.scrollIntoView({block:'start'})
 })
}
const huntIndex=ref(-1),atlasPane=ref(0)
function hunt(){
 if(huntIndex.value<0){
  const partial=s.hunts.findIndex(h=>h.path.length)
  const host=legends.findIndex(v=>s.beds.some(f=>f?.mutation===v.host))
  huntIndex.value=partial>=0?partial:Math.max(0,host)
 }
 show(5)
}
function trap(b:number){side.value=b;show(1)}
const sample=ref<{id:number,grade:number,stock:boolean,slot?:number}>({id:0,grade:0,stock:false})
const shelf=ref(-1),draftPair=ref(0)
function testMix(slot:number){
 shelf.value=slot
 sample.value={id:0,grade:0,stock:false,slot}
 show(6)
}
function trial(id:number,grade:number,stock:boolean){
 sample.value={id,grade,stock}
 show(6)
}
function lab(k:number,inventory=false){recipe.value=k;bag.value=inventory;show(2)}
function nav(k:number){
 if(k===1)return trap(bank(i.value))
 if(k===2){
  const n=s.brews.findIndex((_,r)=>possible(s,r)||substitutes(s,r).some(k=>possible(s,r,k)))
  return lab(possible(s,activeElement.value)||n<0?activeElement.value:n)
 }
 show(k)
}
function choose(k:number,bloom=0){
 if(moving.value&&!act(()=>swap(s,i.value,k),'Перемещено.','Выбери другое открытое место.'))return
 preferred.value=bloom
 i.value=k
 show(0)
}
function move(){
 moving.value=!moving.value
 if(moving.value)world.value?.scrollIntoView({block:'start'})
}
function gather(){
 const before=sum(s.materials)
 if(act(()=>gatherAll(s),'Сбор завершён.'))notify('Собрано ингредиентов · '+(sum(s.materials)-before))
}
function supplies(id:number){
 if(act(()=>compost(s,id),'Субстрат +2 · '+resources[id]+' −1'))stock.value=false
}
async function readFile(e:Event){
 if(await load(e)){draftPair.value=0;huntIndex.value=-1;preferred.value=0;i.value=4;side.value=0;menu.value=false;show(0,false)}
}
const guide=computed(()=>{
 if(!s.known.some((v,k)=>v&&k%4))return 'Выбери растение и его стихию. К нему прилетит особая бабочка.'
 if(!s.caught.slice(1).some(Boolean))return 'Дождись первой стихийной бабочки. Над ловушкой видно, сколько в ней места.'
 if(!sum(s.wings.slice(1))&&!sum(s.brews.slice(1))&&!s.job)return 'Забери улов из клетки с бабочкой, чтобы открыть рецепт.'
 if(!sum(s.brews.slice(1))&&!s.job)return 'В лаборатории выбери флакон со звёздочкой и приготовь настой.'
 if(s.job)return 'Настоев в работе · '+(1+s.queue.length)+' из 5. Очередь продолжит варку, даже если закрыть сад.'
 if(!s.beds.some(p=>p?.path)&&s.bottles.slice(5).some(Boolean))return 'Выбери растение той же стихии. Флакон можно потратить на вторую развилку или полив.'
 return ''
})
</script>
<template>
 <main class="magic app-shell" @keydown.esc="menu=false;stock=false">
  <header>
   <div class="crest"><img :src="art('wing',2)" alt=""><div><h1>Сад Фелларии</h1><small>Алхимическая поляна · V0.23.0</small></div></div>
   <div class="head-tools"><button class="supply" aria-label="Субстрат" @click="stock=true"><img :src="art('plant',15)" alt=""><span>Субстрат</span> {{s.supply}} <b>+</b></button><button class="menu-toggle" aria-label="Меню" @click="menu=true;error=''">☰</button></div>
  </header>
  <div class="warning" v-if="status!=='saved'&&status!=='ready'">{{status==='protected'?'Неизвестное сохранение защищено. Импортируй исправную копию.':status==='conflict'?'Другая вкладка изменила сад. Экспортируй копию или перезагрузи игру.':'Нет доступа к хранилищу. Сохрани сад через экспорт.'}}</div>
  <div class="play-area">
   <section ref="world">
    <MagicStage :act="act" @sky="show(11)" :s="s" :chosen="i" :active="tab===0||tab===10" :moving="moving" @choose="choose" @trap="trap" @gather="gather"/>
    <div class="supplies"><div v-for="(r,k) in resources" :key="k" :title="r"><img :src="art('plant',k*4)" alt=""><strong>{{s.materials[k]}}</strong><small>{{r}}</small></div></div>
   </section>
   <section class="workbench" ref="panel">
    <JournalLink :s="s" :opened="tab===4" @toggle="show(tab===4?prior:4)"/>
    <nav><button v-for="(name,k) in tabs" :aria-label="name" :key="k" :aria-pressed="tab===k||tab===10&&k===careFrom||k===1&&(tab===5||tab===9||tab===11||tab===10&&careFrom===11)||k===2&&(tab===6||tab===7||tab===12)||tab===8&&k===(wingFrom===7?2:0)" @click="nav(k)">
     <img :src="icons[k]" alt="">{{name}}<small v-if="k===1&&s.cages.some(c=>c.catches.length)">{{s.cages.reduce((n,c)=>n+c.catches.length,0)}}</small><small v-if="k===2&&sum(s.bottles)">{{sum(s.bottles)}}</small>
    </button></nav>
    <section class="book" ref="book">
     <JournalBook v-if="tab===4" :s="s" :act="act" @plant="choose" @trap="trap" @lab="lab" @close="show(0,false);world?.scrollIntoView({block:'start'})"/>
     <WingBook v-if="tab===8" :s="s" :i="i" :act="act" @pick="choose" @back="show(wingFrom)" @trap="trap" @brew="lab" @journey="show(7)"/>
     <SkyBook v-if="tab===11" :s="s" :side="side" :act="act" @plant="choose" @brew="lab" @back="trap(side)" @care="(slot,path)=>{i=slot;skyPath=path;care()}"/>
     <CareBook :direction="careFrom===11?skyPath:0" v-if="tab===10" :s="s" :i="i" :act="act" :recipe="careFrom===2?recipe:-1" @select="i=$event" @back="show(careFrom)" @plant="choose" @brew="lab" @trap="trap" @net="side=$event;show(9)"/>
     <PlantBook @care="care" @wings="wings" v-if="tab===0" :preferred="preferred" @focus="preferred=$event" :s="s" :i="i" :act="act" :moving="moving" @pick="choose" @move="move" @trap="trap" @brew="lab" @water="lab(activeElement,true)" @supply="stock=true" @bloom="show(0,false);world?.scrollIntoView({block:'start'})"/>
     <HuntBook v-if="tab===5" :s="s" :act="act" :k="huntIndex" @select="huntIndex=$event" @back="show(1)" @brew="lab" @secrets="show(3);atlasPane=3"/>
     <NetBook v-if="tab===9" :s="s" :act="act" :side="side" :paused="menu||stock" @switch="side=$event" @back="trap(side)" @brew="lab" @plant="choose"/>
     <TrapBook @sky="show(11)" @net="show(9)" v-if="tab===1" @hunt="hunt" :s="s" :side="side" :act="act" @switch="side=$event" @brew="lab"/>
     <ExperimentBook :draft="draftPair" @remember="draftPair=$event" v-if="tab===12" :s="s" :act="act" :i="i" :initial="shelf" @back="show(2)" @trial="testMix" @trap="trap" @journey="show(7)"/>
     <TrialBook v-if="tab===6" :s="s" :act="act" v-bind="sample" @back="show(sample.slot===undefined?2:12)"/>
     <JourneyBook @wings="wings" v-if="tab===7" :s="s" :act="act" @back="show(2)"/>
     <LabBook @experiments="shelf=-1;show(12)" @care="care" @journey="show(7)" v-if="tab===2" @trial="trial" :s="s" :e="recipe" :i="i" :bag="bag" :act="act" @recipe="recipe=$event" @bag="bag=$event" @rank="show(3)" @back="show(0)" @trap="trap(visitors(s,bank(i)).includes(recipe)?bank(i):1-bank(i))"/>
     <RankBook @sky="show(11)" v-if="tab===3" :initial="atlasPane" @hunt="hunt" @pick="choose" :s="s" @brew="lab"/>
    </section>
   </section>
  </div>
  <aside class="toast" role="status" v-if="message">{{message}}</aside>
  <div v-if="stock||menu" class="overlay" @click.self="stock=false;menu=false">
   <section class="menu-panel" role="dialog" aria-modal="true">
    <div class="menu-heading"><h2>{{stock?'Субстрат':'Меню сада'}}</h2><button aria-label="Закрыть" @click="menu=false;stock=false">×</button></div>
    <template v-if="stock">
     <p class="hint">В запасе {{s.supply}}. Субстрат нужен для посадки, эволюции и расширения. Выбери один ингредиент для переработки. За 1 ед. получишь 2 порции субстрата.</p>
     <div class="compost">
      <button class="secondary" v-for="(name,id) in resources" :key="name" :disabled="!s.materials[id]" @click="supplies(id)">
       <img :src="art('plant',id*4)" alt="">{{name}} · {{s.materials[id]}}
      </button>
     </div>
    </template>
    <template v-else>
     <p class="hint">{{guide||'Развивай растения и собирай бабочек для новых рецептов. Обмен растениями между полянами меняет состав улова.'}}</p>
     <button class="primary wide" @click="download">Экспорт алхимического сада</button>
     <label class="secondary file-label">Импорт алхимического сада<input type="file" accept=".json,application/json" @change="readFile"></label>
     <p class="subtle">Импорт заменит текущий сад. Сначала экспортируй копию.</p>
     <p class="hint missing" v-if="error">{{error}}</p>
     <a v-if="hosted" class="secondary wide garden-exit" href="./index.html?view=surroundings">← В Окрестности</a>
     <button v-else class="secondary wide" @click="emit('classic')">Цветочная аллея · V0.1.1</button>
     <p v-if="!hosted" class="subtle">Аллея хранится отдельно. Сохранения V0.1.0 и V0.1.1 загружаются в меню аллеи.</p>
     <button class="text-btn" @click="menu=false">Вернуться в сад</button>
    </template>
   </section>
  </div>
 </main>
</template>
