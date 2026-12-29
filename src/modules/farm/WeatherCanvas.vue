<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {canvasLoop} from '../../core/canvas-loop'
import {drawAtmosphere} from './weather-art'
import type {EventKind} from './season'
import type {SeasonKey} from './calendar'
const props=defineProps<{weather:EventKind|null,season:SeasonKey,paused:boolean}>()
const surface=ref<HTMLCanvasElement|null>(null)
let loop:ReturnType<typeof canvasLoop>|undefined
onMounted(()=>{
 if(surface.value)loop=canvasLoop(surface.value,(ctx,w,h,ms)=>drawAtmosphere(ctx,w,h,ms,props.weather,props.season),props.paused)
})
watch(()=>props.paused,value=>loop?.setPaused(value))
watch(()=>[props.weather,props.season],()=>loop?.refresh())
onBeforeUnmount(()=>loop?.dispose())
</script>
<template><canvas ref="surface" class="weather-canvas" aria-hidden="true"/></template>
<style>
.weather-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;contain:paint}
@media(prefers-reduced-motion:reduce){.weather-canvas{display:none}}
</style>
