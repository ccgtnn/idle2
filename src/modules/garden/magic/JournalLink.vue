<script setup lang="ts">
import {computed} from 'vue'
import type {Grove} from './state'
import {art} from './assets'
import {elements} from './catalog'
import {clue,guardians,lessons} from './journal'
const p=defineProps<{s:Grove,opened:boolean}>()
const emit=defineEmits<{toggle:[]}>()
const j=computed(()=>p.s.journal)
const current=computed(()=>{
 const a=j.value
 const q=lessons[a.step]
 if(q)return {text:q.done(p.s)?'Готово · '+q.name:q.goal,ready:q.done(p.s),id:0}
 if(a.found.every(Boolean))return {text:'Помогает · '+guardians[a.active].name,id:a.active,ready:false}
 const id=a.focus,d=clue(p.s,id),name=guardians[id].name
 return {id,ready:d.ready,text:d.ready?'Приманить · '+name:d.needs?name+' · нужна стихия «'+elements[d.needs]+'»':name+' · приготовь приманку'}
})
</script>
<template>
 <button class="journal-link" :class="{earned:current.ready}" aria-label="Журнал" :aria-expanded="opened" @click="emit('toggle')">
  <img :src="art('guardian',current.id)" alt="">
  <span><small>Журнал · {{j.step<3?'Исследования '+j.step+'/3':'Хранительницы '+j.found.filter(Boolean).length+'/4'}}</small><strong>{{current.text}}</strong></span>
  <span aria-hidden="true">{{opened?'×':'›'}}</span>
 </button>
</template>
