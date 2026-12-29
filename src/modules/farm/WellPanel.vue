<script setup lang="ts">
import {computed,ref} from 'vue'
import type {Farm} from './farm-state'
import {plotCount,plotLimit} from './field-crops'
import {fieldQuote,plantBatch,type Crop} from './field-plan'
import {hasMastery} from './mastery'
import {stat} from './inventory'
import {refill,refillTime,irrigationUnlocked,setIrrigation,setAutoSow} from './water'
import {sec} from './layout'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm}>()
const emit=defineEmits<{act:[error:string,message:string],save:[]}>()
const capacity=computed(()=>stat(p.s,'well'))
const grass=computed(()=>{void p.s.tick;return fieldQuote(p.s,'grass')})
const wheat=computed(()=>fieldQuote(p.s,'wheat'))
const options=computed(()=>[
 {crop:'grass' as const,title:'Трава',icon:72,...grass.value},
 {crop:'wheat' as const,title:'Пшеница',icon:22,...wheat.value}
])
type Option=typeof options.value[number]
const notice=ref(''),until=ref(0)
let pressed:Option|undefined
function sow(option:Option){
 const shown=pressed?.crop===option.crop?pressed:option
 pressed=undefined
 const error=plantBatch(p.s,option.crop,shown)
 notice.value=error||option.title+' ×'+shown.count+' · '+(shown.cost?'воды −'+shown.cost:'бесплатно')
 until.value=p.s.tick+25
 if(!error)emit('save')
}
function toggle(crop:Crop){
 const s=p.s
 const error=crop==='grass'?setIrrigation(s,!s.irrigation):setAutoSow(s,!s.autoSow)
 if(!error)emit('save')
}
</script>
<template>
<section class="field-plan" aria-label="Быстрый посев">
 <div class="plot-info"><span>Вода <b>{{s.water}}/{{capacity}}</b></span><span>Занято <b>{{plotCount(s)}}/{{plotLimit}}</b></span></div>
 <div class="plot-actions">
  <button v-for="o in options" :key="o.crop" :data-plant="o.crop" :disabled="!o.count"
   :aria-label="o.crop==='grass'?'Трава для стада':'Посеять ряд пшеницы'"
   @pointerdown="pressed=o" @pointercancel="pressed=undefined" @keydown="pressed=undefined" @click="sow(o)">
   <span><Icon :n="o.icon"/>{{o.title}}<b v-if="o.count">×{{o.count}}</b></span>
   <span class="plant-cost">{{o.reason||(o.cost?'Вода −'+o.cost:'Бесплатно')}}</span>
  </button>
 </div>
 <div class="plot-note" role="status">{{s.tick<until?notice:s.season.active==='rain'?'Дождь · вода не расходуется':'Трава для голодных · до 3 за раз'}}</div>
</section>
<button :disabled="!!s.refill||s.water>=capacity" @click="emit('act',refill(s),'Набираем воду · '+sec(s.refill))">{{s.refill?'Набираем воду · '+sec(s.refill):s.water>=capacity?'Колодец полон':'Набрать воду · '+refillTime(s)/10+' с'}}</button>
<button v-if="hasMastery(s,'well','b')" class="perk-switch" :aria-pressed="s.autoSow" aria-label="Автопосев пшеницы" @click="toggle('wheat')">Автопосев пшеницы · {{s.autoSow?'вкл.':'выкл.'}}</button>
<button v-if="irrigationUnlocked(s)" class="perk-switch" :aria-pressed="s.irrigation" aria-label="Автополив" @click="toggle('grass')">Автополив травы · {{s.irrigation?'вкл.':'выкл.'}}</button>
</template>
<style>
.compact article.well{width:min(82%,300px);max-height:58cqh;top:21%}
.field-plan{padding:7px;border:1px solid #528876;background:#073c3ad9;border-radius:12px;flex:none}
.plot-info,.plot-actions span{display:flex;align-items:center;justify-content:space-between;gap:3px}
.plot-info{font-size:12px;color:#cef3dd;margin:0 3px 6px}
.plot-info b,.plot-actions b{color:#ffe298}
.plot-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.compact .plot-actions button{padding:4px 1px;min-height:52px;font-size:13px;line-height:1.2}
.compact .plot-actions button:not(:disabled){background:linear-gradient(#277154,#14543f)}
.compact .plot-actions button:disabled{opacity:.8;border-color:#639684;background:#0a3835}
.plot-actions span{justify-content:center}
.compact .plot-actions i{width:21px}
.plot-actions .plant-cost{margin-top:2px;font-size:11.5px;color:#d0f6ed}
.plot-note{font-size:12px;text-align:center;padding-top:6px;color:#f9e6b6}
@container (max-width:350px){.compact .plot-actions i{width:17px}.compact .plot-actions button{font-size:12px}}
</style>
