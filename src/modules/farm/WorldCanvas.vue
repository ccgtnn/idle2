<script setup lang="ts">
import {ref,toRaw,onMounted,onBeforeUnmount,watch} from 'vue'
import {canvasLoop} from '../../core/canvas-loop'
import {cssAtlases} from '../../core/css-atlas'
import {iconSheets} from './icon-sheet'
import {worldScene} from './world-scene'
import type {Farm} from './farm-state'
const props=defineProps<{s:Farm,paused:boolean}>()
const emit=defineEmits<{ready:[value:boolean]}>()
const ground=ref<HTMLCanvasElement|null>(null),front=ref<HTMLCanvasElement|null>(null),visible=ref(false)
let loop:ReturnType<typeof canvasLoop>|undefined,scene:ReturnType<typeof worldScene>|undefined
let disposed=false,failed=false
function fail(){
 failed=true;visible.value=false;loop?.dispose();emit('ready',false)
}
onMounted(async()=>{
 try{
  const base=ground.value,overlay=front.value
  if(!base||!overlay||!base.parentElement)return
  const art=await cssAtlases(base.parentElement,[...iconSheets.map(s=>s.name),'stride','tierArt'])
  if(disposed||failed)return
  const upper=overlay.getContext('2d',{alpha:true,desynchronized:true})
  if(!upper){fail();return}
  scene=worldScene(art)
  loop=canvasLoop(base,(ctx,w,h,ms,reduced)=>{
   if(failed)return
   try{
    if(overlay.width!==base.width||overlay.height!==base.height){
     overlay.width=base.width;overlay.height=base.height
    }
    upper.setTransform(base.width/w,0,0,base.height/h,0,0)
    scene!.draw(ctx,upper,w,h,ms,toRaw(props.s),reduced||props.paused)
    if(!visible.value){visible.value=true;emit('ready',true)}
   }catch{fail()}
  },props.paused,{budget:420_000,density:1,frameMs:32,essential:true,onError:fail})
  if(failed)loop.dispose()
 }catch{if(!disposed)fail()}
})
watch(()=>props.paused,stop=>{
 if(stop)scene?.resetMotion()
 loop?.setPaused(stop)
 if(stop)loop?.repaint()
})
onBeforeUnmount(()=>{
 disposed=true;loop?.dispose()
 if(front.value){front.value.width=0;front.value.height=0}
})
</script>
<template>
<canvas ref="ground" class="world-canvas world-ground" :style="{visibility:visible?'visible':'hidden'}" aria-hidden="true" @contextlost="fail"/>
<canvas ref="front" class="world-canvas world-front" :style="{visibility:visible?'visible':'hidden'}" aria-hidden="true" @contextlost="fail"/>
</template>
<style>
.world-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;contain:paint}
.world-ground{z-index:1}
.world-front{z-index:3}
</style>
