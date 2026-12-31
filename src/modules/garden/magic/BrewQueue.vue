<script setup lang="ts">
import {computed,ref} from 'vue'
import type {Grove,Order} from './state'
import type {Action} from './useGrove'
import {art} from './assets'
import {cancel,earlier,forecast,occupied,places,recipes,grades} from './lab'

import {legend} from './legends'
import {wingNames} from './rare'
const p=defineProps<{s:Grove,act:Action}>()
function seconds(ms:number){
 const n=Math.max(0,Math.ceil(ms/1000))
 return n<60?n+' с':Math.floor(n/60)+' мин'+(n%60?' '+n%60+' с':'')
 }
const open=ref(false)
const plan=computed(()=>forecast(p.s))
const slots=computed(()=>[p.s.job,...plan.value.rows.map(x=>({id:x.order.id,amount:x.amount}))])
function remove(order:Order){
 p.act(()=>cancel(p.s,order),order.wing<0?'Четыре сбора возвращены растению.':legend(order.wing)?'Звёздная бабочка возвращена.':'Бабочка и материалы возвращены.',
  'Отмена недоступна. Проверь место в запасах и очередь.')
}
</script>
<template>
 <section class="brewing" v-if="s.job">
  <button class="rack" aria-label="Очередь варки" :aria-expanded="open" @click="open=!open">
   <span class="top"><b>Очередь · {{occupied(s)}}/{{places}}</b><span>Всё через {{seconds(plan.ready-s.clock)}} {{open?'⌃':'⌄'}}</span></span>
   <span class="shelf">
    <span v-for="n in places" :key="n" :class="{filled:slots[n-1]}">
     <template v-if="slots[n-1]"><img :src="art('bottle',slots[n-1]!.id)" :alt="recipes[slots[n-1]!.id].name"><i v-if="slots[n-1]!.amount===2">×2</i></template>
     <template v-else>·</template>
    </span>
   </span>
   <span class="top current"><span>{{recipes[s.job.id].name}} · {{grades[s.job.grade].name}}</span><strong>{{seconds(s.job.ready-s.clock)}}</strong></span>
  </button>
  <div v-if="open" class="details">
   <small>Текущий настой уже готовится. Остальные можно переставить или отменить с возвратом затрат.</small>
   <div class="waiting" v-for="(row,j) in plan.rows" :key="j">
    <div><b>{{recipes[row.order.id].name}} ×{{row.amount}}</b>
     <small>{{row.order.wing<0?'Урожай источника':wingNames[row.order.wing]}} · {{grades[row.grade].name}}<br>Через {{seconds(row.ready-s.clock)}}</small></div>
    <button :disabled="!j" :aria-label="'Раньше · '+(j+2)" @click="act(()=>earlier(s,row.order),'Порядок изменён.')">↑</button>
    <button :aria-label="'Отменить · '+(j+2)" @click="remove(row.order)">×</button>
   </div>
   <small v-if="!plan.rows.length">Выбери следующий рецепт и нажми «В очередь».</small>
  </div>
 </section>
</template>
<style scoped>
.brewing{background:linear-gradient(120deg,#17362e,#10251f);border:1px solid #ab9d6559;border-radius:14px;margin-top:10px;overflow:hidden}
.rack{display:block;width:100%;background:transparent;padding:10px 12px;color:#c1d7bf}
.top,.waiting{display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;font-size:12px}
.current strong{white-space:nowrap;color:#fce2a3}
.shelf{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:8px 0}
.shelf>span{border:1px dashed #90a2824f;position:relative;display:grid;place-items:center;height:48px;border-radius:10px;color:#a4b99a}
.shelf .filled{background:#23463a;border:1px solid #7c9e7469}
.shelf>span:first-child{background:radial-gradient(ellipse,#827344,#423f29);border-color:#efd58b}
.shelf img{height:43px;max-width:96%;object-fit:contain}
.shelf i{position:absolute;bottom:0;right:0;color:#ffe3a6;background:#11291fdd;border-radius:6px;font:600 11px system-ui;padding:1px 3px}
.details{padding:0 12px 12px}
.waiting{border-top:1px solid #c5cc8f30;padding:8px 0;margin-top:6px}
.waiting div{flex:1;min-width:0;overflow-wrap:anywhere}
.waiting button{background:#385643;border-radius:10px;color:#fce7b9;min-width:36px;min-height:38px;font-size:21px;padding:0}
.waiting button:last-child{background:#4b3830;color:#ffd2a8}
.waiting button:disabled{visibility:hidden}
</style>
