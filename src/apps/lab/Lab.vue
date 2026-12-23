<script setup lang="ts">
import {ref} from 'vue'
import {calendarDate,clock,minute} from '../../core/time'
import {localFile} from '../../core/local-file'
import {journal} from '../../modules/special/ui'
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
function openDiary(date:string){
 const file=localFile(key)
 return journal(date,{read:()=>file.read()??encode(sample(1)),write:file.write})
}
function reset(){
 localStorage.removeItem(key)
 localStorage.removeItem(clockKey)
 time.value=initial
 epoch.value++
}
</script>
<template>
 <section>
  <Shell :key="epoch" :today="calendarDate(time)" :now="now" :open-diary="openDiary" :extra="{title:'Развитие',panel:Preview}" />
 </section>
 <nav aria-label="Лаборатория">
  <span>Лаборатория · {{clock(time)}}</span>
  <button @click="advance">+1 час</button>
  <button @click="reset">Сброс</button>
 </nav>
</template>
<style scoped>
section{height:calc(100dvh - 52px);overflow:auto;--scene-height:calc(100dvh - 52px)}
section :deep(main){height:var(--scene-height);min-height:0}
nav{margin:0;padding:4px 8px;font-size:13px}
nav button{flex:0 0 auto}
</style>
