<script setup lang="ts">
import {computed,ref} from 'vue'
import {scenarioIds,scenarios,unlocked,medalNames,type ScenarioId,type CampaignState} from './campaign'
import type {SaveView} from './session-save'
import Icon from './Icon.vue'
import SavePanel from './SavePanel.vue'
import CampaignGoals from './CampaignGoals.vue'
import {sec} from './layout'
const p=defineProps<{state:CampaignState,active:boolean,view:SaveView}>()
const emit=defineEmits<{start:[id:ScenarioId],resume:[],leave:[],close:[],save:[],export:[],import:[text:string],restore:[]}>()
const selected=ref<ScenarioId|null>(null),confirm=ref(false)
const run=computed(()=>p.state.run)
const def=computed(()=>selected.value?scenarios[selected.value]:null)
function select(id:ScenarioId){selected.value=id;confirm.value=false}
function launch(){
 if(!selected.value||!unlocked(p.state,selected.value))return
 if(run.value&&!run.value.result&&!confirm.value){confirm.value=true;return}
 emit('start',selected.value)
}
</script>
<template>
<div class="shade" @click.self="emit('close')">
<article class="pause campaign-menu" role="dialog" aria-label="Кампания Фелларии" aria-modal="true">
<header><h2>Кампания</h2><button aria-label="Закрыть кампанию" @click="emit('close')">×</button></header>
<template v-if="run?.result">
 <div class="campaign-result" :class="run.result.kind">
  <b>{{run.result.kind==='won'?medalNames[run.result.medal]:run.result.kind==='lost'?'Животное погибло':'Время вышло'}}</b>
  <span>{{scenarios[run.id].name}} · {{sec(run.result.tick)}}</span>
 </div>
</template>
<template v-if="selected&&def">
 <button @click="selected=null;confirm=false">← Все испытания</button>
 <div class="campaign-detail"><Icon :n="def.icon"/><div><h3>{{def.name}}</h3><p>{{def.start}}</p></div></div>
 <p>{{def.tip}}</p>
 <div class="campaign-target" v-for="g in def.goals" :key="g.label">{{g.label}} <b>{{g.target}}</b></div>
 <p>Золото ≤ {{sec(def.gold)}} · серебро ≤ {{sec(def.silver)}} · предел {{sec(def.limit)}}</p>
 <p v-if="confirm">Новый старт заменит незавершённую попытку. Медали и свободная ферма сохранятся.</p>
 <button class="continue" @click="launch">{{confirm?'Подтвердить новый старт':'Начать испытание'}}</button>
 <button v-if="confirm" @click="confirm=false">Отмена</button>
</template>
<template v-else>
 <p class="campaign-count">Медали · {{Object.keys(state.records).length}} из {{scenarioIds.length}} испытаний</p>
 <template v-if="run&&!run.result">
  <CampaignGoals :id="run.id" :s="run.data.farm"/>
  <button class="continue" @click="emit('resume')">Продолжить испытание</button>
 </template>
 <div class="campaign-list">
  <button v-for="(id,i) in scenarioIds" :key="id" :disabled="!unlocked(state,id)" @click="select(id)" :data-scenario="id">
   <Icon :n="scenarios[id].icon"/><span><b>{{i+1}}. {{scenarios[id].name}}</b><small>{{state.records[id]?sec(state.records[id]!.tick):unlocked(state,id)?'Доступно':'Пройди предыдущее'}}</small></span>
   <strong v-if="state.records[id]" :class="state.records[id]!.medal">{{medalNames[state.records[id]!.medal]}}</strong>
   <strong v-else-if="unlocked(state,id)">›</strong>
  </button>
 </div>
 <SavePanel :status="view.status" :problem="view.problem" :backup="view.backupReady" @save="emit('save')" @export="emit('export')" @import="emit('import',$event)" @restore="emit('restore')"/>
</template>
<button v-if="active" @click="emit('leave')">Вернуться на свободную ферму</button>
<button v-else @click="emit('close')">Назад к ферме</button>
<p class="campaign-note">Награды и запасы испытаний не переносятся на свободную ферму.</p>
</article></div>
</template>
<style>
.campaign-menu{display:flex;flex-direction:column;gap:6px}.campaign-menu>p{margin:2px 0;font-size:12px;color:#c7e7d0}.campaign-menu button{margin:0;font-size:13px;min-height:44px}.campaign-count{color:#ffdf9f!important;font-weight:700}
.campaign-list{display:grid;gap:5px}.campaign-list button{display:flex;align-items:center;gap:8px;text-align:left;padding:5px 7px;background:linear-gradient(#255744,#123f3b);border-color:#a6b979}
.campaign-list button:disabled{opacity:.55}.campaign-list button>i,.campaign-detail>i{width:38px;flex:none}.campaign-list span{flex:1;min-width:0}.campaign-list small{position:static;display:block;transform:none;background:none;border:0;box-shadow:none;padding:0;margin:0;color:#bedacd;font-size:11px;white-space:normal}.campaign-list strong{color:#ffe1a0;font-size:11px;white-space:nowrap}.campaign-list strong.silver{color:#d6e5e9}.campaign-list strong.bronze{color:#f0bd94}.campaign-list strong.gold{color:#ffd571}
.campaign-result{display:grid;gap:4px;text-align:center;background:#6a3f2d;border:1px solid #daa57c;border-radius:9px;padding:9px}.campaign-result.won{background:#315638;border-color:#e8c472}.campaign-result b{color:#ffdfa0;font-size:18px}.campaign-result span{font-size:12px}
.campaign-detail{display:flex;gap:8px;align-items:center}.campaign-detail h3{margin:0;color:#ffe1a0}.campaign-detail p{font-size:12px;margin:5px 0;color:#c7e7d0}
.campaign-target{display:flex;justify-content:space-between;padding:6px;border-radius:7px;background:#0b403b;font-size:13px}.campaign-note{font-size:11px!important}
</style>
