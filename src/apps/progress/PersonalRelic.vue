<script setup lang="ts">
import {computed} from 'vue'
import {relicFor,relicLevel,type RelicAction} from '../../core/relics'
import type {Id,Progress} from '../../modules/heroes'
import GildedFrame from './GildedFrame.vue'
const props=defineProps<{hero:Id,unit?:Progress,busy:boolean,message:string}>()
const emit=defineEmits<{action:[kind:RelicAction]}>()
const relic=computed(()=>relicFor(props.hero))
const locked=computed(()=>(props.unit?.level??0)<relicLevel)
const active=computed(()=>props.unit?.relic==='equipped')
const action=computed<RelicAction>(()=>active.value?'remove':props.unit?.relic==='stored'?'equip':'awaken')
</script>
<template>
 <section v-if="relic" class="personal" :class="{active,locked}" :style="{'--relic':relic.color}" aria-label="Личный артефакт">
  <GildedFrame/>
  <div class="identity">
   <div class="seal" aria-hidden="true"><div class="ring"/><span>{{relic.mark}}</span></div>
   <div class="name"><small>Личный артефакт</small><h3>{{relic.name}}</h3><b>{{active?'Пробуждён · надет':unit?.relic?'Хранится':locked?'Откроется на ур. '+relicLevel:'Готов к пробуждению'}}</b></div>
  </div>
  <p>{{relic.effect}}</p>
  <div v-if="locked" class="meter" role="progressbar" aria-label="Уровень пробуждения" :aria-valuenow="unit?.level??0" :aria-valuemin="0" :aria-valuemax="relicLevel">
   <i :style="{width:(unit?.level??0)/relicLevel*100+'%'}"/><span>Ур. {{unit?.level??0}} / {{relicLevel}}</span>
  </div>
  <button v-else :disabled="busy" @click="emit('action',action)">{{active?'Снять артефакт':action==='equip'?'Надеть артефакт':'Пробудить бесплатно'}}</button>
  <div v-if="message" class="notice" role="status">{{message}}</div>
 </section>
</template>
<style scoped>
.personal{position:relative;isolation:isolate;border:1px solid #b59a66;border-radius:14px;padding:23px 13px 15px;background:radial-gradient(ellipse at 12% 15%,color-mix(in srgb,var(--relic) 19%,transparent),transparent 65%),linear-gradient(135deg,#161e36,#080f21);box-shadow:inset 0 0 0 3px #0b1629,inset 0 0 0 4px #c19d604d;color:#e5e6f0;--corner:26px;--accent:var(--relic)}
.personal.active{border-color:var(--relic);box-shadow:inset 0 0 0 3px #0b1629,inset 0 0 0 4px #c19d604d,0 0 17px color-mix(in srgb,var(--relic) 22%,transparent)}
.personal :deep(.diadem){width:28%;left:36%}.identity{display:flex;align-items:center;gap:12px;position:relative;min-width:0}
.seal{position:relative;flex:0 0 62px;height:62px;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--relic) 25%,#0b1022),#090f20 72%);border:1px solid #d8b97f;box-shadow:inset 0 0 0 3px #262338,0 0 14px color-mix(in srgb,var(--relic) 28%,transparent);color:var(--relic)}
.ring{position:absolute;inset:5px;border:1px dashed currentColor;border-radius:50%;opacity:.7}
.seal span{font-family:Georgia,serif;font-size:32px;line-height:1;text-shadow:0 0 8px currentColor}
.locked .seal{filter:saturate(.5);opacity:.77}
.name{min-width:0}
.name h3{font:700 17px/1.15 Georgia,serif;color:#fff0ce;margin:4px 0}
.name small{font-size:11px;color:#c5b99f}.name b{font-size:12px;color:var(--relic)}
p{font-size:13px;line-height:1.45;margin:12px 0;color:#e1e6f5}
.meter{height:23px;border:1px solid #c2a57466;background:#0a1123;border-radius:9px;position:relative;overflow:hidden;text-align:center;color:#fff0ce;font-size:12px;line-height:21px}
.meter i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#8d6640,color-mix(in srgb,var(--relic) 55%,#443758))}
.meter span{position:relative;text-shadow:0 1px 2px #05070e}
button{width:100%;min-height:42px;border-radius:9px;border:1px solid #ba9e76;background:linear-gradient(180deg,#4d3c45,#282138);color:#fff1d7;font-weight:700;padding:8px}
button:disabled{opacity:.55}
.notice{font-size:12px;color:var(--relic);margin-top:7px}
@media(prefers-reduced-motion:no-preference){.active .ring{animation:orbit 28s linear infinite}@keyframes orbit{to{transform:rotate(360deg)}}}
</style>
