<script setup lang="ts">
import DoseEffect from '../experiments/DoseEffect.vue'
import {computed,ref,watch} from 'vue'
import {art} from '../assets'
import {plantName} from '../evolution'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {grades} from '../formula'
import {dose,offset,inventory,qualities,pairs} from './catalog'
import {feed,growth,runs} from './rules'
import {wingNames} from '../rare'
const props=defineProps<{s:Grove,i:number,act:Action,preferred:number}>()
defineEmits<{trial:[slot:number],repeat:[id:number],journey:[],compose:[]}>()
const s=props.s
const stock=computed(()=>inventory(s).filter(x=>x.k>=offset))
const slot=ref(props.preferred)
watch(stock,list=>{if(!list.some(x=>x.k===slot.value))slot.value=list[0]?.k??-1},{immediate:true})
const sample=computed(()=>dose(slot.value))
const id=computed(()=>Math.floor((slot.value-offset)/15))
const plants=computed(()=>s.beds.flatMap((p,i)=>p?[{p,i,n:growth(s,i,slot.value)}]:[]))
const target=ref(plants.value.find(v=>v.i===props.i&&v.n)?.i??plants.value.find(v=>v.n)?.i??plants.value[0]?.i??-1)
const amount=computed(()=>growth(s,target.value,slot.value))
function water(){
 const k=slot.value,i=target.value
 props.act(()=>feed(s,i,k),'Созрело порций · '+amount.value,'Урожай заполнен. Сначала собери его.')
}
</script>
<template>
 <template v-if="sample&&sample.mix!==undefined">
  <select v-model.number="slot" aria-label="Готовая смесь">
   <option v-for="x in stock" :key="x.k" :value="x.k">{{x.label}} ×{{x.n}}</option>
  </select>
  <div class="sample">
   <img :src="art('bottle',sample.id)" alt="">
   <div><b>{{pairs[id].name}}</b><small>{{qualities[sample.mix%3]}} · {{grades[sample.grade].name}}</small>
   <small><DoseEffect :sample="sample"/></small></div>
  </div>
  <p class="hint">{{runs(s,id)===1?'Ещё один опыт откроет стабилизатор.':'Стабилизатор · '+wingNames[pairs[id].wing]}} Эффекты готового флакона не меняются при росте ранга.</p>
  <button class="primary wide" @click="$emit('trial',slot)">Пробный бой без расхода</button>
  <div class="inputs"><button class="secondary" @click="$emit('repeat',id)">Повторить опыт</button><button class="secondary" @click="$emit('journey')">В поход</button></div>
  <small>На привале можно потратить смесь на один бой вместо обычного зелья.</small>
  <h3>Полив для созревания</h3>
  <p class="hint">Смесь даёт до {{1+sample.mix%3}} порц. урожая сразу. Побочные эффекты на растения не действуют. Лишние порции сгорят.</p>
  <select v-if="plants.length" v-model.number="target" aria-label="Растение для смеси">
   <option v-for="v in plants" :key="v.i" :value="v.i">{{v.i+1}} · {{plantName(v.p)}} · {{v.n?'+'+v.n:'заполнено'}}</option>
  </select>
  <button class="secondary wide" :disabled="!amount" @click="water">Потратить смесь · Урожай +{{amount}}</button>
 </template>
 <template v-else><p class="hint">Готовых смесей нет. Записи об опытах остаются даже после расхода флакона.</p><button class="primary wide" @click="$emit('compose')">К ингредиентам</button></template>
</template>
<style scoped src="./experiments.css"></style>
