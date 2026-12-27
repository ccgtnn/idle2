<script setup lang="ts">
import {events,type season} from './season'
import Icon from './Icon.vue'
defineProps<{sky:ReturnType<typeof season>,tick:number}>()
defineEmits<{claim:[]}>()
</script>
<template>
<template v-if="sky.active">
 <div v-memo="[sky.active]" class="sky" :class="sky.active" aria-hidden="true">
  <span v-for="n in sky.active==='rain'?52:12" :key="n"
   :style="{'--x':(n*73)%109+'%','--y':(n*43)%91+'%','--lag':-(n*137%1000)/170+'s','--speed':(.7+(n%7)/11)+'s'}"/>
 </div>
 <div class="forecast" :class="sky.active">{{events[sky.active]}} · {{Math.ceil((sky.until-tick)/10)}} с</div>
 <button v-if="sky.bonus" class="obj golden" aria-label="Золотое яйцо" :style="{left:sky.bonus.x+'%',top:sky.bonus.y+'%'}" @click="$emit('claim')">
  <Icon :n="9"/><strong>★</strong>
 </button>
</template>
</template>
<style>
.sky,.forecast{position:absolute;pointer-events:none}
.sky{inset:0;overflow:hidden;z-index:2}
.sky span{position:absolute;left:var(--x);top:var(--y);animation-delay:var(--lag)!important}
.forecast{top:27%;left:50%;translate:-50% -50%;z-index:3;border-radius:6cqw;background:#123e40ed;color:#fff4cb;white-space:nowrap;font-size:3.25cqw;line-height:1.5;border:1px solid #ffe6aa;padding:.3cqw 2cqw}
.sky.rain{background:#1643872b}
.rain span{height:4cqw;width:1.5px;top:-4%;border-radius:1px;background:linear-gradient(transparent,#d1f9ffdf);animation:shower var(--speed) linear infinite}
@keyframes shower{to{transform:translate(-13cqw,110cqh) rotate(9deg)}}
.sky.wind span{left:-6%;width:3cqw;height:1.6cqw;background:#85af36;border-radius:95% 0;box-shadow:inset 0 1px #edffc1;animation:leaf calc(3 * var(--speed)) linear infinite}
@keyframes leaf{50%{transform:translate(55cqw,-4cqh) rotate(240deg)}100%{transform:translate(115cqw,7cqh) rotate(480deg)}}
.sky.sun{background:linear-gradient(118deg,#fff3a653 0%,transparent 20%,#fff5b035 30%,transparent 48%)}
.sky.sun span,.sky.gold span{height:1cqw;width:1cqw;background:#fff9c5;border-radius:50%;box-shadow:0 0 5px gold;animation:pollen calc(4 * var(--speed)) infinite ease-in-out alternate}
@keyframes pollen{to{transform:translate(6cqw,-12cqw);opacity:0}}
.forecast.fair,.forecast.gold{background:#823e1b}
.golden{z-index:4;width:15cqw;min-width:44px}
.obj.golden i{filter:sepia(1) brightness(.89) saturate(10) drop-shadow(0 0 4px #fff3a0);animation:bob .5s infinite alternate}
.golden:before{content:"";position:absolute;inset:-16%;background:radial-gradient(circle,#fff2a0 0%,#ffcc3080 34%,transparent 68%);pointer-events:none}
.golden strong{position:absolute;top:36%;left:50%;translate:-50%;color:#fffeed;font-size:5cqw;text-shadow:0 1px 3px #87451b}
@media(prefers-reduced-motion:reduce){.sky span{display:none}}
</style>
