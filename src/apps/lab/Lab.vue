<script setup lang="ts">
import HousePreview from "./HousePreview.vue"
import House from "../House.vue"
import Forge from '../progress/Forge.vue'
const house=ref(false),forge=ref(false)
import {ref,shallowRef} from 'vue'
import {calendarDate,clock,minute} from '../../core/time'
import {progress} from '../progress/session'

import {initial,sample,encode,Preview} from '../../modules/special/demo'
import Shell from '../Shell.vue'
const clockKey='idle2.lab.clock.v1'
const saved=Number(localStorage.getItem(clockKey))
const time=ref(Number.isSafeInteger(saved)&&saved>=initial&&saved<8640000000000000?saved:initial)
function advance(){
 time.value+=60*minute
 localStorage.setItem(clockKey,String(time.value))
}
const epoch=ref(0)
const now=()=>time.value
const key='idle2.lab.fellaria.v1'
const chapter=ref(1)
function create(){
 return progress({name:'idle2.lab.progress.v2',read:()=>localStorage.getItem(key)??encode(sample(1)),now,seed:()=>42,chapter:()=>chapter.value})
}
const profile=shallowRef(create())
function reset(){
 profile.value.close()
 const request=indexedDB.deleteDatabase('idle2.lab.progress.v2')
 request.onsuccess=()=>{
  localStorage.removeItem(key)
  localStorage.removeItem(clockKey)
  time.value=initial
  chapter.value=1
  profile.value=create()
  epoch.value++
 }
}
</script>
<template>
 <section>
  <HousePreview v-if="house"/>
  <Forge v-if="forge" :key="epoch" :progress="profile" :now="now"/><House v-else-if="house" :progress="profile" :now="now"/><div v-show="!house&&!forge"><Shell :key="epoch" :today="calendarDate(time)" :now="now" :progress="profile" :extra="{title:'Развитие',panel:Preview}" /></div>
 </section>
 <nav aria-label="Лаборатория">
  <button @click="forge=!forge;house=false">{{forge?"Лес":"Кузница"}}</button><button @click="house=!house;forge=false">{{house?"Лес":"Дом"}}</button><span>{{clock(time)}}</span>
  <button @click="chapter++">Гл. {{chapter}} +</button>
  <button @click="advance">+1 час</button>
  <button @click="reset">Сброс</button>
 </nav>
</template>
<style scoped>
section{position:relative;height:calc(100dvh - 52px);overflow:auto;--scene-height:calc(100dvh - 52px)}
section :deep(main){height:var(--scene-height);min-height:0}
nav{margin:0;padding:4px 5px;font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:2px;overflow:auto}
nav button{flex:0 0 auto;font-size:12px;padding:8px 4px}
</style>
