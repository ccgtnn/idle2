<script setup lang="ts">
import {computed,ref,onUnmounted} from 'vue'
import {heroes,pool,type Hero} from '../../modules/summon'
import {roster,maxStars,stats,cap,ceiling,starLabel,starColor} from '../../modules/heroes'
import {factions} from './album'
import Album from './Album.vue'
import {portrait} from './album'
import {plan} from './training'
import {catalog,icon,type Item} from '../../modules/inventory/wallet'
import type {Progress} from './session'
import type {Game} from './settle'
const props=defineProps<{game:Game,progress:Progress,focus?:Hero}>()
const emit=defineEmits<{altar:[],busy:[value:boolean]}>()
const book=computed(()=>props.game.party?.book)
const owned=computed(()=>heroes.filter(h=>book.value?.[h]))
const selected=ref<Hero>(props.focus??owned.value[0]??'cel')
const filter=ref('Все'),query=ref('')
const cards=computed(()=>{
 const q=query.value.trim().toLocaleLowerCase('ru')
 return [...owned.value,...heroes.filter(id=>!book.value?.[id])].filter(id=>{
  const h=pool[id]
  return (filter.value==='Все'||(filter.value==='Мои'&&book.value?.[id])||filter.value===h.rank||filter.value===h.faction)
   && h.name.toLocaleLowerCase('ru').includes(q)
 })
})
const unit=computed(()=>book.value?.[selected.value])
const info=computed(()=>roster[selected.value])
const cooling=ref(false)
let unlock:ReturnType<typeof setTimeout>|undefined
onUnmounted(()=>clearTimeout(unlock))
const busy=ref(false),message=ref(''),error=ref('')
const step=computed(()=>unit.value&&plan(selected.value,unit.value,props.game.maxReachedChapter))
const future=computed(()=>step.value?.kind==='level'?stats(selected.value,step.value.next):undefined)
const price=computed(()=>Object.entries(step.value?.cost??{}).map(([key,n])=>{
 const id=key as Item,have=props.game.wallet[id]??0
 return {id,n,have,missing:Math.max(0,n-have)}
}))
function choose(id:Hero){
 selected.value=id
 message.value=error.value=''
}
async function improve(){
 if(busy.value||cooling.value||!step.value||price.value.some(x=>x.missing))return
 busy.value=true
 emit('busy',true)
 message.value=error.value=''
 try{
  const r=await props.progress.improve(selected.value)
  // A second tap can arrive after IndexedDB has already committed the first.
  cooling.value=true
  unlock=setTimeout(()=>{cooling.value=false},400)
  message.value=r.kind==='level'?'Получен уровень '+r.to:'Прорыв выполнен · доступен уровень '+(r.to+1)
 }catch(e){error.value=e instanceof Error?e.message:'Не удалось сохранить развитие'}
 finally{busy.value=false;emit('busy',false)}
}
</script>
<template>
 <div class="lineup">
  <div class="count"><strong>Коллекция · {{owned.length}} / {{heroes.length}}</strong><span>Осколки · {{game.wallet.shard??0}}</span></div>
  <Album :book="book" :busy="busy"/>
  <div class="filters">
   <input type="search" placeholder="Имя героини" aria-label="Найти героиню" v-model="query">
   <select v-model="filter" aria-label="Фильтр коллекции">
    <option v-for="f of ['Все','Мои','SSR','SR','R',...factions]" :key="f">{{f}}</option>
   </select>
  </div>
  <div class="cards" :key="filter+query">
   <p v-if="!cards.length" style="grid-column:1/-1">Нет подходящих героинь</p>
   <button v-for="id of cards" :key="id" :class="pool[id].rank" :aria-pressed="id===selected" :disabled="busy" @click="choose(id)">
    <img :src="portrait(id)" loading="lazy" :class="{locked:!book?.[id]}" alt="">
    <small>{{pool[id].rank}}</small>{{pool[id].name}}
    <b :style="{color:book?.[id]?starColor(book[id]!.stars):undefined}">{{book?.[id]?starLabel(book[id]!.stars):'Закрыта'}}</b>
   </button>
  </div>
  <section class="gilt">
   <h3>{{info.name}} · {{info.rarity}}</h3>
   <p>{{pool[selected].faction}} · {{info.kind}} · {{info.role}}</p>
   <template v-if="unit">
    <strong><span :style="{color:starColor(unit.stars)}">{{starLabel(unit.stars)}}</span> · Ур. {{unit.level}} / {{cap(unit)===Infinity?'∞':cap(unit)}}</strong>
    <dl><div v-for="(n,i) in stats(selected,unit)" :key="i"><dt>{{['Здоровье','Атака','Защита','Скорость атаки'][i]}}</dt><dd>{{n.toLocaleString('ru')}} <em v-if="future && future[i] !== n">→ {{future[i].toLocaleString('ru')}}</em></dd></div></dl>
    <div v-if="step" class="growth">
     <h4>{{step.kind==='level'?'Уровень '+unit.level+' → '+step.next.level:'Прорыв для дальнейшего роста'}}</h4>
     <div v-for="c of price" :key="c.id" class="price">
      <i :style="icon(c.id)"/><span>{{c.id==='xp'?'Опыт':catalog[c.id][0]}}</span>
      <strong>{{c.n.toLocaleString('ru')}}</strong>
      <small :class="{missing:c.missing}">{{c.missing?'Не хватает '+c.missing.toLocaleString('ru'):'Останется '+(c.have-c.n).toLocaleString('ru')}}</small>
     </div>
     <button class="raise" :disabled="busy||cooling||price.some(c=>c.missing)" @click="improve">{{step.kind==='level'?'Повысить уровень':'Совершить прорыв'}}</button>
    </div>
    <strong v-else>{{unit.stars===maxStars(selected)?'Максимальный уровень':'Для роста нужна ещё одна звезда'}}</strong>
    <p v-if="message" role="status">{{message}}</p>
    <p v-if="error" role="alert">{{error}}</p>
    <p>{{unit.stars===maxStars(selected)?'Следующая копия даст один осколок.':'Следующая копия → '+starLabel(unit.stars+1)+' · предел '+(ceiling(unit.stars+1)===Infinity?'∞':ceiling(unit.stars+1))}}</p>
   </template>
   <p v-else>{{info.rarity==='R'?'Доступна в призывах.':'Доступна в призывах и сундуках '+info.rarity+'.'}}</p>
   <button :disabled="busy" @click="$emit('altar')">К алтарю ›</button>
  </section>
 </div>
</template>
<style scoped>
.count,.cards{display:flex;justify-content:space-between;align-items:center;gap:7px}
.count span,dt{font-size:13px;color:#bbccdf}
.filters{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}
.filters>*{min-width:0;width:100%;background:#102136;border-radius:9px;border:1px solid #837348;color:#ffebc6;font-size:14px;padding:9px 6px;box-sizing:border-box}
.cards{max-height:clamp(155px,33dvh,315px);overflow:auto;scrollbar-width:thin;display:grid;grid-template-columns:repeat(3,1fr);margin:12px 0 22px}
.cards button{min-width:0;padding:5px 3px;font-size:clamp(12px,3.7vw,15px);position:relative}
.cards img{display:block;width:100%;max-width:96px;aspect-ratio:1;margin:0 auto 3px;object-fit:cover;object-position:50% 0;border-radius:7px}
.locked{filter:grayscale(.9) brightness(.6)}
.cards small{position:absolute;top:5px;left:4px;padding:1px 5px;background:#0a162bef;border-radius:4px;font-weight:bold;letter-spacing:0}
.SR small{color:#dfb4ff}.R small{color:#a2ccff}
b{display:block;font-size:11px}
section{text-align:center}h3{margin:0;color:#ffe5ac}
p{margin:6px 0 12px;color:#c8d7e7}
dl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0;background:#0c192cad;padding:9px;border-radius:10px}
dd{margin:0;color:#fff6da;font-weight:700}
section button{width:100%}
em,[role=status]{font-style:normal;color:#91ebc8}
.growth{border-top:1px solid #af906966;padding-top:10px}
h4{margin:0 0 6px;color:#ffdf9b}
.price{display:grid;grid-template-columns:26px auto 1fr;align-items:center;text-align:left;gap:0 7px;margin:5px 0}
.price i{width:26px;aspect-ratio:1;background-size:500% 500%;grid-row:span 2}
.price strong{text-align:right}
.price small{grid-column:2/-1;color:#b9cbdd}
.missing,[role=alert]{color:#ffb29f}
.growth button.raise:enabled{background:linear-gradient(#ffe5a6,#d9a755);color:#201c27;font-weight:bold}
.raise{margin:6px 0}
.raise:disabled{opacity:.6}
</style>
