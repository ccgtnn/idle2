<script setup lang="ts">
import type {EventKind} from './season'
defineProps<{weather:EventKind}>()
</script>
<template>
 <div class="sky" :class="weather" aria-hidden="true">
  <div v-if="weather==='rain'" class="rain-sheet"/>
  <template v-else><span v-for="n in weather==='wind'?6:5" :key="n"
   :style="{'--x':(n*73)%109+'%','--y':(n*43)%91+'%','--lag':-(n*137%1000)/170+'s','--speed':(.85+(n%7)/10)+'s'}"/></template>
 </div>
</template>
<style>
.sky{position:absolute;pointer-events:none}
.sky{inset:0;overflow:hidden;contain:paint;z-index:2}
.sky span{position:absolute;left:var(--x);top:var(--y);animation-delay:var(--lag)!important}
/* A seamless transparent texture: one animated surface instead of 26 individually moving,
   shadowed DOM drops. Local-space travel is precisely one tile height. */
.rain-sheet{position:absolute;inset:-176px 0 0;pointer-events:none;
 background:url(../../../art/farm/rain-tile.png) repeat;
 background-size:120px 176px;
 animation:rain-scroll .39s linear infinite;will-change:transform}
@keyframes rain-scroll{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,176px,0)}}
.sky.wind span{left:-6%;width:3cqw;height:1.6cqw;background:linear-gradient(155deg,#b0cd61 0%,#85af36 52%,#63842d 100%);border-radius:95% 0;animation:leaf calc(3 * var(--speed)) linear infinite}
@keyframes leaf{50%{transform:translate(55cqw,-4cqh) rotate(240deg)}100%{transform:translate(115cqw,7cqh) rotate(480deg)}}
.sky.sun span,.sky.gold span{height:1cqw;width:1cqw;background:radial-gradient(circle,#ffffd9 28%,#f4d46d88 63%,transparent 78%);border-radius:50%;animation:pollen calc(4 * var(--speed)) infinite ease-in-out alternate}
@keyframes pollen{to{transform:translate(6cqw,-12cqw);opacity:0}}
@media(prefers-reduced-motion:reduce){.sky span,.rain-sheet{display:none}}
</style>
