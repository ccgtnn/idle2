<script setup lang="ts">
import {ref,watch} from 'vue'
// Compare successive saved values. Opening a tab or a rejected purchase never triggers a flare.
const props=defineProps<{value?:string}>()
const pulse=ref(0)
watch(()=>props.value,value=>{if(value&&matchMedia('(prefers-reduced-motion: no-preference)').matches)pulse.value++})
</script>
<template>
 <span v-if="pulse" :key="pulse" class="flare" aria-hidden="true" @animationend.self="pulse=0" @animationcancel.self="pulse=0">
  <span class="ring"/>
  <i v-for="n in 12" :key="n" :style="{'--a':n*30+'deg'}"/>
 </span>
</template>
<style scoped>
.flare{display:none}
@media(prefers-reduced-motion:no-preference){
 .flare{display:block;pointer-events:none;position:absolute;z-index:2;top:50%;left:50%;width:78%;aspect-ratio:1;transform:translate(-50%,-50%);animation:flare-out .86s both}
 .ring{position:absolute;inset:0;border:2px solid #fff3b6;border-radius:50%;box-shadow:0 0 14px #ffbe4b,inset 0 0 12px var(--accent);background:radial-gradient(#fffde2,#f9cb6e42 48%,transparent 72%);animation:ring .64s ease-out both}
 .flare i{position:absolute;inset:0;transform:rotate(var(--a))}
 .flare i::before{content:"";position:absolute;top:0;left:48%;height:12%;width:5%;clip-path:polygon(50% 0,67% 40%,100% 50%,67% 60%,50% 100%,33% 60%,0 50%,33% 40%);background:#fff9cb;animation:spark .78s ease-out both}
 .flare i:nth-child(odd)::before{height:18%;background:var(--accent);animation-delay:.06s}
 @keyframes ring{0%{transform:scale(.08)}100%{transform:scale(1.15);opacity:0}}
 @keyframes spark{0%{transform:translateY(360%) scale(.3)}55%{opacity:1}100%{transform:translateY(-130%) scale(.6);opacity:0}}
 @keyframes flare-out{0%,100%{opacity:0}16%,58%{opacity:1}}
}
</style>
