<script setup lang="ts">
import {computed} from 'vue'
import {wingArt} from '../assets'
import {resources,seconds,title} from '../catalog'
import {wingNames} from '../rare'
import type {Grove} from '../state'
import {baitDelay,baitTrap,full} from '../traps'
import type {Action} from '../useGrove'
import {lure,lures} from './bait'
const p=defineProps<{s:Grove,side:number,act:Action}>()
const c=computed(()=>p.s.cages[p.side])
const active=computed(()=>c.value.bait===undefined?null:lure(p.s,c.value.bait))
const options=computed(()=>lures(p.s,p.side))
</script>
<template>
 <section v-if="active" class="bait-card">
  <img :src="wingArt(active.wing)" alt="">
  <div><b>{{wingNames[active.wing]}} · {{seconds(c.next-s.clock)}}</b>
   <small>Приманка действует. Дальше — {{c.target<0?'по очереди':wingNames[c.target]}}.</small></div>
 </section>
 <details v-else-if="s.experiments.reports.some(Boolean)" class="bait-options">
  <summary>Редкая приманка · {{options.length}}</summary>
  <small v-if="!options.length">На этой поляне нужна стихийная форма из семейства с завершённым заданием алхимика.</small>
  <template v-else>
   <small>{{full(c)?'Сначала забери улов. ':''}}Одна редкая бабочка за {{seconds(baitDelay(c))}}. Текущий полёт заменится, затем ловушка вернётся к прежней цели.</small>
   <div class="bait-card" v-for="r in options" :key="r.id">
    <img :src="wingArt(r.wing)" alt="">
    <div><b>{{wingNames[r.wing]}}</b><small>{{title(r.id)}}</small>
     <small :class="{low:s.materials[r.item]<2}">{{resources[r.item]}} · {{s.materials[r.item]}}/2</small>
     <small :class="{low:!s.wings[r.ingredient]}">{{wingNames[r.ingredient]}} · {{s.wings[r.ingredient]}}/1</small>
     <button class="secondary wide" :aria-label="'Приманить · '+title(r.id)" :disabled="full(c)||s.materials[r.item]<2||!s.wings[r.ingredient]" @click="act(()=>baitTrap(s,side,r.id),'Приманка установлена')">Приманить</button>
    </div>
   </div>
  </template>
 </details>
</template>
<style scoped>
.bait-options summary{cursor:pointer;padding:12px 0;color:#ffdb8e}
.bait-card{display:flex;gap:10px;align-items:center;border:1px solid #c6a96566;background:linear-gradient(115deg,#433952,#19362c 80%);border-radius:14px;padding:10px;margin:8px 0}
.bait-card img{width:25%;height:70px;object-fit:contain}
.bait-card div{flex:1;min-width:0}
.bait-card b{font:17px Georgia,serif;color:#ffe3a1}
.bait-card .low{color:#ffae8c}
</style>
