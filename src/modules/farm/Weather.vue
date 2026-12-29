<script setup lang="ts">
import {events,type season} from './season'
import Icon from './Icon.vue'
import WeatherCanvas from './WeatherCanvas.vue'
import WeatherCss from './WeatherCss.vue'
import type {GraphicsMode} from './graphics-mode'
import {hasAtmosphere} from './weather-art'
import type {SeasonKey} from './calendar'
defineProps<{sky:ReturnType<typeof season>,seconds:number,season:SeasonKey,paused:boolean,graphics:GraphicsMode}>()
defineEmits<{claim:[]}>()
</script>
<template>
<WeatherCanvas v-if="graphics==='canvas'&&hasAtmosphere(sky.active,season)" :weather="sky.active" :season="season" :paused="paused"/>
<WeatherCss v-else-if="graphics==='css'&&sky.active&&sky.active!=='fair'" :weather="sky.active"/>
<template v-if="sky.active">
 <div class="forecast" :class="sky.active">{{events[sky.active]}} · {{seconds}} с</div>
 <button v-if="sky.bonus" class="obj golden" aria-label="Золотое яйцо" :style="{left:sky.bonus.x+'%',top:sky.bonus.y+'%'}" @click="$emit('claim')">
  <Icon :n="9"/><strong>★</strong>
 </button>
</template>
</template>
<style>
.forecast{position:absolute;pointer-events:none}
.forecast{top:27%;left:50%;translate:-50% -50%;z-index:3;border-radius:6cqw;background:#123e40ed;color:#fff4cb;white-space:nowrap;font-size:3.25cqw;line-height:1.5;border:1px solid #ffe6aa;padding:.3cqw 2cqw}
.forecast.fair,.forecast.gold{background:#823e1b}
.golden{z-index:4;width:15cqw;min-width:44px}
.obj.golden i{filter:sepia(1) brightness(.89) saturate(10) drop-shadow(0 0 4px #fff3a0);animation:bob .5s infinite alternate}
.golden:before{content:"";position:absolute;inset:-16%;background:radial-gradient(circle,#fff2a0 0%,#ffcc3080 34%,transparent 68%);pointer-events:none}
.golden strong{position:absolute;top:36%;left:50%;translate:-50%;color:#fffeed;font-size:5cqw;text-shadow:0 1px 3px #87451b}
</style>
