<script setup lang="ts">
import {canSpend,recipes,buildings,sites,stat,used,type Site,type Farm} from './index'
import {sec,pos} from './layout'
import Workshop from './Workshop.vue'
const props=defineProps<{s:Farm}>()
const emit=defineEmits<{open:[b:Site]}>()
const production=Object.values(recipes)
function ready(b:Site){
 const f=props.s
 if(b==='store')return used(f)>=stat(f,b)
 if(b==='well')return !f.water&&!f.refill&&f.season.active!=='rain'
 if(b==='cart')return false
 return !f.jobs[b]&&production.some(r=>r.site===b&&canSpend(f,r.cost))
}
function label(b:Site){
 const f=props.s
 if(b==='well')return f.refill?sec(f.refill):f.water+'/'+stat(f,b)
 if(b==='store')return used(f)+'/'+stat(f,b)
 if(b==='cart')return f.trip?sec(f.trip):'Рынок'
 return f.jobs[b]?sec(f.jobs[b]!.ticks):buildings[b][0]
}

</script>
<template>
<button v-for="b in sites" :key="b" class="obj building" :class="['site-'+b,'lv'+s.levels[b],{ready:ready(b),warning:b==='well'||b==='store'}]" :aria-label="buildings[b][0]" :style="pos(buildings[b][2],buildings[b][3],b==='store'?34:b==='cart'||b==='well'?29:b==='oven'?24:23)" @click="emit('open',b)">
<Workshop :site="b" :farm="s"/><small v-if="b!=='cart'||s.trip"><em v-if="b==='well'" :style="{width:100*s.water/stat(s,b)+'%'}"></em>{{label(b)}}</small><b v-if="s.levels[b]">{{'★'.repeat(s.levels[b])}}</b></button>
</template>
