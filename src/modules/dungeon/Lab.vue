<script setup lang="ts">
import {editTree} from './tree'
import {ref} from 'vue'
import {currentTime} from '../../core/live-clock'
import {localFile} from '../../core/local-file'
import {demoRoster} from './companions'
import {journeyStore} from './journey'
import {initial,enter,type Profile} from './progress'
import type {JourneyHost} from './contract'
import Screen from './Screen.vue'
const state=ref(initial(currentTime())),warning=ref(''),conflict=ref(false)
const store=journeyStore(localFile('idle2.lab.dungeon.v1'),currentTime,state,warning,conflict)
function save(p:Profile){
 if(!store.save(p))throw Error('Сохранение изменено в другой вкладке')
 return state.value
}
const host:JourneyHost={
 get profile(){return state.value},get warning(){return warning.value},
 async edit(e){return save(editTree(state.value,e,true))},
 async start(hero,floor,fee){
  const p=enter(state.value,currentTime(),hero,floor,fee,true,true,true)
  if(p===state.value)throw Error('Проверьте стоимость входа')
  return save(p)
 },
 record(p){save(p)},close(){}
}
function refill(update:(p:Profile)=>void){store.supply();update(state.value)}
</script>
<template>
 <Screen :available="[...demoRoster,'iskra','flora','astra']"  :host="host" sandbox>
  <template #tools="{launch,practice,pause,solo}">
   <button v-if="!solo" class="test" @click="launch(false,6,true)">✦ Испытать 3 ульты на 7-м этаже</button>
   <button class="lab" @click="launch(false,0,false,true)">Испытать усиления · каждый этаж</button>
   <div class="minor"><button @click="practice(7)">Тренировка</button><button @click="pause">Выбор этажа</button></div>
  </template>
  <template #supply="{update}"><details><summary>Лаборатория · тестовые ресурсы</summary><button @click="refill(update)">Восстановить HP · +1000 ♦, 25 000 опыта и по порталу</button></details></template>
 </Screen>
</template>
<style>
.iskra{--accent:#ffab79;--glow:#ef532d;--hero:url('../../../art/ssr/researchers/iskra.webp?inline');--pos:50% 20%}
.flora{--accent:#aaf69b;--glow:#75c475;--hero:url('../../../art/ssr/healers/flora.webp?inline');--pos:50% 20%}
.astra{--accent:#dfbaff;--glow:#9265ed;--hero:radial-gradient(circle at 50% 38%,#fff 1%,#e7b2ff 3%,#7446cb 8%,#190833 26%,#ab82f3 27%,#251942 29%,#160d30 44%,#683da7 45%,#1b1033 48%);--pos:center}
</style>
