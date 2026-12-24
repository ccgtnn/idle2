<script setup lang="ts">
import {computed,ref} from 'vue'
import {heroes,pool,type Hero} from '../../modules/summon'
import {roster,maxStars,stats,cap} from '../../modules/heroes'
import * as art from '../../modules/summon/art'
import type {Game} from './settle'
const props=defineProps<{game:Game,focus?:Hero}>()
defineEmits<{altar:[]}>()
const book=computed(()=>props.game.party?.book)
const owned=computed(()=>heroes.filter(h=>book.value?.[h]))
const selected=ref<Hero>(props.focus??owned.value[0]??'cel')
const unit=computed(()=>book.value?.[selected.value])
const info=computed(()=>roster[selected.value])
</script>
<template>
 <div class="lineup">
  <div class="count"><strong>Коллекция · {{owned.length}} / {{heroes.length}}</strong><span>Осколки · {{game.wallet.shard??0}}</span></div>
  <div class="cards">
   <button v-for="id of heroes" :key="id" :class="pool[id].rank" :aria-pressed="id===selected" @click="selected=id">
    <img :src="art[id]" :class="{locked:!book?.[id]}" alt="">
    <small>{{pool[id].rank}}</small>{{pool[id].name}}
    <b>{{book?.[id]?'★'.repeat(book[id]!.stars):'Закрыта'}}</b>
   </button>
  </div>
  <section class="gilt">
   <h3>{{info.name}} · {{info.rarity}}</h3>
   <p>{{info.kind}} · {{info.role}}</p>
   <template v-if="unit">
    <strong>{{'★'.repeat(unit.stars)}}{{'☆'.repeat(maxStars(selected)-unit.stars)}} · Ур. {{unit.level}} / {{cap(unit)}}</strong>
    <dl><div v-for="(n,i) in stats(selected,unit)" :key="i"><dt>{{['Здоровье','Атака','Защита','Скорость атаки'][i]}}</dt><dd>{{n.toLocaleString('ru')}}</dd></div></dl>
    <p>{{unit.stars===maxStars(selected)?'Следующая копия даст один осколок.':'Следующая копия добавит одну звезду.'}}</p>
   </template>
   <p v-else>{{info.rarity==='R'?'Доступна в призывах.':'Доступна в призывах и сундуках '+info.rarity+'.'}}</p>
   <button @click="$emit('altar')">К алтарю ›</button>
  </section>
 </div>
</template>
<style scoped>
.count,.cards{display:flex;justify-content:space-between;align-items:center;gap:7px}
.count span,dt{font-size:13px;color:#bbccdf}
.cards{display:grid;grid-template-columns:repeat(3,1fr);margin:12px 0 22px}
.cards button{min-width:0;padding:5px 3px;font-size:clamp(12px,3.7vw,15px);position:relative}
.cards img{display:block;width:100%;max-width:96px;aspect-ratio:1;margin:0 auto 3px;object-fit:cover;border-radius:7px}
.locked{filter:grayscale(.9) brightness(.6)}
small{position:absolute;top:5px;left:4px;padding:1px 5px;background:#0a162bef;border-radius:4px;font-weight:bold;letter-spacing:0}
.SR small{color:#dfb4ff}.R small{color:#a2ccff}
b{display:block;font-size:11px}
section{text-align:center}h3{margin:0;color:#ffe5ac}
p{margin:6px 0 12px;color:#c8d7e7}
dl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0;background:#0c192cad;padding:9px;border-radius:10px}
dd{margin:0;color:#fff6da;font-weight:700}
section button{width:100%}
</style>
