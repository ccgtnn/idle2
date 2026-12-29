<script setup lang="ts">
import {computed} from 'vue'
const props=defineProps<{level:number,acid?:number}>()
const tier=computed(()=>props.level>10?'radiant':props.level>5?'ruby':'gold')
const count=computed(()=>props.level>10?1:props.level>5?props.level-5:props.level)
</script>
<template>
 <div class="stars" role="img" :class="tier" :aria-label="'Уровень '+level+(acid?' · Кислота':'')">
  <svg v-for="i in count" :key="i" viewBox="0 0 32 32" aria-hidden="true">
   <path d="M16 2 20 11 30 12 22.5 19 25 29 16 24 7 29 9.5 19 2 12 12 11Z" fill="currentColor" stroke="#361a11" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/>
   <path fill="#fff" opacity=".8" d="M16 2 16 16 12 11ZM2 12 16 16 9.5 19ZM16 16 25 29 16 24Z"/>
   <path fill="#8f280c" opacity=".4" d="M16 16 20 11 30 12ZM16 16 22.5 19 25 29ZM16 16 16 24 7 29Z"/>
  </svg>
  <b v-if="level>11">×{{level-10}}</b>
  <svg v-if="acid" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 2Q-8 30 12 30Q32 30 12 2Z" fill="#abff30" stroke="#294103" stroke-width="3"/><path d="M9 16 7 22" stroke="white" stroke-width="3"/></svg>
 </div>
</template>
<style scoped>
.stars{display:flex;align-items:center;justify-content:center;pointer-events:none;color:#ffda36;filter:drop-shadow(0 1px 1px #201103cc);line-height:1}
.stars svg{width:3.1cqw;height:3.1cqw;overflow:visible}
.stars svg+svg{margin-left:-.15cqw}
.ruby{color:#ff343d}
.radiant{color:#c4ffff}
.radiant svg:first-child{width:4cqw;height:4cqw;filter:drop-shadow(0 0 3px #59e9ff)}
.radiant b{color:white;font:bold 3.3cqw system-ui;paint-order:stroke;-webkit-text-stroke:.7cqw #251738}
.pad .stars{position:absolute;top:72%;left:50%;translate:-50% 0;z-index:2}
@media(prefers-reduced-motion:no-preference){
 .pad .stars{animation:appear .28s ease-out}
 .radiant svg:first-child{animation:shine 2s infinite ease-in-out}
 @keyframes appear{from{scale:1.45;opacity:.4}}
 @keyframes shine{50%{filter:drop-shadow(0 0 5px #f8ffff) brightness(1.24)}}
}
</style>
