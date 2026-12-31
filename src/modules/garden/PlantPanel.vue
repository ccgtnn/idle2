<script setup lang="ts">
import {computed} from 'vue'
import type {Garden} from './index'
import {variants,label,tier,seedPrice,tiers} from './catalog'
import FlowerArt from './FlowerArt.vue'
const p=defineProps<{s:Garden,chosen:number|null,hasPlot:boolean}>()
const emit=defineEmits<{choose:[id:number],buy:[id:number]}>()
const owned=computed(()=>variants.filter(i=>p.s.seeds[i]>0))
const basics=variants.filter(i=>i%5===0)
</script>
<template>
 <h2>Семена</h2><p class="hint">{{hasPlot?'Выбери цветок для свободной клумбы.':'Выбери семена, затем свободную клумбу на поляне.'}}</p>
 <p v-if="!owned.length" class="hint">Собери семена зрелых цветов или загляни в лавку.</p>
 <div class="item-grid">
  <button v-for="id in owned" :key="id" class="seed-card" :aria-label="'Выбрать '+label(id)" :class="{chosen:chosen===id}" @click="emit('choose',id)">
   <FlowerArt :id="id"/><span>{{label(id)}}</span><small>{{tiers[tier(id)]}} · {{s.seeds[id]}} шт.</small>
  </button>
 </div>
 <h3>Лавка семян</h3>
 <div class="shop-list">
  <div v-for="id in basics" :key="id" class="shop-row"><FlowerArt :id="id"/><span>{{label(id)}}</span><button :aria-label="'Купить '+label(id)" :disabled="s.coins<seedPrice(id)||s.seeds[id]>=999" @click="emit('buy',id)">{{seedPrice(id)}} ◈</button></div>
 </div>
</template>
