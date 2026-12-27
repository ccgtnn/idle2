<script setup lang="ts">
import {computed} from 'vue'
import {review,type ExpeditionFight} from './review'

const props=defineProps<{fight:ExpeditionFight,owned:number,title:string}>()
defineEmits<{edit:[slot:number]}>()
const result=computed(()=>review(props.fight,props.owned))
const time=(tick:number)=>(tick/10).toFixed(1).replace('.',',')+' с'
</script>
<template>
  <section class="recap">
    <div class="banner">
      <h2>{{result.heading}}</h2>
      {{title}} · {{time(fight.t)}}
    </div>
    <div v-if="result.survivors" class="health">
      <div>Врагов осталось {{result.survivors}} из {{result.count}}<b>Здоровье {{result.health}}</b></div>
      <div class="track"><i :style="{width:result.percent+'%'}"/></div>
    </div>
    <ol v-if="result.moments.length" aria-label="Ключевые моменты">
      <li v-for="(m,i) in result.moments" :key="i"><time>{{time(m.tick)}}</time>{{m.text}}</li>
    </ol>
    <div v-if="result.advice" class="tip">
      {{result.advice}}
      <button @click="$emit('edit',result.focus)">Изменить отряд</button>
    </div>
  </section>
</template>
<style scoped>
.recap{color:#e3edf1;font-size:14px}
.banner{background:linear-gradient(#071b2a9e,#091e2b),var(--field) center 44%/cover;text-align:center;padding:18px 10px 12px;color:#cedee0}
h2{margin:0 0 4px;color:#ffe2a2;font:26px Georgia}
.health,ol,.tip{margin:10px 12px}
.health div{display:flex;justify-content:space-between;gap:6px;font-size:13px}
.health b{color:#ffb69c}
.track{background:#382e32;height:6px;margin-top:7px;border-radius:6px;overflow:hidden}
.track i{background:#e08b71}
ol{list-style:none;padding:0}
li{display:grid;grid-template-columns:52px 1fr;gap:6px;padding:6px 0;border-top:1px solid #28424b}
time{color:#90dbca;font-variant-numeric:tabular-nums}
.tip{background:linear-gradient(125deg,#18383c,#112c3d);padding:12px;border:1px solid #557573;border-radius:14px}
button{display:block;margin-top:10px;min-height:44px;width:100%;border-radius:10px;color:#ffdf99;border:1px solid #a08655;background:#102736;font-weight:bold;cursor:pointer}
</style>
