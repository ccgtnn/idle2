<script setup lang="ts">
import {ref} from 'vue'
import {levelRank,buildings,type Farm,type Site} from './index'
import BuildingPanel from './BuildingPanel.vue'
import Pause from './Pause.vue'
import CampaignGoals from './CampaignGoals.vue'
import type {ScenarioId} from './campaign'
import type {GraphicsMode} from './graphics-mode'
import Calendar from './Calendar.vue'
import type {SnapshotStatus} from '../../core/browser-snapshot'
import Road from './Road.vue'
import Journey from './Journey.vue'
import Encounter from './Encounter.vue'
import HerdShop from './HerdShop.vue'
import Apiary from './Apiary.vue'
import './panels.css'
import Icon from './Icon.vue'
const props=defineProps<{s:Farm,dock:boolean,muted:boolean,tab:Site|'pause'|'shop'|'road'|'journey'|'encounter'|'calendar'|'scenario'|'apiary',scenario?:ScenarioId,saveStatus?:SnapshotStatus,saveProblem?:string,backup?:boolean,graphics?:GraphicsMode}>()
const emit=defineEmits<{feedback:[text:string],campaign:[],sound:[],effects:[],close:[],restart:[campaign:boolean],road:[],openSite:[site:Site],save:[],export:[],import:[text:string],restore:[]}>()
const error=ref('')
function act(message:string,success=''){
 error.value=message
 if(message)return
 emit('close')
 emit('feedback',success)
}
const labels={pause:'Ферма · V0.3.42',shop:'Животные',apiary:'Пасека',road:'Развитие',journey:'Задания фермы',encounter:'Событие',calendar:'Календарь фермы',scenario:'Цели испытания'}
</script>
<template>
<div class="shade" :class="{compact:tab in buildings||tab==='shop'||tab==='encounter'}" @click.self="emit('close')">
<article :class="[tab,{dock:dock||tab==='shop'}]" role="dialog" :aria-labelledby="'panelTitle-'+tab" :aria-modal="tab==='pause'" @click.stop>
<header><h2 :id="'panelTitle-'+tab">{{ tab in labels?labels[tab as keyof typeof labels]:buildings[tab as Site][0] }}<span v-if="tab in buildings" class="rank"> · {{levelRank(s.levels[tab as Site])}}</span></h2><button aria-label="Закрыть" @click="emit('close')">×</button></header>
<p v-if="tab==='pause'||tab==='road'"><Icon :n="14"/> {{s.money}} · Выручка {{s.revenue}}</p>
<Pause v-if="tab==='pause'" :in-campaign="!!scenario" @campaign="emit('campaign')" :graphics="graphics??'canvas'" @effects="emit('effects')" :campaign="s.campaign" :muted="muted" :status="saveStatus??'unavailable'" :problem="saveProblem??''" :backup="!!backup" @save="emit('save')" @export="emit('export')" @import="emit('import',$event)" @restore="emit('restore')"
 @close="emit('close')" @restart="emit('restart',$event)" @sound="emit('sound')" @road="emit('road')"/>
<Road v-else-if="tab==='road'" :s="s" @act="act"/>
<Encounter v-else-if="tab==='encounter'" :s="s" @done="act('',$event)" @close="emit('close')"/>
<Journey v-else-if="tab==='journey'" :s="s"/>
<Calendar v-else-if="tab==='calendar'" :s="s"/>
<CampaignGoals v-else-if="tab==='scenario'&&scenario" :id="scenario" :s="s"/>
<Apiary v-else-if="tab==='apiary'" :s="s" @changed="emit('feedback',$event);emit('save')" @open-site="emit('openSite',$event)"/>
<HerdShop v-else-if="tab==='shop'" :s="s" :allow-breeding="!scenario&&!s.campaign" @done="(err,msg)=>{act(err,msg);if(!err)emit('save')}" @changed="emit('feedback',$event);emit('save')"/>
<BuildingPanel v-else-if="tab!=='scenario'" :tab="tab" :s="s" :scenario="!!scenario"
 @open-site="emit('openSite',$event)" @save="emit('save')" @close="emit('close')" @feedback="emit('feedback',$event)"/>
<p v-if="error" role="alert">{{error}}</p>
</article></div>
</template>
