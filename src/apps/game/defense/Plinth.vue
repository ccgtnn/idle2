<script setup lang="ts">
defineProps<{empty:boolean,index:number}>()
</script>
<template>
<svg viewBox="0 0 120 100" aria-hidden="true" class="plinth">
 <!-- Broken limestone courses in the same perspective as the gate. -->
 <path fill="#302d23" d="M6 45 32 24 87 24 114 45 112 65 87 84 33 84 7 64Z"/>
 <path fill="#817959" d="M9 48 33 65 86 65 111 48 109 63 86 81 34 81 10 63Z"/>
 <path fill="#504c36" d="M86 64 111 48 109 63 86 81Z"/>
 <path fill="#b4ac7c" d="M9 49 33 65 34 81 10 63Z"/>
 <path stroke="#4e4639" stroke-width="3" d="M34 69 35 82M59 70 58 82M86 68 86 81M100 56 99 71M20 55 21 72"/>
 <path fill="#c9c19b" stroke="#514737" stroke-width="3" d="M6 44 32 21 88 21 114 44 87 68 33 68Z"/>
 <path fill="#fff1bd" d="M8 44 32 22 88 22 84 26 35 26 12 46 34 65 85 65 87 67 33 67Z"/>
 <path stroke="#756c51" stroke-width="3" d="M33 22 39 30M87 22 81 30M7 44 21 44M101 44 113 44M34 67 40 59M82 59 87 67"/>
 <path fill="#66664c" stroke="#484333" stroke-width="3" d="M21 44 40 29 80 29 99 44 80 60 40 60Z"/>
 <path fill="#959071" d="M24 46 41 33 79 33 96 46 80 59 40 59Z"/>
 <path fill="#d7c48b" d="M37 73 55 73 51 76 38 76M63 73 81 73 77 76 64 76"/>
 <g :transform="index%2?'translate(120 0) scale(-1 1)':''">
  <path fill="#48572c" d="M2 71 0 58 10 64 8 51 16 66 26 60 21 71 33 72 28 76 10 75ZM91 77 98 66 105 71 116 61 111 75Z"/>
  <path fill="#99ac49" d="M4 70 2 61 13 71 11 56 17 68 24 63 20 73ZM95 76 99 69 105 73 114 65 109 75Z"/>
 </g>
 <g v-if="empty">
  <path fill="#ffe392" stroke="#775328" stroke-width="2" d="M51 45 28 37 33 46 47 50 36 50 44 55 56 55ZM69 45 92 37 87 46 73 50 84 50 76 55 64 55Z"/>
  <ellipse cx="60" cy="49" rx="15" ry="6" fill="#213d39" opacity=".65"/>
  <g class="crystal" :style="{animationDelay:-index*.47+'s'}">
   <path fill="#146b76" stroke="#534329" stroke-width="8" d="M60 10 73 30 60 48 47 30Z"/>
   <path fill="#146b76" stroke="#ffdf86" stroke-width="4" d="M60 10 73 30 60 48 47 30Z"/>
   <path fill="#5ffff0" d="M60 13 60 32 49 30Z"/>
   <path fill="#13baba" d="M60 13 71 30 60 32 60 45 49 30 60 32Z"/>
   <path fill="white" d="M60 14 58 28 50 30Z"/>
  </g>
 </g>
</svg>
</template>
<style scoped>
.plinth{pointer-events:none}
.pad:active .crystal{filter:brightness(1.5)}
@media(prefers-reduced-motion:no-preference){
 .crystal{animation:levitate 3.6s ease-in-out infinite}
 @keyframes levitate{50%{transform:translateY(-4px)}}
}
</style>
