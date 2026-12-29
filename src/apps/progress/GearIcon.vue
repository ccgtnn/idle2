<script setup lang="ts">
import {equipmentIcon} from './equipment-art'
defineProps<{slot:number,tier?:number}>()
const shades=['#b4c4cf','#6ee9a2','#69c7ff','#ce8aff','#ffbf52','#f47875']
</script>
<template>
 <i aria-hidden="true" :style="{'--tint':shades[tier??0]}">
  <span :class="{ingot:slot===4}" :style="equipmentIcon(slot,tier)"/>
 </i>
</template>
<style scoped>
i{display:block;position:relative;width:var(--size,44px);aspect-ratio:1;border-radius:10px;border:1px solid var(--tint);background:radial-gradient(color-mix(in srgb,var(--tint) 45%,#152641),#07142a);box-shadow:inset 0 0 0 2px #08152888,0 2px 6px #0710248a;flex:none}
span{position:absolute;inset:2%;background-repeat:no-repeat;filter:drop-shadow(1px 2px 2px #0008)}
span.ingot{inset:7%;background-size:500% 500%}
</style>
