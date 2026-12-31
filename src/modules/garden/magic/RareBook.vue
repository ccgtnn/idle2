<script setup lang="ts">
import {computed,ref} from 'vue'
import {rare,rareId,attracts} from './rare'
import {wingArt,art} from './assets'
import {bloom} from './evolution'
import {recipes} from './lab'
import type {Grove} from './state'
const p=defineProps<{s:Grove}>()
const emit=defineEmits<{brew:[id:number],pick:[i:number,id:number]}>()
const idx=ref(0)
const v=computed(()=>rare[idx.value])
const id=computed(()=>rareId(v.value.flower))
const plant=computed(()=>p.s.beds.findIndex(f=>f&&attracts(f)===id.value))
const available=computed(()=>p.s.beds.findIndex(f=>f?.bloom===v.value.flower&&!f.gift))
</script>
<template>
 <section class="rare-list">
  <h3>Редкие бабочки · {{rare.filter(x=>s.caught[rareId(x.flower)]).length}} из {{rare.length}}</h3>
  <div class="tray">
   <button v-for="(r,j) in rare" :key="r.name" :aria-label="r.name" :aria-pressed="idx===j" @click="idx=j">
    <img :src="wingArt(rareId(r.flower))" alt=""><b>{{r.name}}</b><span v-if="s.caught[rareId(r.flower)]" class="tick">✓</span>
   </button>
  </div>
  <h2 :style="{color:v.color}">{{v.name}}</h2>
  <p class="gloss">В лаборатории · {{s.wings[id]}}. Одна бабочка заменяет обычную и даёт два флакона за одну варку.</p>
  <button class="line-item" :disabled="plant<0&&available<0" @click="emit('pick',plant>=0?plant:available,v.flower)">
   <img :src="art('bloom',v.flower)" alt=""><span><b>{{bloom(v.flower)?.name}}</b>
   <small>{{plant>=0?'Приманка активна · место '+(plant+1):available>=0?'Открыть «Редкий зов» на месте '+(available+1):'Нужна эта форма с даром «Редкий зов»'}}</small></span>{{plant>=0||available>=0?'›':''}}
  </button>
  <button class="line-item" v-for="k in [v.flower,v.second]" :key="k" @click="emit('brew',k)">
   <img :src="art('bottle',k)" alt=""><span><b>{{recipes[k].name}}</b><small>К рецепту · ×2</small></span>›
  </button>
 </section>
</template>
<style scoped>
.tick{position:absolute;right:4px;top:4px;border-radius:50%;background:#183724;color:#ffe391;width:17px;height:17px;font-size:12px}.rare-list .tray b{font-size:clamp(11px,3vw,13px)}
.rare-list .tray button[aria-pressed=true]{border-color:#ffe1a0;background:#445e42}
.rare-list .tray img{height:clamp(53px,9vw,92px)}
.rare-list .tray button{position:relative;display:flex;flex-direction:column;align-items:center}
.rare-list .gloss{text-align:center}
</style>
