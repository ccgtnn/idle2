<script setup lang="ts">
import type {Squad} from './squad'
import {computed} from 'vue'
import {grades,recipes} from '../formula'
import {details,replay,verdict,type Sample} from './battle'
const p=defineProps<{foe:number,team?:Squad,sample:Sample,actions:number[]}>()
const rows=computed(()=>[null,...grades.map((_,i)=>i)].map(g=>{
 const {b}=replay(p.foe,g===null?null:{...p.sample,grade:g},p.actions,p.team)
 return {g,b,name:g===null?'Без зелья':grades[g].name,power:g===null?'':(grades[g].power>0?'+':'')+grades[g].power+'%'}
}))
</script>
<template>
 <section class="compare">
  <h3>Сравнение ступеней</h3>
  <p class="gloss">{{recipes[sample.id].name}} · {{details[recipes[sample.id].stat]}}</p>
  <table>
   <thead><tr><th>Ступень</th><th>Отряд</th><th>Враг</th><th>Исход</th></tr></thead>
   <tbody><tr v-for="row in rows" :key="row.name" :class="{selected:row.g===sample.grade}">
    <td>{{row.name}} <em v-if="row.power">{{row.power}}</em></td>
    <td>{{row.b.hp}}</td><td>{{row.b.enemy}}</td>
    <td :class="{win:row.b.result==='won'}">{{verdict[row.b.result]}} · {{row.b.turn}}</td>
   </tr></tbody>
  </table>
  <small>Повторены те же ходы. В таблице — остаток здоровья и число ходов. Если ходов не хватило, итог ещё неизвестен. Это прогноз, ступени в саду не открываются.</small>
 </section>
</template>
<style scoped>
table{width:100%;border-collapse:collapse;text-align:center;color:#dce5d3;font-size:12px;font-variant-numeric:tabular-nums}
th,td{padding:7px 3px;border-bottom:1px solid #bcbd873d}
th:first-child,td:first-child{text-align:left}
th{color:#efe1b2;font-size:11px}
.selected{background:#5d744660;color:#fff5d1}
.win{color:#b9f4a6}
em{font-style:normal;white-space:nowrap}
@media(max-width:370px){table{font-size:11px}th,td{padding:6px 2px}}
</style>
