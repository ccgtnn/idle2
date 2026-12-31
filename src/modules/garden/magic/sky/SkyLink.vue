<script setup lang="ts">
import {computed} from 'vue'
import {forecastSky,countdown} from './catalog'
import {wingArt} from '../assets'
const props=defineProps<{now:number,last:number}>()
const e=computed(()=>forecastSky(props.now,props.last))
const target=computed(()=>e.value.available?e.value.sky:e.value.next)
</script>
<template>
 <button class="line-item" aria-label="Аномалии сада">
  <img :src="wingArt(target.id)" alt="">
  <span><b :style="{color:target.tint}">Аномалии сада</b><small>{{target.title}} · {{e.available?'ещё ':'через '}}{{countdown((e.available?e.until:e.again)-now)}}</small></span>›
 </button>
</template>
