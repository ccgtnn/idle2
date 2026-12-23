<script setup lang="ts">
defineProps<{level:number}>()
</script>
<template>
<svg viewBox="0 0 360 124" role="img" :aria-label="'Лесопилка у реки, уровень '+level">
 <defs>
  <linearGradient id="sky" x2="0" y2="1">
   <stop stop-color="#458789"/><stop offset=".8" stop-color="#ffd694"/>
  </linearGradient>
  <linearGradient id="shade"><stop stop-color="#092530"/><stop offset=".68" stop-color="#05242c" stop-opacity="0"/></linearGradient>
  <path id="fir" d="M0 0L-8 21H-5L-12 34H-8L-16 49H16L8 34H12L5 21H8Z"/>
 </defs>
 <path fill="url(#sky)" d="M0 0h360v124H0z"/>
 <circle cx="275" cy="31" r="19" fill="#ffedb2"/>
 <path fill="#578889" d="M0 49L66 19 154 56 215 12 278 58 360 13V99H0Z"/>
 <path fill="#336567" d="M116 90L184 39 258 77 326 30 360 54V94Z"/>
 <use v-for="i in 14" :key="i" href="#fir" :x="120+i*18" :y="28+(i*19)%22" fill="#1d5151"/>
 <path fill="#37807f" d="M0 88h360v36H0z"/>
 <path stroke="#92d2ba" opacity=".75" d="M292 98h29m-84 12h21m23 7h48m-142-13h26m-46 11h64"/>
 <path fill="#103940" d="M0 70L192 85 250 97 178 124H0zm360 11-46 8 46 9Z"/>
 <g fill="#112f37"><use href="#fir" x="181" y="47"/><use href="#fir" x="343" y="38"/></g>
 <g stroke="#392f2b" stroke-width="2">
  <path fill="#ac6c40" d="M204 60h69v34h-69z"/>
  <path fill="#714331" d="M239 60l22-22 22 22v34h-44z"/>
  <path fill="#374b4b" d="M192 64l24-27h46l-25 27Z"/>
  <path stroke="#f4c07e" stroke-width="4" fill="none" d="M193 64h44l25-27 25 27"/>
  <path fill="#ffdf86" d="M210 70h20v14h-20zM256 55h9v10h-9z"/>
  <path d="M220 70v14m-10-7h20"/>
  <g v-for="n in level" :key="n" :transform="'translate('+(200-8*n)+' 94)'">
   <path fill="#9a5e36" d="M0 0l-9-6v-7l9 5Z"/><circle cy="-4" r="4" fill="#efb276"/>
  </g>
  <g transform="translate(278 85)" stroke="#533526">
   <circle r="21" fill="#1b3939" stroke-width="5"/>
   <path v-for="i in 8" :key="i" :transform="'rotate('+45*i+')'" d="M0 0V-22h5" stroke="#cf9059" stroke-width="3"/>
   <circle r="5" fill="#fac475"/>
  </g>
 </g>
 <path fill="url(#shade)" d="M0 0h360v124H0z"/>
</svg>
</template>
