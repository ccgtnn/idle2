<script setup lang="ts">
import {ref,nextTick} from 'vue'
import {art} from '../assets'
import type {Grove} from '../state'
import {linked,type Step} from './rules'
defineProps<{s:Grove,title:string,steps:Step[],size:number}>()
const emit=defineEmits<{close:[]}>()
const top=ref<HTMLElement>()
function scrollUp(){nextTick(()=>top.value?.closest('dialog')?.scrollTo(0,0))}
defineExpose({scrollUp})
</script>
<template>
 <section class="chain-book">
  <div class="chain-head" ref="top">
   <div class="heading"><h2>{{title}}</h2><button aria-label="Закрыть цепочку" @click="emit('close')">×</button></div>
   <div class="sequence">
    <div v-for="n in size" :key="n" class="socket" :class="{joined:n>1&&steps[n-1]&&linked(s,steps[n-2].i,steps[n-1].i)}">
     <template v-if="steps[n-1]">
      <img :src="art('mutation',steps[n-1].mutation)" alt="">
      <small>№{{steps[n-1].i+1}}</small>
     </template>
     <span v-else>{{n}}</span>
    </div>
   </div>
  </div>
  <div class="chain-body">
   <slot/>
  </div>
  <div class="controls"><slot name="controls"/></div>
 </section>
</template>
<style scoped>
.chain-book{background:linear-gradient(165deg,#342937,#1b3b31 48%,#172c29);font-size:13px;line-height:1.4;text-align:left}
.chain-head{padding:10px 15px 4px}
@media(min-height:490px){.chain-head{position:sticky;top:0;z-index:1;background:linear-gradient(135deg,#342937,#252c2b);border-bottom:1px solid #f2d59225}}
.heading,.sequence,.controls :deep(div){display:flex;align-items:center;gap:9px}
.heading{justify-content:space-between}
.heading h2{font:23px Georgia,serif}
.heading button{background:transparent;font-size:25px;color:#ffdfa5;width:36px;padding:0}
.sequence{justify-content:center;gap:18px;margin:8px 0 5px}
.socket{position:relative;background:#101d2152;border:1px dashed #c99f7769;display:grid;place-items:center;border-radius:16px;width:clamp(49px,14vw,68px);aspect-ratio:1;color:#d8c8ac94;font:20px Georgia,serif}
.socket:has(img){border:1px solid #ffda83b0;background:radial-gradient(#b67e4b77,#1f2527)}
.socket+.socket:before{position:absolute;content:'';right:100%;width:19px;height:2px;background:#93826e66}
.socket.joined:before{background:#f9d387;box-shadow:0 0 8px #f6be68}
.socket img{width:88%;height:88%;object-fit:contain;position:absolute}
.socket small{position:absolute;bottom:-3px;right:-3px;background:#182a23;color:#ffe3a3;padding:1px 5px;border-radius:7px;font:11px system-ui}
.chain-body{padding:4px 14px 12px}
.chain-body :deep(p){margin:5px 0 11px;color:#e8e1d3}
.chain-book :deep(small){display:block;line-height:1.4;font-size:12px;color:#c5d8ce}
.chain-book :deep(.alert){color:#ffbd99}
.chain-book :deep(.bonus){color:#ffdf8a}
.chain-book :deep(ol){padding-left:22px;margin:6px 0 12px}
.chain-book :deep(li){margin-top:7px;color:#f5d89e}
.controls{position:sticky;bottom:0;padding:8px 12px 12px;background:#152c26;border-top:1px solid #baad8359}
.controls :deep(small){text-align:center;margin-bottom:7px}
.controls :deep(div){gap:6px}
.controls :deep(button){flex:1;padding:8px 4px;min-height:41px;font-size:13px}
.controls :deep(.primary){flex:1.35}
@media(max-width:365px){.heading h2{font-size:19px}.chain-body{padding:4px 10px 10px}.controls :deep(button){font-size:12px}}
@media(max-height:720px){
 .chain-head{padding:4px 12px}
 .sequence{margin:1px 0 3px}
 .socket{width:40px;border-radius:12px;font-size:16px}
 .chain-body :deep(p){margin:3px 0 6px;line-height:1.24}
 .controls{padding:6px 10px}
}
</style>
