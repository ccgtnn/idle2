<script setup lang="ts">
import {ref} from 'vue'
import {ids,roster} from '../../../modules/heroes'
import type {Hero} from '../../../modules/defense'
import type {Progress} from '../../progress/session'
import {portrait} from '../../progress/album'
import Campaign from './Campaign.vue'
import {completed,lastStage} from '../../../core/territories'
const props=defineProps<{progress:Progress}>()
// Keep the forest's six existing attack classes, independent of campaign skills.
const skills:Record<string,number>={'стрелок':0,'лекарь':1,'страж':2,'воин':3,'поддержка':4,'маг':5}
const team=ref<Hero[]>(),busy=ref(false),message=ref('')
async function enter(){
 busy.value=true
 try{
  const counts=await props.progress.defenseCopies()
  const book=props.progress.current.value?.party?.book
  const list:Hero[]=[]
  for(const id of ids){
   const hero=book?.[id]
   if(hero)list.push({id,name:roster[id].name,stars:hero.stars,copies:counts[id]||1,skill:skills[roster[id].combatRole],image:portrait(id)})
  }
  if(list.length)team.value=list
  else message.value='Сначала призови героиню на Алтаре'
 }catch{message.value='Коллекция недоступна. Открой игру заново.'}
 finally{busy.value=false}
}
</script>
<template>
<button class="forest-entry" :disabled="busy" @click="enter">Лесная поляна<br><small>{{message||('Пройдено '+completed(progress.current.value??{})+' / '+lastStage)}}</small></button>
<Teleport to="body"><Campaign v-if="team" :cleared="completed(progress.current.value??{})" :team="team" :save="progress.clearForest" @close="team=undefined"/></Teleport>
</template>
<style scoped>
#hub button.forest-entry.forest-entry{position:absolute;top:54%;left:50%;transform:translateX(-50%);padding:12px 18px;color:#ffe9ac;background:#14292aef;border:1px solid #e2bd70;border-radius:13px;font-weight:bold;width:max-content;max-width:82%}
</style>
