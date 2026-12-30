<script setup lang="ts">
import {computed,ref,onMounted,onUnmounted,watch} from 'vue'
import {portraits} from './portraits'
import {spiderFaces} from './spiderFaces'
import {currentTime} from '../../core/live-clock'
const props=defineProps<{running:boolean,trackTime:boolean,sandbox?:boolean}>()
const emit=defineEmits<{frame:[t:number],clock:[now:number],save:[],resetTime:[],hide:[],depart:[],ready:[atlas:HTMLImageElement,faces:string[][]]}>()
function visibility(){if(visibilityHost?.hidden)emit('hide')}
function stable(){emit('save')}
const sheet=ref<HTMLImageElement>(),fungi=ref<HTMLImageElement>()

const spiders=spiderFaces()

const atlas=ref<HTMLImageElement>()
let disposed=false
let visibilityHost:Document|undefined
let frame=0, timer:ReturnType<typeof setInterval>|undefined
function render(t:number){
 frame=0
 if(disposed||!running.value)return
 emit('frame',t)
 if(running.value)frame=requestAnimationFrame(render)
}
const running=computed(()=>props.running)
watch(running,on=>{
 if(frame)cancelAnimationFrame(frame)
 frame=0
 emit('resetTime')
 if(on)frame=requestAnimationFrame(render)
})
const loadingError=ref(false)
async function loadArt(){
 loadingError.value=false
 try{
  await Promise.all([atlas.value!.decode(),sheet.value!.decode(),fungi.value!.decode()])
  if(disposed)return
  const mines=portraits(sheet.value!)
  const mushrooms=portraits(fungi.value!,true)
  emit('ready',atlas.value!,[mines,mushrooms,spiders])
 }catch{if(!disposed)loadingError.value=true}
}
onMounted(()=>{
 visibilityHost=atlas.value!.ownerDocument
 visibilityHost.addEventListener('visibilitychange',visibility)
 visibilityHost.defaultView?.addEventListener('pagehide',stable)
 timer=setInterval(()=>{if(props.trackTime)emit('clock',currentTime())},1000)
 void loadArt()
})
onUnmounted(()=>{
 disposed=true
 visibilityHost?.defaultView?.removeEventListener('pagehide',stable)
 visibilityHost?.removeEventListener('visibilitychange',visibility)
 clearInterval(timer)
 cancelAnimationFrame(frame)
})
</script>
<template>
 <img hidden ref="fungi" src="../../../art/dungeon/fungi.webp?inline" alt="">
 <img hidden ref="sheet" src="../../../art/dungeon/goblins.webp?inline" alt="">
 <img hidden ref="atlas" src="../../../art/dungeon/tokens.webp?inline" alt="">
 <aside v-if="loadingError" style="z-index:51"><div>Не удалось загрузить графику.
 <button @click="loadArt">Повторить</button><button v-if="!sandbox" @click="$emit('depart')" >В окрестности</button></div></aside>
</template>
