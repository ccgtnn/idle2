<script setup lang="ts">
import {computed} from 'vue'
import {hold} from './hold'
import {activeJobs,nextJob,stationLimit,hasFreeStation,visualTier,levelRank,productionAuto,recipeUnlocked,planRecipe,recipes,products,buildings,sites,stat,used,waterCost,type Site,type Farm} from './index'
import {sec,pos} from './layout'
import Workshop from './Workshop.vue'
import Icon from './Icon.vue'
import {activity} from './motion'
import {siteWidth} from './facade-art'
const press=hold()
const props=defineProps<{s:Farm,canvas:boolean}>()
const emit=defineEmits<{open:[b:Site,repeat:boolean]}>()
const production=Object.values(recipes)
const occupancy=computed(()=>used(props.s))
// Readiness depends on inventory and free stations, not the countdown label.
const rows=sites.map(b=>({
 b,ready:computed(()=>ready(b)),job:computed(()=>nextJob(props.s,b)),
 progress:computed(()=>activity(props.s,b)),label:computed(()=>label(b))
}))
function ready(b:Site){
 const f=props.s
 if(b==='store')return occupancy.value>=stat(f,b)
 if(b==='well')return !f.water&&!f.refill&&waterCost(f)>0
 if(b==='cart')return false
 return hasFreeStation(f,b)&&production.some(r=>r.site===b&&recipeUnlocked(f,r)&&planRecipe(f,r).ready)
}
function label(b:Site){
 const f=props.s
 if(b==='well')return f.refill?sec(f.refill):f.water+'/'+stat(f,b)
 if(b==='store')return occupancy.value+'/'+stat(f,b)+(f.guardUntil>f.tick?' · Охрана':'')
 if(b==='cart')return f.trip?'В пути · '+sec(f.trip):f.guild.active?'Контракт':f.route.kind!=='off'?'Авто':'Рынок'
 const job=nextJob(f,b),active=activeJobs(f,b).length,limit=stationLimit(f,b)
 if(job)return (limit>1?active+'/'+limit+' · ':job.qty>1?'×'+job.qty+' · ':'')+sec(job.ticks)+(f.waiting[b]?.length?' +'+f.waiting[b]!.length:'')
 return productionAuto(f,b)?'Автоповтор':(f.last[b]?'↻ ':'')+buildings[b][0]
}

</script>
<template>
<button v-for="{b,ready,progress,job,label} in rows" :key="b" class="obj building" :class="['site-'+b,'lv'+visualTier(s.levels[b]),{ready:ready.value,warning:b==='well'||b==='store'}]" :aria-label="buildings[b][0]" :style="pos(buildings[b][2],buildings[b][3],siteWidth(b))" :data-hold="s.last[b]?'repeat':undefined" @contextmenu.prevent @pointerdown="press.begin" @pointerup="press.end" @pointercancel="press.cancel" @click="emit('open',b,press.take($event))">
<div v-if="canvas" class="workshop" aria-hidden="true"/><Workshop v-else :site="b" :farm="s"/><span v-if="s.levels[b]>0" class="building-rank" :title="'Уровень '+levelRank(s.levels[b])" :class="{'mastered':s.masteries[b]}">{{levelRank(s.levels[b])}}{{s.masteries[b]?' ✦':''}}</span><small v-if="b!=='cart'||s.trip||s.route.kind!=='off'||s.guild.active" :class="{busy:progress.value>0}">
 <em v-if="b==='well'" :style="{width:100*(s.refill?1-(1-s.water/stat(s,b))*progress.value:s.water/stat(s,b))+'%'}"/>
 <em v-else-if="progress.value>0" :style="{width:100*(1-progress.value)+'%'}"/>
 <Icon v-if="job.value" :n="products[job.value!.output][2]"/>{{label.value}}
</small></button>
</template>
