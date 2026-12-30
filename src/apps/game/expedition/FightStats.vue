<script setup lang="ts">
import type { ExpeditionFight } from './review'

defineProps<{fight:ExpeditionFight}>()
const total = (x:number)=>Math.round(x).toLocaleString('ru')
</script>
<template>
  <div v-for="side in [0,1]" :key="side" class="results">
    <h3>{{side?'Противник':'Ваш отряд'}}</h3>
    <div class="columns"><span>Боец</span><span>Урон</span><span>Лечение</span><span>Щиты</span></div>
    <div class="columns" v-for="u in fight.units.filter(x=>x.side===side)" :key="u.slot">
      <b>{{u.name}}</b><span>{{total(u.stats.damage)}}</span><span>{{total(u.stats.healing)}}</span><span>{{total(u.stats.absorb)}}</span>
    </div>
  </div>
</template>
<style scoped>
.results{margin:16px 12px}
.results h3{font:18px Georgia;margin:0 0 10px;color:#ffda98}
.columns{display:grid;grid-template-columns:1.4fr repeat(3,1fr);padding:7px 0;border-bottom:1px solid #28424b;font-size:clamp(11px,3.5cqw,14px);text-align:right;gap:3px;overflow-wrap:anywhere}
.columns :first-child{text-align:left}
.columns:first-of-type{font-size:12px;color:#abccc8}
</style>
