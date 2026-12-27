<script setup lang="ts">
import {ref} from 'vue'
import {ids,roster,type Id} from '../../../modules/heroes'
import {readMastery,type Hero} from '../../../modules/defense'
import type {Progress} from '../../progress/session'
import {portrait} from '../../progress/album'
import Campaign from './Campaign.vue'
import {completed,lastStage} from '../../../core/territories'
const props=defineProps<{progress:Progress}>()
const skills:Record<Id,number>={cel:5,tiger:3,fox:1,cat:0,wolf:2}
const team=ref<Hero[]>(),busy=ref(false),message=ref('')
async function enter(){
 busy.value=true
 try{
  const counts=await props.progress.defenseCopies()
  const book=props.progress.current.value?.party?.book
  const list:Hero[]=[]
  for(const id of ids){
   const hero=book?.[id]
   if(hero)list.push({id,name:roster[id].name,stars:hero.stars,copies:counts[id]||1,skill:skills[id],image:portrait(id)})
  }
  // One-time migration from the earlier local record into the archived profile.
  if(list.length){
   if(!props.progress.current.value?.forestMastery){
    let legacy:string|null=null
    try{legacy=localStorage.getItem('idle2.forest30.v1.game')}catch{/* profile storage remains authoritative */}
    if(legacy!==null){
     let candidate
     try{candidate=readMastery(JSON.parse(legacy))}catch{candidate=readMastery()}
     await props.progress.saveForestMastery(candidate)
    }
   }
   team.value=list
  }
  else message.value='Сначала призови героиню на Алтаре'
 }catch{message.value='Коллекция недоступна. Открой игру заново.'}
 finally{busy.value=false}
}
</script>
<template>
<button class="forest-entry" :disabled="busy" @click="enter">Лесная поляна<br><small>{{message||('Пройдено '+completed(progress.current.value??{})+' / '+lastStage)}}</small></button>
<Teleport to="body"><Campaign v-if="team" :cleared="completed(progress.current.value??{})" :team="team" :save="progress.clearForest" :mastery="progress.current.value?.forestMastery" :save-mastery="progress.saveForestMastery" @close="team=undefined"/></Teleport>
</template>
<style scoped>
#hub button.forest-entry.forest-entry{position:absolute;top:54%;left:50%;transform:translateX(-50%);padding:12px 18px;color:#ffe9ac;background:#14292aef;border:1px solid #e2bd70;border-radius:13px;font-weight:bold;width:max-content;max-width:82%}
</style>
