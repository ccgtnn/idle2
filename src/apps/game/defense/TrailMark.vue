<script setup lang="ts">
defineProps<{boss:boolean,current:boolean,done:boolean}>()
</script>
<template>
<svg class="waystone" viewBox="0 0 100 100" aria-hidden="true">
 <ellipse cx="54" cy="60" rx="41" ry="20" fill="#352414" opacity=".28"/>
 <path fill="#746246" stroke="#4d3927" stroke-width="3" d="M10 46 32 30 68 30 90 46 88 59 69 72 31 72 12 59Z"/>
 <path fill="#504330" d="M68 61 89 46 87 58 68 71Z"/>
 <path fill="#d8bd83" stroke="#6f5536" stroke-width="3" d="M10 46 32 29 68 29 90 46 68 62 32 62Z"/>
 <path fill="#fff0be" d="M13 46 32 30 67 30 63 34 34 34Z"/>
 <path fill="#756245" d="M24 46 38 35 62 35 77 46 61 57 39 57Z"/>
 <path stroke="#483e2d" stroke-width="3" d="M32 62 33 71M68 62 68 71M50 63 50 70"/>
 <g v-if="boss&&!done" class="nest">
  <path stroke="#361742" stroke-width="4" fill="#953aca" d="M24 49 12 17 37 29 48 -25 65 21 88 4 77 48 51 58Z"/>
  <path fill="#eaaaFF" d="M48 -22 35 29 50 13 57 33ZM15 21 32 32 38 48ZM66 25 85 10 70 45Z"/>
  <path fill="#552279" d="M50 13 57 33 50 55 34 32ZM61 51 80 31 73 47Z"/>
 </g>
 <g v-else-if="current||done">
  <path stroke="#50331c" stroke-width="8" d="M49 48V-42"/>
  <path stroke="#ffdc8b" stroke-width="3" d="M48 45V-42"/>
  <path :fill="done?'#177363':'#ac2927'" stroke="#592b19" stroke-width="5" d="M49 -35Q68 -42 83 -32T117 -29L99 -14 114 2Q96 10 79 0T49 3Z"/>
  <path fill="none" stroke="#ffdf83" stroke-width="3" d="M51 -33Q68 -39 83 -29T109 -27M51 0Q66 -8 81 -1T108 1"/>
  <path fill="#ffda76" d="M49 -54 56 -43 49 -35 42 -43ZM76 -30 80 -20 89 -15 80 -13 76 -3 72 -14 63 -19 72 -20Z"/>
 </g>
 <path v-else fill="currentColor" d="M50 36 66 46 50 55 34 46Z"/>
</svg>
</template>
<style scoped>
.waystone{position:absolute;left:50%;top:50%;translate:-50% -50%;width:100%;overflow:visible;pointer-events:none;filter:drop-shadow(0 1px 1px #412b1c88)}
.sigil:disabled .waystone{color:#b7aa8a}
@media(prefers-reduced-motion:no-preference){
 .nest{animation:ember 3s ease-in-out infinite}
 @keyframes ember{50%{filter:drop-shadow(0 0 7px #c062ff)}}
}
</style>
