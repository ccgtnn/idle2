<script setup lang="ts">
import {computed} from 'vue'
import {currentSeason} from './calendar'
import {activeMission,missionProgress,missions} from './journey'
import type {Farm} from './farm-state'
import Icon from './Icon.vue'
import {scenarioProgress,scenarioIds,type ScenarioId} from './campaign'
import {sec} from './layout'
const p=defineProps<{s:Farm,tab:string|null,scenario?:ScenarioId}>()
const emit=defineEmits<{journey:[],calendar:[],pause:[]}>()

const compactNumber=new Intl.NumberFormat('ru',{notation:'compact',maximumFractionDigits:1})
const amount=(n:number)=>n<10000?String(n):compactNumber.format(n)
const current=computed(()=>activeMission(p.s))
const missionPercent=computed(()=>current.value?missionProgress(p.s,current.value).fraction*100:100)
const challenge=computed(()=>p.scenario?scenarioProgress(p.scenario,p.s):null)
const clock=computed(()=>[Math.floor(p.s.tick/600),Math.floor(p.s.tick/10)%60].map(x=>String(x).padStart(2,'0')).join(':'))
</script>
<template>
<header><span :class="{long:amount(s.money).length>4}" :title="s.money+' монет'"><Icon :n="69"/>{{amount(s.money)}}</span><button v-if="scenario&&challenge" class="target goal-entry" aria-label="Цели кампании" :aria-expanded="tab==='scenario'" @click="emit('journey')"><b>Миссия {{scenarioIds.indexOf(scenario)+1}}/5</b><strong>{{sec(challenge.remaining)}}</strong><em :style="{width:(challenge.fraction*90)+'%'}"></em></button><button v-else class="target goal-entry" aria-label="Задания фермы" :aria-expanded="tab==='journey'" :title="'Выручка: '+s.revenue+' мон.'" @click="emit('journey')"><b>Цели {{s.milestones.length}}/{{missions.length}}</b><strong>{{current?.id==='first-trade'?amount(s.revenue)+'/180':amount(s.revenue)+' мон.'}}</strong><em :style="{width:(missionPercent*.9)+'%'}"></em></button><button class="clock season-entry" aria-label="Календарь сезонов" :aria-expanded="tab==='calendar'" @click="emit('calendar')"><b>{{clock}}</b><strong>{{currentSeason(s).name}} · {{Math.floor(s.calendar.index/4)+1}} г.</strong></button><button class="pause-btn" aria-label="Пауза" @click="emit('pause')"><em></em></button></header>
</template>
