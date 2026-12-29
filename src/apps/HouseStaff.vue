<script setup lang="ts">
import {computed} from 'vue'
import {castIds,pool,type Hero} from '../core/cast'
import {rates,staffBonus} from '../modules/economy/production'
import type {Building} from './progress/house'
import type {Party} from './progress/recruit'
import {portrait} from './progress/album'

const props=defineProps<{house:Building,party?:Party,busy:boolean}>()
const emit=defineEmits<{change:[action:'assign'|'release',hero:Hero]}>()
const staff=computed(()=>props.house.staff??[])
const free=computed(()=>castIds.filter(id=>pool[id].rank==='SSR'&&props.party?.book[id]&&!staff.value.includes(id)))
function forecast(n:number){
 const {gold,wood}=rates(props.house.level,n)
 return gold+' золота и '+wood.toLocaleString('ru')+' древесины в час'
}
</script>
<template>
 <section class="helpers" aria-label="Помощницы дома">
  <header>Помощницы · {{staff.length}} из {{house.level}} <b>+{{staff.length*staffBonus}}%</b></header>
  <p>Каждая SSR даёт +{{staffBonus}}% к добыче дома и может ходить в поход. При смене накопленное поступит на склад.</p>
  <div class="row" v-for="id in staff" :key="id">
   <img :src="portrait(id)" alt=""><span>{{pool[id].name}}</span>
   <button :disabled="busy" :aria-label="'Освободить · '+pool[id].name" @click="emit('change','release',id)">Освободить</button>
  </div>
  <small v-if="staff.length">Если снять одну · {{forecast(staff.length-1)}}</small>
  <template v-if="staff.length<house.level">
   <details v-if="free.length">
    <summary>Выбрать помощницу · {{free.length}}</summary>
    <strong>Будет {{forecast(staff.length+1)}}</strong>
    <div class="choices">
     <div class="row" v-for="id in free" :key="id">
      <img :src="portrait(id)" loading="lazy" alt=""><span>{{pool[id].name}}</span>
      <button :disabled="busy" :aria-label="'Назначить · '+pool[id].name" @click="emit('change','assign',id)">Назначить</button>
     </div>
    </div>
   </details>
   <p v-else>Нет свободных SSR. Новых героинь можно призвать на Алтаре.</p>
  </template>
  <small v-if="house.level===1">Второе место откроется на II уровне.</small>
 </section>
</template>
<style scoped>
.helpers{background:linear-gradient(125deg,#163e40,#0c2532);border:1px solid #9b875a;border-radius:16px;padding:12px;margin:14px 0;text-align:left}
header,.row{display:flex;align-items:center;gap:8px}
header{justify-content:space-between;font:18px Georgia;color:#ffdf9c}
b,strong{color:#9bf7cd}
p,small,strong{display:block;font-size:13px;line-height:1.4;margin:7px 0;color:#d7e5df}
.row{padding:6px 0;border-top:1px solid #ffffff20}
.row img{width:40px;height:48px;object-fit:cover;object-position:50% 18%;border-radius:9px;border:1px solid #e8bd6d}
.row span{min-width:0;overflow-wrap:anywhere}
.row button{width:auto;margin:0 0 0 auto;background:#ebc783;color:#312816;font-size:13px;padding:8px;min-height:42px}
summary{cursor:pointer;padding:12px 6px;color:#ffda8c}
.choices{max-height:38vh;overflow:auto}
</style>
