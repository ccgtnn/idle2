<script setup lang="ts">
import type {Garden} from './index'
import {ornaments,decorSlots} from './catalog'
const p=defineProps<{s:Garden,chosen:number|null,hasPlace:boolean}>()
const free=(id:number)=>decorSlots.filter((d,i)=>d.decor===id&&p.s.decor[i]===null).length
const emit=defineEmits<{choose:[id:number]}>()
</script>
<template>
 <h2>Украшения</h2><p class="hint">{{hasPlace?'Выбери подходящее украшение или другую площадку.':'Выбери украшение, затем подсвеченную площадку аллеи.'}}</p>
 <div class="item-grid"><button v-for="(d,i) in ornaments" :key="d.name" class="seed-card" :class="{chosen:chosen===i}" :disabled="!free(i)||(s.coins<d.price&&!s.decorStock[i])" :aria-label="'Установить '+d.name" @click="emit('choose',i)"><span class="decor-art" :class="'decor-'+i"></span><span>{{d.name}}</span><small>{{s.decorStock[i]?'В запасе · '+s.decorStock[i]:d.price+' ◈'}}</small><small>{{free(i)?'Свободно мест · '+free(i):'Все площадки заняты'}}</small></button></div>
 <p class="subtle">Скамейки и фонари стоят у дорожки, фонтан на круглой площадке, мозаика в мощении. Клумбы всегда остаются свободными для цветов.</p>
</template>
