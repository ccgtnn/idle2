<script setup lang="ts">
import {computed,ref} from 'vue'
import {breedingOrderIds,breedingOrders,breedingTerms,generationOf,matchesOrder,orderDone,type BreedingOrder} from './breeding-state'
import {breedingError,startBreeding,finishBreeding,cancelBreeding} from './breeding'
import {animalName,traits} from './animal-care'
import {breeds} from './breed-catalog'
import type {Animal,AnimalTrait} from './forage'
import type {Farm} from './farm-state'
import {sec} from './layout'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm}>()
const emit=defineEmits<{changed:[message:string]}>()
const mode=ref<'herd'|'orders'>('herd'),selected=ref<BreedingOrder|null>(null),leader=ref(0),mate=ref(0),message=ref(''),confirm=ref(false)
const job=computed(()=>p.s.breeding?.job),ready=computed(()=>!!job.value&&p.s.tick>=job.value.readyAt)
const order=computed(()=>selected.value?breedingOrders[selected.value]:null)
const primaryList=computed(()=>p.s.animals.filter(a=>!selected.value||matchesOrder(a,selected.value)))
const primary=computed(()=>primaryList.value.find(a=>a.id===leader.value)??primaryList.value[0])
const partnerList=computed(()=>p.s.animals.filter(a=>a.id!==primary.value?.id&&a.cow===primary.value?.cow))
const partner=computed(()=>partnerList.value.find(a=>a.id===mate.value)??partnerList.value[0])
const terms=computed(()=>primary.value?breedingTerms(primary.value,selected.value):null)
// Steering is intentionally shallow. Track only the state changes that affect a pairing.
function parentState(animal:typeof primary){
 return computed(()=>{
  void p.s.tick
  const a=animal.value
  return !a?.satiety?'hungry':a.mood==='flee'?'flee':'fed'
 })
}
const firstState=parentState(primary),secondState=parentState(partner)
const error=computed(()=>{
 void firstState.value
 void secondState.value
 return breedingError(p.s,primary.value?.id??0,partner.value?.id??0,selected.value)
})
const generation=computed(()=>1+Math.max(primary.value?generationOf(primary.value):0,partner.value?generationOf(partner.value):0))
const name=(cow:boolean)=>cow?'Корова':'Курица'
const traitName=(trait:AnimalTrait|null|undefined)=>trait?traits[trait].name:'Без специализации'
const parentName=(id:number)=>{const a=p.s.animals.find(a=>a.id===id);return a?animalName(a):'№'+id}
const option=(a:Animal)=>animalName(a)+' · '+traitName(a.trait)
const requirement=(id:BreedingOrder)=>{
 const def=breedingOrders[id]
 return def.breed?breeds[def.breed].name:name(def.cow)+' · '+traitName(def.trait)
}
function choose(next:'herd'|'orders',id:BreedingOrder|null=null){
 mode.value=next;selected.value=id;leader.value=0;mate.value=0;message.value='';confirm.value=false
}
function start(){
 const result=startBreeding(p.s,primary.value?.id??0,partner.value?.id??0,selected.value)
 message.value=result
 if(!result){confirm.value=false;emit('changed','Питомник · работа начата')}
}
function finish(){
 if(!job.value)return
 const j=job.value,result=finishBreeding(p.s,j.id)
 if(result){message.value=result;return}
 choose(j.order?'orders':'herd')
 message.value=j.order?'Заказ выполнен · +'+breedingOrders[j.order].reward+' мон.':'Новое животное в стаде!'
 emit('changed',message.value)
}
function cancel(){
 if(!job.value)return
 const result=cancelBreeding(p.s,job.value.id)
 if(result){message.value=result;return}
 confirm.value=false;message.value='Работа отменена';emit('changed',message.value)
}
</script>
<template>
<section class="nursery">
 <template v-if="job">
  <div class="nursery-title"><Icon :n="job.cow?16:4" :breed="job.breed??undefined"/><div><h3>{{ready?'Потомство готово':'Выращивание потомства'}}</h3><span>{{job.order?breedingOrders[job.order].name:'Для своего стада'}}</span></div></div>
  <div class="nursery-parents">{{parentName(job.parents[0])}} + {{parentName(job.parents[1])}}</div>
  <div class="nursery-result"><span>{{traitName(job.trait)}} · поколение {{job.generation}}</span><b>{{ready?'Готово':sec(job.readyAt-s.tick)}}</b></div>
  <progress :value="Math.min(job.readyAt-job.started,s.tick-job.started)" :max="job.readyAt-job.started" aria-label="Готовность потомства"/>
  <p v-if="job.order">Награда при передаче: {{breedingOrders[job.order].reward}} мон.</p>
  <p v-else>Одно место в стаде зарезервировано.</p>
  <button class="nursery-action" :disabled="!ready" @click="finish">{{job.order?'Передать заказчику':'Забрать в стадо'}}</button>
  <p v-if="!ready" class="nursery-note">Родители продолжают давать продукцию. Продажа и обучение доступны после завершения.</p>
  <template v-if="confirm">
   <p class="nursery-note">Питомник освободится, {{job.fee}} мон. не возвращаются.</p>
   <div class="nursery-tabs"><button @click="confirm=false">Продолжить</button><button class="nursery-cancel" @click="cancel">Отменить работу</button></div>
  </template>
  <button v-else class="nursery-cancel" @click="confirm=true">Отмена работы</button>
 </template>
 <template v-else>
  <div class="nursery-tabs"><button :aria-pressed="mode==='herd'" @click="choose('herd')">В стадо</button><button :aria-pressed="mode==='orders'" @click="choose('orders')">Заказы · {{s.breeding?.receipts.length??0}}/4</button></div>
  <template v-if="mode==='orders'&&!selected">
   <p class="nursery-note">Четыре разовых заказа. Потомство передаётся заказчику, не занимает место в стаде.</p>
   <button v-for="id in breedingOrderIds" :key="id" :data-order="id" class="nursery-order" :disabled="orderDone(s,id)" @click="choose('orders',id)">
    <Icon :n="breedingOrders[id].icon" :breed="breedingOrders[id].breed??undefined"/><span><b>{{breedingOrders[id].name}}</b><span>{{requirement(id)}}</span><span>{{orderDone(s,id)?'Выполнен':breedingOrders[id].fee+' → '+breedingOrders[id].reward+' мон.'}}</span></span><strong>{{orderDone(s,id)?'✓':'›'}}</strong>
   </button>
  </template>
  <template v-else>
   <button v-if="order" @click="choose('orders')">← Все заказы</button>
   <h3 v-if="order">{{order.name}}</h3>
   <p class="nursery-note">Выбери двух сытых животных одного вида. Первый передаёт специализацию.</p>
   <label class="nursery-pick">Первый родитель
    <div><Icon v-if="primary" :n="primary.cow?16:4" :breed="primary.breed"/><select aria-label="Первый родитель" :value="primary?.id??0" @change="leader=Number(($event.target as HTMLSelectElement).value);mate=0"><option v-if="!primaryList.length" :value="0">Нет подходящего</option><option v-for="a in primaryList" :key="a.id" :value="a.id">{{option(a)}}</option></select></div>
    <span v-if="primary" :class="{hungryParent:firstState==='hungry'}">{{firstState!=='hungry'?'Сыт':'Нужно покормить'}}</span>
   </label>
   <label class="nursery-pick">Второй родитель
    <div><Icon v-if="partner" :n="partner.cow?16:4" :breed="partner.breed"/><select aria-label="Второй родитель" :value="partner?.id??0" @change="mate=Number(($event.target as HTMLSelectElement).value)"><option v-if="!partnerList.length" :value="0">Нет подходящего</option><option v-for="a in partnerList" :key="a.id" :value="a.id">{{option(a)}}</option></select></div>
    <span v-if="partner" :class="{hungryParent:secondState==='hungry'}">{{secondState!=='hungry'?'Сыт':'Нужно покормить'}}</span>
   </label>
   <div v-if="primary&&partner&&terms" class="nursery-preview">
    <Icon :n="primary.cow?16:4" :breed="order?.breed??undefined"/><div><b>{{order?.breed?breeds[order.breed].name:name(primary.cow)}} · поколение {{generation}}</b><span>{{traitName(primary.trait)}}</span><span>{{sec(terms.duration)}} · {{terms.fee}} мон.<template v-if="order"> → {{order.reward}} мон.</template></span></div>
   </div>
   <p v-if="!order&&primary?.breed" class="nursery-note">Редкий родитель передаст специализацию, но потомство для стада — обычной породы. Редкие линии доступны в заказах.</p>
   <p v-if="error" class="nursery-note">{{error}}</p>
   <button class="nursery-action" :disabled="!!error" @click="start">{{terms?'Начать · '+terms.fee+' мон.':'Начать разведение'}}</button>
  </template>
 </template>
 <p v-if="message" class="nursery-message" role="status">{{message}}</p>
</section>
</template>
<style>
.nursery{display:grid;gap:6px;min-height:0}.nursery h3{margin:0;color:#ffe4a4;font-size:14px}.nursery p{margin:0!important}.nursery .nursery-tabs{display:flex;gap:5px}.nursery .nursery-tabs button{flex:1;font-size:12px;min-height:38px}.nursery button[aria-pressed=true]{background:#316848;border-color:#bdda87}.nursery-note{font-size:11px;color:#c7e6d4;font-weight:500;line-height:1.35}.nursery-order,.nursery-title,.nursery-preview{display:flex;gap:7px;align-items:center;text-align:left}.nursery-title,.nursery-preview{padding:7px;border-radius:9px;background:#0a4140}.nursery-order>i,.nursery-title>i,.nursery-preview>i{width:36px;flex:none}.nursery-order>span,.nursery-title>div,.nursery-preview>div{flex:1;min-width:0}.nursery-order span span,.nursery-title span,.nursery-preview span{display:block;font-size:11px;font-weight:500;color:#c5e7d4}.nursery-order strong{font-size:18px;color:#c6efa1}.nursery .nursery-order:disabled{opacity:.8;background:#2e5840}.nursery-pick{display:grid;gap:2px;background:#0b4542;padding:5px;border-radius:8px;font-size:11px;color:#ffdfa0}.nursery-pick>div{display:flex;align-items:center;gap:4px}.nursery-pick i{width:32px}.nursery-pick select{width:100%;min-width:0;border:1px solid #b3c37c88;border-radius:7px;padding:6px 3px;min-height:36px;color:#fff4d8;background:#123834;font:600 12px system-ui}.nursery-pick>span{color:#afe99e}.nursery-pick .hungryParent{color:#ffc78b}.nursery-result{display:flex;justify-content:space-between;gap:4px;font-size:12px}.nursery-result b{color:#ffe1a2;white-space:nowrap}.nursery-parents,.nursery p{font-size:12px}.nursery progress{width:100%;height:9px;accent-color:#b9d976}.nursery .nursery-action{background:linear-gradient(#33714d,#1d493c);font-size:13px}.nursery .nursery-cancel{background:#70472f;border-color:#cf9868;font-size:12px}.nursery-message{color:#ffe1a0}
</style>
