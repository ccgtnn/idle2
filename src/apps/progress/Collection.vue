<script setup lang="ts">
import {computed,ref} from 'vue'
import {heroes,pool,type Hero} from '../../modules/summon'
import {roster,maxStars,ceiling,starLabel,starColor} from '../../modules/heroes'
import {factions} from './album'
import Album from './Album.vue'
import {portrait} from './album'
import GearPanel from './GearPanel.vue'
import Upgrade from './Upgrade.vue'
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
const busy=ref(false),dressing=ref(false)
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
   <button v-for="id of cards" :key="id" :class="pool[id].rank" :aria-pressed="id===selected" :disabled="busy" @click="selected=id">
    <img :src="portrait(id)" loading="lazy" :class="{locked:!book?.[id]}" alt="">
    <small>{{pool[id].rank}}</small>{{pool[id].name}}
    <b :style="{color:book?.[id]?starColor(book[id]!.stars):undefined}">{{book?.[id]?starLabel(book[id]!.stars):'Закрыта'}}</b>
   </button>
  </div>
  <section class="gilt">
   <h3>{{info.name}} · {{info.rarity}}</h3>
   <p>{{pool[selected].faction}} · {{info.kind}} · {{info.role}}</p>
   <template v-if="unit">
    <button class="wardrobe" :aria-expanded="dressing" :disabled="busy" @click="dressing=!dressing">Экипировка · {{game.forge?.items.filter(x=>x.owner===selected).length??0}} / 4 {{dressing?'⌃':'⌄'}}</button>
    <GearPanel v-if="dressing" :key="selected" :hero="selected" :progress="progress" @busy="busy=$event"/>
    <Upgrade :key="selected" :hero="selected" :game="game" :progress="progress" @busy="busy=$event"/>
    <p>{{unit.stars===maxStars(selected)?'Следующая копия даст один осколок.':'Следующая копия → '+starLabel(unit.stars+1)+' · предел '+(ceiling(unit.stars+1)===Infinity?'∞':ceiling(unit.stars+1))}}</p>
   </template>
   <p v-else>{{info.rarity==='R'?'Доступна в призывах.':'Доступна в призывах и сундуках '+info.rarity+'.'}}</p>
   <button :disabled="busy" @click="$emit('altar')">К алтарю ›</button>
  </section>
 </div>
</template>
<style scoped>
.count,.cards{display:flex;justify-content:space-between;align-items:center;gap:7px}
.count span{font-size:13px;color:#bbccdf}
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
section button{width:100%}.wardrobe{margin-bottom:10px}
</style>
