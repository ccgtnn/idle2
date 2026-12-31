<script setup lang="ts">
import {type Garden,canHarvest,night} from './index'
import {unlocked,label,growMs} from './catalog'
import FlowerArt from './FlowerArt.vue'
import GardenDecor from './GardenDecor.vue'
defineProps<{s:Garden,selected:number|null,moving:number|null,view:boolean,placing:boolean,decorMode:boolean,decorChoice:number|null}>()
const emit=defineEmits<{select:[i:number],view:[]}>()
</script>
<template>
 <div class="terrace" :class="{night:night(s),clean:view,placing}">
  <div class="garden-landscape"></div>
  <div class="moonlight"></div>
  <div class="location-mark"><b>Цветочная поляна</b><small>{{night(s)?'☾ Ночной сад':'☀ День'}} · {{s.capacity}} мест</small></div>
  <button class="view-toggle" :aria-label="view?'Показать разметку':'Любоваться садом'" @click="emit('view')">{{view?'⊞':'✧'}}</button>
  <div class="plots" :class="{decoration:decorMode}">
   <button v-for="(f,i) in s.cells" :key="i" class="plot" :class="{locked:!unlocked(s.capacity,i),empty:!f,selected:selected===i,moving:moving===i,planted:f?.kind==='flower'}"
    :style="{left: [19,31,69,81][i%4]+'%',top:[38,51.5,65,78.5][Math.floor(i/4)]+'%'}"
    :aria-label="f?label(f.cultivar)+' · '+(i+1):unlocked(s.capacity,i)?'Свободное место '+(i+1):'Закрытое место '+(i+1)"
    :disabled="view" @click="emit('select',i)">
    <span v-if="f?.kind==='flower'" class="soil"></span>
    <FlowerArt v-if="f?.kind==='flower'" :id="f.cultivar" :growth="Math.min(1,Math.max(0,1-(f.readyAt-s.clock)/growMs(f.cultivar)))"/>
    <span v-if="f?.kind==='flower'&&canHarvest(f,s.clock)" class="harvest-mark" aria-hidden="true">✦</span>
    <span v-else-if="f?.kind==='flower'&&f.readyAt>s.clock" class="growth-mark">{{Math.ceil((f.readyAt-s.clock)/1000)}} с</span>
    <span v-else-if="!f" class="plot-mark">{{unlocked(s.capacity,i)?'+':'·'}}</span>
   </button>
  </div>
  <GardenDecor :decor="s.decor" :selected="selected" :moving="moving" :show="decorMode" :choice="decorChoice" :view="view" @select="emit('select',$event)"/>
  <span v-for="i in 4" :key="i" class="firefly" :style="{'--fly':i}"></span>
  <span class="butterfly butterfly-a" aria-hidden="true"></span><span class="butterfly butterfly-b" aria-hidden="true"></span>
 </div>
</template>
