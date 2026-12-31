<script setup lang="ts">
import DoseEffect from '../experiments/DoseEffect.vue'
import {computed,ref,watch} from 'vue'
import {art,wingArt} from '../assets'
import {resources} from '../catalog'
import {inventory} from '../experiments/catalog'
import {wingNames} from '../rare'
import {opponents,thorn,stats} from '../trial/battle'
import {baseHP,charge,recover,branches,camp,scout,retry,travel,spent,route,dose,restNames,type Trek} from './route'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
const p=defineProps<{s:Grove,run:Trek,act:Action,hp:number,energy:number}>()
const rest=ref(0),slot=ref(-1),choice=ref(0)
const fork=computed(()=>p.run.legs.length===1)
const k=computed(()=>fork.value?choice.value:route(p.run))
const place=computed(()=>branches[k.value])
const foe=computed(()=>fork.value?place.value.foe:thorn)
const stock=computed(()=>inventory(p.s))
const max=computed(()=>stats(dose(slot.value)).hp)
const options=computed(()=>restNames.map((name,i)=>{
 const v=camp(p.hp,p.energy,i,baseHP)
 return {name,hp:Math.max(1,Math.round(v.hp*max.value/baseHP)),energy:v.energy}
}))
const forecast=ref('')
watch([slot,rest,choice],()=>{forecast.value=''})
function preview(){
 const best=scout(p.s,foe.value,rest.value,slot.value)
 forecast.value=best?'Можно победить на ходу '+best.turn+'. Останется '+best.hp+' ОЗ из '+max.value+'.':
 'За 8 ходов победить не получится. Смени отдых или зелье. Можно переиграть предыдущий бой, чтобы сохранить больше сил.'
}
function next(){
 p.act(()=>travel(p.s,foe.value,rest.value,slot.value),'','Проверь, остался ли флакон.')
}
</script>
<template>
 <div class="camp">
  <div class="fork" v-if="fork">
   <button v-for="(branch,i) in branches" :key="i" :aria-label="branch.name" :aria-pressed="i===choice" @click="choice=i">
    <img :src="art('boss',branch.foe)" alt=""><b>{{branch.name}}</b>
    <small>{{s.journey.best[i]?'★ '+s.journey.best[i]+' ход.':'Не пройдено'}}</small>
   </button>
  </div>
  <p class="hint"><b>{{opponents[foe].name}} · {{opponents[foe].hp}} ОЗ</b>{{fork?place.hint:'При половине здоровья меняет облик. Береги заслон для Шипов ярости.'}}</p>
  <div class="prize">
   <img :src="wingArt(place.wing)" alt="">
   <div><b>{{place.name}}</b>
    <small>{{s.journey.best[k]?'Первая награда получена':'Первая победа · '+resources[place.material]+' ×6'}}</small>
    <small>{{s.journey.rare[k]?'✓ Бабочка получена':spent(run)<0?'С вредным зельем · '+wingNames[place.wing]:spent(run)%5<3?'За победу · '+wingNames[place.wing]:'Для бабочки нужно вредное зелье'}}</small>
   </div>
  </div>
  <h3>Привал · {{hp}} ОЗ · ✦ {{energy}}</h3>
  <div class="rest">
   <button v-for="(v,i) in options" :key="i" :aria-pressed="i===rest" :aria-label="v.name" @click="rest=i">
    <b>{{v.name}}</b><small>{{i?'До +'+charge+' энергии':'До +'+recover+' ОЗ'}}</small>
    <strong>ОЗ {{v.hp}}/{{max}} · ✦ {{v.energy}}</strong>
   </button>
  </div>
  <template v-if="spent(run)<0&&stock.length">
   <select aria-label="Зелье на следующий бой" v-model="slot">
    <option :value="-1">Без зелья</option>
    <option v-for="v in stock" :key="v.k" :value="v.k">{{v.label}} ×{{v.n}}</option>
   </select>
   <small v-if="slot>=0" :class="slot%5<3?'red':'green'"><DoseEffect :sample="dose(slot)!"/> на один бой. Флакон будет потрачен при выходе с привала.</small>
   <small v-else>Можно взять один флакон на весь поход. Зелья до ступени мастера вредят отряду.</small>
  </template>
  <p v-else class="hint">{{spent(run)>=0?'Флакон уже использован. Эффект закончился.':'Флаконов нет. Можно продолжить так или вернуться в лабораторию за настоем.'}}</p>
  <button class="secondary wide" @click="preview">Разведка · Проверить без расхода</button>
  <small v-if="forecast" class="prediction" role="status">{{forecast}}</small>
  <button class="primary wide" @click="next">{{slot<0?'В бой':'Потратить 1 флакон и в бой'}} · {{opponents[foe].name}}</button>
  <button class="text-btn" @click="act(()=>retry(s),'')">Переиграть бой до привала</button>
 </div>
</template>
<style scoped>
.fork,.rest{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:8px 0}
.rest{grid-template-columns:repeat(2,minmax(0,1fr))}
.fork button,.rest button{display:flex;flex-direction:column;justify-content:center;align-items:center;padding:8px 3px;color:#f7e6bc;background:#112e27;border-radius:13px;border:1px solid #aec79852;font-size:clamp(12px,3vw,14px)}
.camp button[aria-pressed=true]{background:radial-gradient(ellipse at top,#596438,#233f32);border-color:#e2c474}
.fork img{width:92%;height:clamp(58px,16vw,88px);object-fit:contain;margin-bottom:6px}
.fork b{margin-bottom:auto}
.fork small{font-size:11px}
.rest strong{margin-top:7px;font-size:12px;color:#caedae}
.prize{display:flex;gap:11px;align-items:center;background:linear-gradient(100deg,#3d4532,#132f2d);border:1px solid #a3945a70;border-radius:12px;padding:8px;color:#ffe0a0}
.prize img{width:17%;height:55px;object-fit:contain}
select{width:100%;min-height:41px;font:inherit;font-size:13px;background:#112f2b;border:1px solid #98a78088;color:#ffe8b1;border-radius:10px;padding:6px}
.camp .prediction{color:#ffdd97;padding:6px 0}
.camp .red{color:#ffb699}
.camp .green{color:#b1edaa}
</style>
