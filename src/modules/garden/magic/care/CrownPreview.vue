<script setup lang="ts">
import {computed,ref} from 'vue'
import type {Plant} from '../state'
import {plantName} from '../evolution'
import {paths,maxXP,points} from './effects'
import {crowns,crownOf} from './crowns'
import PlantPortrait from '../PlantPortrait.vue'

const props=defineProps<{plant?:Plant,path:number}>()
const opened=ref(false)
const chosen=ref(1)
const showing=computed(()=>opened.value?chosen.value:props.path)
const xp=computed(()=>props.plant?points(props.plant,showing.value):0)
function toggle(){
 chosen.value=props.path
 opened.value=!opened.value
}
</script>
<template>
 <div class="looks">
  <button class="reveal" :aria-expanded="opened" aria-label="Примерка обликов" @click="toggle">
   <PlantPortrait :plant="plant" :preview="showing"/>
   <span><b>{{crowns[showing]}}</b><small>{{opened?'Свернуть примерку':'Примерить облики · III ступень'}}</small></span>
   <span aria-hidden="true">{{opened?'−':'+'}}</span>
  </button>
  <section v-if="opened" class="studio">
   <div class="compare" :class="'glow'+chosen">
    <figure><PlantPortrait :plant="plant"/><figcaption>Сейчас</figcaption></figure>
    <span aria-hidden="true">›</span>
    <figure><PlantPortrait :plant="plant" :preview="chosen"/><figcaption>{{crowns[chosen]}}</figcaption></figure>
   </div>
   <div class="seg"><button v-for="k in 3" :key="k" :aria-label="'Примерить · '+paths[k]" :aria-pressed="chosen===k" @click="chosen=k">{{paths[k]}}</button></div>
   <small v-if="plant">{{plantName(plant)}} · {{crownOf(plant)===chosen?'Облик активен':xp===maxXP?'Открыто. Включи ветку «'+paths[chosen]+'»':xp+' / '+maxXP+' опыта в ветке «'+paths[chosen]+'»'}}</small>
   <small v-else>Пример на Инеевом древе. Облик открывается за 30 опыта в выбранной ветке.</small>
   <small>Примерка бесплатна и не меняет активную ветку.</small>
  </section>
 </div>
</template>
<style scoped>
.looks{border-radius:14px;border:1px solid #c7ae664a;background:#10241e69;margin:9px 0;overflow:hidden}
.reveal{display:flex;align-items:center;width:100%;padding:6px 11px;gap:10px;background:none;color:#f6d689;text-align:left}
.reveal img{width:44px;height:43px}
.reveal span:first-of-type{flex:1}
.reveal span:last-child{font-size:22px}
.studio{padding:0 9px 11px;text-align:center}
.compare{display:grid;grid-template-columns:1fr 12px 1fr;align-items:center;background:radial-gradient(ellipse 36% 58% at 76% 48%,var(--glow),transparent),radial-gradient(ellipse 35% 55% at 22% 52%,#416852,transparent),#0d221f;border-radius:12px;padding:10px 0;color:#ffe8b9}
.glow1{--glow:#956526}
.glow2{--glow:#216593}
.glow3{--glow:#713a83}
figure{margin:0;min-width:0}
.compare img{width:96%;aspect-ratio:1;max-width:154px;object-fit:contain;filter:drop-shadow(0 4px 4px #061412)}
.compare img[data-crown]{padding:0 11% 3%}
figcaption{font:14px Georgia,serif}
.seg{margin:7px 0}
.seg button{min-height:38px}
</style>
