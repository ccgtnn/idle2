<script setup lang="ts">
import {computed} from 'vue'
import type {Garden} from './index'
import {exhibitions,exhibitionStats,qualifies} from './exhibitions'
const p=defineProps<{s:Garden}>()
const emit=defineEmits<{claim:[id:number]}>()
const stats=computed(()=>exhibitionStats(p.s))
</script>
<template>
 <h2>Выставки</h2>
 <p class="hint">Создавай красивые композиции из цветущих растений. Каждая выставка награждает один раз, цветы остаются в саду.</p>
 <div class="show-list">
  <article v-for="(e,i) in exhibitions" :key="e.name" class="show-card" :class="{complete:s.awards[i]}">
   <div class="show-title"><div><h3>{{e.name}}</h3><p>{{e.description}}</p></div><span class="medal" :class="{won:s.awards[i]}">✿</span></div>
   <div v-for="r in e.requirements" :key="r.key" class="show-progress">
    <div><span>{{r.label}}</span><b>{{Math.min(stats[r.key],r.target)}} / {{r.target}}</b></div>
    <div class="show-track"><i :style="{width:Math.min(1,stats[r.key]/r.target)*100+'%'}"></i></div>
   </div>
   <button class="wide" :class="s.awards[i]?'secondary':'primary'" :disabled="s.awards[i]||!qualifies(stats,i)" :aria-label="'Получить награду · '+e.name" @click="emit('claim',i)">{{s.awards[i]?'✓ Награда получена':'Награда · '+e.reward+' ◈'}}</button>
  </article>
 </div>
</template>
