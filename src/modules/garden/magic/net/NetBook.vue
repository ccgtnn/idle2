<script setup lang="ts">
import {computed,nextTick,ref,watch,onMounted} from 'vue'
import {attractors} from './album'
import {art,wingArt} from '../assets'
import {visitors,nextWing} from '../traps'
import {banks,resources,limit} from '../catalog'
import {recipes} from '../formula'
import {species,firstRecipe,wingNames} from '../rare'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {cast,closeNet,startNet} from './rules'
import {price,hits,rounds,mastered,total,yieldOf,grade,pattern,type Session} from './flight'
import NetField from './NetField.vue'
const p=defineProps<{s:Grove,act:Action,side:number,paused:boolean}>()
const emit=defineEmits<{back:[],switch:[side:number],brew:[id:number],plant:[i:number]}>()
const wrap=ref<HTMLElement>()
const run=computed(()=>p.s.net.run)
const album=ref<HTMLDetailsElement>()
const elsewhere=computed(()=>visitors(p.s,1-p.side))
async function pick(e:number){
 if(!pool.value.includes(e))emit('switch',1-p.side)
 await nextTick()
 preferred.value=e
 if(album.value)album.value.open=false
 resetView()
}
const pool=computed(()=>[...new Set(visitors(p.s,p.side))])
const preferred=ref(nextWing(p.s,p.side))
const wing=computed(()=>pool.value.includes(preferred.value)?preferred.value:pool.value[0]??-1)
const bait=ref(0),slow=ref(matchMedia('(prefers-reduced-motion: reduce)').matches),confirm=ref(false)
const choice=computed(()=>price(wing.value,bait.value))
const choices=computed(()=>['Лёгкая','Душистая'].map((name,j)=>({name,...price(wing.value,j)})))
const stars=(n:number)=>'★'.repeat(n)+'☆'.repeat(rounds-n)
const training=ref<Session|null>(null)
const current=computed(()=>run.value??training.value)
const last=computed(()=>current.value?.marks.at(-1))
const completed=computed(()=>p.s.net.best.filter(n=>n===rounds).length)
const finished=computed(()=>current.value?.marks.length===rounds)
const recipe=(e:number)=>firstRecipe(e)
function resetView(){
 nextTick(()=>{
  const root=wrap.value
  if(!root)return
  const book=root.closest('.book')
  if(book)book.scrollTop=0
  if(innerWidth<=760&&root.getBoundingClientRect().top<0)root.scrollIntoView({block:'start'})
 })
}
onMounted(()=>{if(run.value)emit('switch',run.value.side)})
watch([current,finished],resetView)
watch(()=>p.side,()=>{preferred.value=nextWing(p.s,p.side)})
watch(wing,e=>{
 if(e<0)return
 const first=price(e,0)
 bait.value=p.s.materials[first.item]>=first.amount?0:1
},{immediate:true})
function begin(test:boolean){
 if(test)training.value={wing:wing.value,side:p.side,bait:bait.value,marks:[]}
 else p.act(()=>startNet(p.s,p.side,wing.value,bait.value),'')
}
function strike(session:Session,index:number,ms:number){
 if(p.paused||confirm.value)return
 if(training.value){
  if(session===training.value&&index===session.marks.length)session.marks.push(grade(pattern(session.wing,session.bait,index),ms))
  return
 }
 p.act(()=>cast(p.s,session,index,ms),'','Нет места для улова. Освободи запас в лаборатории.')
}
function end(){
 const r=current.value
 if(!r)return
 preferred.value=r.wing
 if(training.value)training.value=null
 else p.act(()=>closeNet(p.s,r),'')
 confirm.value=false
}
function brew(e:number){end();emit('brew',recipe(e))}
function leave(){if(finished.value)end();emit('back')}
</script>
<template>
 <section class="net" ref="wrap">
  <div class="book-title"><button aria-label="Назад к ловушкам" @click="leave">‹</button><h2>Ловля на лету</h2><span></span></div>
  <template v-if="current">
   <div class="line-item focus">
    <img :src="wingArt(current.wing)" alt="">
    <span><b>{{wingNames[current.wing]}}</b><small>{{training?'Тренировка':banks[current.side]}} · {{current.bait?'Душистая':'Лёгкая'}}</small></span>
    <div class="marks"><i v-for="j in rounds" :key="j" :class="{hit:current.marks[j-1]>0,miss:current.marks[j-1]===0}">{{['×','✓','★'][current.marks[j-1]]??j}}</i></div>
   </div>
   <template v-if="!finished">
    <NetField :key="current.marks.length" :r="current" :attempt="current.marks.length" :slow="slow" :paused="paused||confirm" @cast="strike"/>
    <div class="result" role="status">{{last===undefined?'Нажми, когда точка на бабочке войдёт в кольцо.':last===0?'Мимо. Дождись следующего пролёта.':(last===2?'Точно в центр!':'Поймано!')+'  +'+yieldOf(current.bait,last)}} <b v-if="last!==undefined">Всего · {{total(current)}}</b></div>
    <button class="pace" :aria-pressed="slow" @click="slow=!slow">{{slow?'✓ ':''}}Замедлить полёт</button>
    <p class="gloss">Бабочка возвращается, пока ты не сделаешь взмах. Подойдут нажатие на поле, кнопка или пробел на выбранной кнопке.</p>
    <p class="hint">{{training?'Тренировка не расходует приманку и не даёт улов.':'Улов сразу попадает в лабораторию. Между взмахами можно выйти и вернуться без новой приманки.'}}</p>
    <button v-if="!confirm" class="text-btn" @click="training?end():confirm=true">{{training?'Завершить тренировку':'Отказаться от оставшихся попыток'}}</button>
    <div v-else class="stop"><p class="hint">Улов останется у тебя. Приманка не вернётся.</p><button class="secondary" @click="confirm=false">Продолжить</button><button class="secondary" @click="end">Завершить ловлю</button></div>
   </template>
   <template v-else>
    <div class="reward">
     <div class="garden-landscape"></div>
     <img :src="wingArt(current.wing)" alt="">
     <strong>{{training?'Тренировка':'В лабораторию'}} · {{total(current)}}</strong>
     <b>{{stars(hits(current))}}</b>
     <small>Попаданий · {{hits(current)}} из 3</small>
    </div>
    <p class="hint" v-if="training">Тренировка завершена. Улов и результат не записаны.</p>
    <p class="hint" v-else-if="mastered(s.net.best,current.wing)">Вид освоен. Время новых полётов этого вида в обеих автоматических ловушках сокращено на 20%.</p>
    <p class="hint" v-else>Поймай три бабочки за одну серию, чтобы сократить время полёта этого вида на 20%.</p>
    <button v-if="!training&&total(current)" class="primary wide" @click="brew(current.wing)">К рецепту · {{recipes[recipe(current.wing)].name}}</button>
    <button class="secondary wide" @click="end">Выбрать приманку</button>
   </template>
  </template>
  <template v-else>
   <div class="seg"><button v-for="(name,i) in banks" :key="i" :aria-pressed="side===i" @click="emit('switch',i)">{{name}}</button></div>
   <template v-if="wing>=0">
    <div class="line-item focus">
     <img :src="wingArt(wing)" alt=""><span><b>{{wingNames[wing]}}</b><small>{{species(wing)?'Двойная варка · ':''}}В запасе · {{s.wings[wing]}}</small></span>
     <strong>{{stars(s.net.best[wing])}}</strong>
    </div>
    <div class="flock">
     <button v-for="e of pool" :key="e" :aria-pressed="wing===e" :aria-label="'Ловить · '+wingNames[e]" @click="preferred=e">
      <img :src="wingArt(e)" alt=""><small v-if="mastered(s.net.best,e)">★</small>
     </button>
    </div>
    <h3>Приманка на три взмаха</h3>
    <div class="baits">
     <button v-for="(c,j) in choices" :key="j" :aria-label="c.name" :aria-pressed="bait===j" @click="bait=j">
      <img :src="art('plant',c.item*4)" alt=""><b>{{c.name}}</b>
      <small>{{j?'В центре улов ×2, полёт быстрее':'Большое кольцо, плавный полёт'}}</small>
      <small :class="{missing:s.materials[c.item]<c.amount}">{{resources[c.item]}} · {{s.materials[c.item]}}/{{c.amount}}</small>
     </button>
    </div>
    <button class="primary wide" :disabled="s.materials[choice.item]<choice.amount||s.wings[wing]>=limit" @click="begin(false)">Начать · {{resources[choice.item]}} ×{{choice.amount}}</button>
    <button class="secondary wide" @click="begin(true)">Тренировка без расхода</button>
    <p class="hint">Три попадания за серию сокращают время следующих автоматических полётов этого вида на 20%. Приманка расходуется при старте.</p>
   </template>
   <template v-else>
    <p class="hint">Здесь пока нет растений. Посади росток или выбери другую поляну.</p>
    <button class="secondary wide" @click="emit('plant',side?6:4)">К посадке</button>
   </template>
   <details ref="album">
    <summary>Альбом · Освоено {{completed}} из {{s.net.best.length}}</summary>
    <div class="line-item" v-for="(n,e) of s.net.best" :key="e">
     <img :src="wingArt(e)" :class="{dim:!s.caught[e]}" alt="">
     <span><b>{{wingNames[e]}}</b>
      <small v-if="mastered(s.net.best,e)" class="master">Время полёта −20%</small>
      <small v-for="hint in attractors(e)" :key="hint">{{hint}}</small>
     </span>
     <div class="pick"><strong>{{stars(n)}}</strong>
      <button v-if="pool.includes(e)||elsewhere.includes(e)" class="secondary" :aria-label="'Выбрать · '+wingNames[e]" @click="pick(e)">{{pool.includes(e)?'Выбрать':side?'Слева':'Справа'}}</button>
     </div>
    </div>
   </details>
  </template>
 </section>
</template>
<style scoped src="./net.css"></style>
