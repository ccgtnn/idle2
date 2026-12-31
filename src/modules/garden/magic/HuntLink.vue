<script setup lang="ts">
import {legends} from './legends'
import {wingArt} from './assets'
import type {Grove} from './state'
defineProps<{s:Grove}>()
</script>
<template>
 <button class="hunt-link" aria-label="Звёздная охота">
  <img :src="wingArt(18)" alt="">
  <span><b>Звёздная охота · {{legends.filter(v=>s.caught[v.id]).length}}/4</b><small>{{s.hunts.some(h=>h.path.length)?'Продолжить маршрут':'Проведи бабочку по цветам'}}</small></span>›
 </button>
</template>
<style scoped>
.hunt-link{display:flex;align-items:center;text-align:left;width:100%;gap:10px;background:radial-gradient(ellipse at 15% 15%,#345372,#152832 80%);border:1px solid #a8c9e47d;border-radius:14px;padding:5px 12px 5px 6px;margin:9px 0;color:#ffdb8e}
.hunt-link img{width:57px;height:54px;object-fit:contain}
.hunt-link span{flex:1}
.hunt-link b{font:17px Georgia,serif}
</style>
