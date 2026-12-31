<script setup lang="ts">
import {hidden,onVisibility} from '../../../../core/garden-browser'
import {ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {wingArt} from '../assets'
import {wingNames} from '../rare'
import {pattern,point,location,grade,type Session} from './flight'
const p=defineProps<{r:Session,attempt:number,paused:boolean,slow:boolean}>()
const emit=defineEmits<{cast:[r:Session,attempt:number,ms:number]}>()
const flight=pattern(p.r.wing,p.r.bait,p.attempt)
const center=point(flight,flight.target)
const line=Array.from({length:81},(_,i)=>{
 const v=point(flight,i/80)
 return v.x+','+v.y
}).join(' ')
const sprite=ref<SVGGElement>(),zone=ref(0)
const ready=ref(false)
let frame=0,elapsed=0,last:number|null=null
function draw(now:number){
 if(last!==null)elapsed+=Math.max(0,Math.min(75,now-last))*(p.slow ? 0.5 : 1)
 last=now
 const b=location(flight,elapsed)
 sprite.value!.setAttribute('transform','translate('+b.x+' '+b.y+')')
 const current=grade(flight,elapsed)
 if(zone.value!==current)zone.value=current
 if(!ready.value&&elapsed>=280)ready.value=true
 frame=requestAnimationFrame(draw)
}
function stop(){
 cancelAnimationFrame(frame)
 last=null
}
function sync(){
 stop()
 if(!hidden()&&!p.paused)frame=requestAnimationFrame(draw)
}
function strike(){
 if(!ready.value||p.paused||hidden())return
 // Score the position the player actually saw, even when an input frame was late.
 emit('cast',p.r,p.attempt,elapsed)
}
let unsubscribe:(()=>void)|undefined
onMounted(()=>{
 unsubscribe=onVisibility(sync)
 sync()
})
watch(()=>p.paused,sync)
onBeforeUnmount(()=>{stop();unsubscribe?.()})
</script>
<template>
 <button class="field" :class="'zone'+zone" aria-label="Взмах сачка" :disabled="!ready||paused" @click="strike">
  <span class="garden-landscape"></span>
  <svg viewBox="0 0 400 224" aria-hidden="true">
   <polyline :points="line" fill="none" stroke="#10221599" stroke-width="4" stroke-linecap="round"/>
   <polyline :points="line" fill="none" stroke="#fff4b7" stroke-width="2.5" stroke-dasharray="1 8" stroke-linecap="round"/>
   <g :transform="'translate('+center.x+' '+center.y+')'">
    <circle :r="flight.radius+5" fill="none" stroke="#ecdca1" stroke-width="1"/>
    <circle class="ring" :r="flight.radius" stroke-width="3"/>
    <circle :r="flight.inner" fill="#ffcf544d" stroke="#ffe284" stroke-width="2" stroke-dasharray="3 2"/>
    <path v-for="angle in [0,90,180,270]" :key="angle" d="M0 -8 L5 0 L0 8 L-5 0Z" fill="#ffe09a" stroke="#58401a" :transform="'rotate('+angle+') translate(0 '+(flight.radius+4)+')'"/>
   </g>
   <g ref="sprite" transform="translate(-80 -80)">
    <image class="insect" :href="wingArt(r.wing)" x="-31" y="-31" width="62" height="62"/>
    <circle r="3.6" fill="#ffefae" stroke="#51311c" stroke-width="1.6"/>
   </g>
  </svg>
  <span class="prompt">{{zone===2?'В центре!':zone?'Лови!':'Жди кольца'}}</span>
 </button>
 <button class="primary wide" :disabled="!ready||paused" @click="strike">Поймать · {{wingNames[r.wing]}}</button>
</template>
<style scoped>
.magic .field{display:block;padding:0;width:100%;position:relative;overflow:hidden;isolation:isolate;border:1px solid #9c915b;border-radius:18px;opacity:1!important;touch-action:manipulation;user-select:none}
.field .garden-landscape{background-position:center 14%;filter:brightness(.69) saturate(.89);z-index:-2}
.field:before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(#0d302241,transparent 60%,#0b211de6)}
svg{display:block;width:100%}
.insect{filter:drop-shadow(1px 3px 2px #0d160cd6)}
.ring{fill:#173d3c66;stroke:#fff1ba}
.zone1 .ring{fill:#60fcb55c;stroke:#9effcc}
.zone2 .ring{fill:#ffc25166;stroke:#ffd265}
.prompt{font-weight:600;position:absolute;bottom:3%;left:50%;transform:translateX(-50%);background:#112b26e6;border-radius:16px;color:#fff0c6;font-size:12px;white-space:nowrap;padding:4px 12px}
.zone1 .prompt{background:#baf4be;color:#143d24}
.zone2 .prompt{background:#ffd678;color:#36200a}
@media(prefers-reduced-motion:no-preference){
 .insect{animation:fan .38s ease-in-out infinite alternate}
 @keyframes fan{from{transform:scaleX(.62) rotate(-6deg)}to{transform:scaleX(1) rotate(7deg)}}
}
</style>
