<script setup lang="ts">
import SurgeReserve from "./SurgeReserve.vue"
import {computed,ref} from 'vue'
import type {Grove} from './state'
import type {Action} from './useGrove'
import {resources,family} from './catalog'
import {eye} from './secrets'
import {surge,surgePlan} from './surge'
const props=defineProps<{s:Grove,i:number,act:Action}>()
const item=ref(family(props.s.beds[props.i]!.id))
const preview=computed(()=>surgePlan(props.s,props.i,item.value))
function trigger(){
 const before=preview.value
 if(!before?.apply)return
 props.act(()=>surge(props.s,props.i,item.value,before.text),before.name+' · '+before.text,'Условия изменились. Проверь результат.')
}
</script>
<template>
 <div v-if="preview" class="surge">
  <small>Дикий всплеск</small>
  <b>{{preview.name}}</b>
  <select v-if="s.beds[i]?.mutation===eye" v-model="item" aria-label="Ресурс поглощения">
   <option v-for="(name,k) in resources" :value="k" :key="k">{{name}} · {{s.materials[k]}}</option>
  </select>
  <p>{{preview.text}}</p>
  <small class="risk">Цена · 2 порции урожая. Следующая порция созреет через 90 с. Повтор через 60 с.</small>
  <SurgeReserve :s="s" :i="i" :act="act"/>
  <button class="secondary wide" :disabled="!preview.apply" @click="trigger">{{preview.reason||'Вызвать всплеск'}}</button>
 </div>
</template>
<style scoped>
.surge{background:linear-gradient(110deg,#492736aa,#30233888);padding:12px;border-top:1px solid #da956349;font-size:14px}
.surge b{font:20px Georgia,serif;color:var(--accent)}
.surge p{margin:8px 0;line-height:1.35}
.surge .risk{color:#ffc3a5}
.surge select{width:100%;margin:9px 0 0;background:#271e2d;border:1px solid #bd9383;border-radius:8px;color:#fff0d4;padding:8px}
.surge button{margin-top:10px}
</style>
