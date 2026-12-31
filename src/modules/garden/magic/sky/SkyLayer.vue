<script setup lang="ts">
import {computed} from 'vue'
import {forecastSky,countdown} from './catalog'
import {wingArt} from '../assets'
const props=defineProps<{now:number,last:number,clean:boolean}>()
defineEmits<{open:[]}>()
const event=computed(()=>forecastSky(props.now,props.last))
</script>
<template>
 <template v-if="event.active">
  <div class="veil" :class="'sky'+event.sky.path" aria-hidden="true"></div>
  <button v-if="event.available&&!clean" class="summon" aria-label="Открыть аномалию" :style="{color:event.sky.tint}" @click="$emit('open')">
   <img :src="wingArt(event.sky.id)" alt="">
   <span>{{event.sky.title}}<small>{{countdown(event.until-now)}} · Ловить ›</small></span>
  </button>
 </template>
</template>
<style scoped>
.veil{position:absolute;inset:0;pointer-events:none;z-index:1}
.sky1{background:radial-gradient(ellipse at 30% 0%,#ffbe4566,transparent 52%),repeating-linear-gradient(112deg,transparent 0 12%,#ffb82f22 14%,transparent 19%)}
.sky2{background:linear-gradient(115deg,transparent 15%,#4cffdc66 30%,transparent 38%,#7b9cff66 55%,transparent 64%,#76ffe133 70%,transparent 85%);mask-image:linear-gradient(#000,transparent 74%)}
.sky3{background:radial-gradient(ellipse at 70% 0%,#d265ff88,transparent 55%),linear-gradient(#47226666,transparent 65%)}
.summon{position:absolute;top:3%;left:43%;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:4px;font:clamp(13px,3.2cqw,18px) Georgia,serif;background:#0c2422e8;border:1px solid currentColor;border-radius:14px;padding:4px 6px;white-space:nowrap}
.summon img{width:9cqw;height:9cqw;object-fit:contain;animation:glide 3s ease-in-out infinite}
.summon small{display:block;font:clamp(11px,2.5cqw,14px) system-ui;color:#fff3cb}
@keyframes glide{0%,100%{transform:translateY(2px) rotate(-7deg)}50%{transform:translateY(-2px) rotate(6deg)}}
@media(prefers-reduced-motion:reduce){.summon img{animation:none}}
</style>
