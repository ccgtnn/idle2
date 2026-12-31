<script setup lang="ts">
import {computed,ref} from 'vue'
import {art,wingArt} from './assets'
import {rareId,species} from './rare'
import {resources,seconds,wings} from './catalog'
import {awaken,requirements,giftNames,giftPlan,prepareGift} from './gifts'
import {brewMs,canStart,fromSource,recipes,grades,places,occupied,pending} from './lab'
import type {Action} from './useGrove'
import type {Grove} from './state'
const p=defineProps<{s:Grove,i:number,act:Action}>()
const emit=defineEmits<{trap:[],brew:[id:number]}>()
const f=computed(()=>p.s.beds[p.i]!)
const wing=computed(()=>rareId(f.value.bloom))
const visitor=computed(()=>species(wing.value)!)
const selected=ref<1|2>(1)
const cost=computed(()=>requirements(p.s,p.i,selected.value))
const plan=computed(()=>giftPlan(p.s,p.i,selected.value))
const route=computed(()=>f.value.gift||selected.value)
</script>
<template>
 <section class="gifts">
  <h3>Четвёртая ступень</h3>
  <div v-if="!f.gift" class="seg"><button v-for="n in ([1,2] as const)" :key="n" :aria-pressed="selected===n" @click="selected=n">{{giftNames[n]}}</button></div>
  <div class="gift-art">
   <img :src="route===1?wingArt(wing):art('bottle',f.bloom)" alt="">
   <div v-if="route===1"><b :style="{color:visitor.color}">{{visitor.name}}</b><small>Редкая бабочка даёт два флакона за одну варку. Подойдут «{{recipes[f.bloom].name}}» и «{{recipes[visitor.second].name}}».</small></div>
   <div v-else><b>Живой источник</b><small>Четыре сбора дают настой «{{recipes[f.bloom].name}}» без бабочки и материалов. Общий сбор пропускает это растение.</small></div>
  </div>
  <template v-if="cost">
   <button v-for="x in cost.flasks" :key="x.id" class="line-item" @click="emit('brew',x.id)">
    <img :src="art('bottle',x.id)" alt=""><span><b>{{recipes[x.id].name}} ×1</b>
    <small :class="{missing:x.slot<0&&!pending(s,x.id)}">{{x.slot<0?(pending(s,x.id)?'Уже в работе':'Нет флакона · К рецепту'):grades[x.slot%5].name+' · В запасе'}}</small></span>›
   </button>
   <div v-if="plan" class="need">
    <b>Варка для развития</b>
    <small>{{plan.ids.map(k=>wings[k]).join(' · ')}}</small>
    <small>{{plan.materials.flatMap((n,k)=>n?[resources[k]+' ×'+n]:[]).join(' · ')}}</small>
    <button class="secondary wide" @click="act(()=>prepareGift(s,i,selected),'Недостающие настои в работе.')">Приготовить недостающие · {{plan.ids.length}}</button>
   </div>
   <div class="material-cost"><span v-for="x in cost.items" :key="x.k" :class="{missing:x.have<x.amount}">{{resources[x.k]}} · {{x.have}}/{{x.amount}}</span></div>
   <p class="hint">Выбор навсегда. Расходуются два настоя низшей доступной ступени и указанные материалы.</p>
   <button class="primary wide" :disabled="!cost.ready" @click="act(()=>awaken(s,i,selected),'Открыто · '+giftNames[selected])">Открыть · {{giftNames[selected]}}</button>
  </template>
  <template v-else-if="f.gift===1">
   <button class="primary wide" @click="emit('trap')">К ловушке · {{visitor.name}}</button>
   <small>Полёт занимает вдвое больше времени. В лаборатории · {{s.wings[wing]}}</small>
  </template>
  <template v-else>
   <div class="meter"><span :style="{width:Math.min(100,f.stored*25)+'%'}"></span></div>
   <small>Накоплено · {{f.stored}}. Для настоя нужно 4{{f.hold?' · В очереди':occupied(s)>=places?' · Очередь заполнена':''}}</small>
   <button class="primary wide" :disabled="!!f.hold||f.stored<4||!canStart(s,f.bloom)" @click="act(()=>fromSource(s,i),s.job?'Урожай зарезервирован.':'Потрачено 4 сбора. Настой готовится.')&&emit('brew',f.bloom)" >{{s.job?'В очередь из урожая':'Настоять из урожая'}} · {{seconds(brewMs(s,f.bloom))}}</button>
  </template>
 </section>
</template>
<style scoped>
.gifts{border-top:1px solid #aab67e60;margin-top:10px}
.gift-art{display:flex;align-items:center;gap:12px;padding:12px;background:radial-gradient(ellipse at 18% 26%,#495358,#142c2b 70%);border:1px solid #9cb28a59;border-radius:15px;margin:10px 0}
.gift-art img{width:30%;object-fit:contain;max-height:100px}
.gift-art b{font:20px Georgia,serif}
.gifts .line-item{padding:6px 0}
</style>
