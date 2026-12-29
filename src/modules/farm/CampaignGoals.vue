<script setup lang="ts">
import {computed} from 'vue'
import {scenarios,scenarioProgress,type ScenarioId} from './campaign'
import type {Farm} from './farm-state'
import {sec} from './layout'
const p=defineProps<{id:ScenarioId,s:Farm}>()
const def=computed(()=>scenarios[p.id]),progress=computed(()=>scenarioProgress(p.id,p.s))
</script>
<template>
<div class="campaign-goals">
 <h3>{{def.name}}</h3>
 <p>{{def.tip}}</p>
 <div v-for="g in progress.goals" :key="g.label" class="campaign-goal">
  <div><b>{{g.label}}</b><strong>{{Math.min(g.current,g.target)}} / {{g.target}}</strong></div>
  <progress :value="Math.min(g.current,g.target)" :max="g.target" :aria-label="g.label"/>
 </div>
 <p class="campaign-time">Осталось {{sec(progress.remaining)}} · золото до {{sec(def.gold)}} · серебро до {{sec(def.silver)}}</p>
</div>
</template>
<style>
.campaign-goals{display:grid;gap:8px}.campaign-goals h3{margin:0;color:#ffe0a2}.campaign-goals p{margin:0;color:#c7e7d0;font-size:13px}
.campaign-goal{background:#0b403b;border-radius:9px;padding:7px}.campaign-goal>div{display:flex;justify-content:space-between;gap:8px;font-size:13px}.campaign-goal strong{color:#ffe1a0;white-space:nowrap}.campaign-goal progress{width:100%;height:9px;accent-color:#e5be65}
.campaign-goals .campaign-time{font-size:12px;color:#ffdf99}
</style>
