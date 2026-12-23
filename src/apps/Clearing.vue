<script setup lang="ts">
import {ref} from 'vue'
defineProps<{music?:string}>()
defineEmits<{open:[]}>()
const track=ref<HTMLAudioElement>()
const playing=ref(false)
async function toggle(){
 const audio=track.value
 if(!audio)return
 if(audio.paused)await audio.play().catch(()=>{playing.value=false})
 else audio.pause()
}
</script>
<template>
 <main class="clearing" aria-label="Феллария">
  <div class="scene" aria-hidden="true">
   <img src="./fellaria.webp" alt="">
   <slot name="buildings"/>
   <slot name="companions"/>
   <div class="sun"></div>
   <i v-for="n in 14" :key="n" :style="{left:(n*37%91+4)+'%',top:(n*23%64+26)+'%',animationDelay:-n*1.3+'s'}"></i>
  </div>
  <template v-if="music">
   <audio ref="track" :src="music" preload="none" loop @playing="playing=true" @pause="playing=false"/>
   <button class="music" :aria-pressed="playing" aria-label="Музыка" @click="toggle">♫</button>
  </template>
  <button class="case" @click="$emit('open')">
   <svg viewBox="0 0 88 72" aria-hidden="true">
    <defs>
     <linearGradient id="brass" x2="0" y2="1"><stop stop-color="#fff2bb"/><stop offset=".48" stop-color="#e8b663"/><stop offset="1" stop-color="#9e5c2e"/></linearGradient>
    </defs>
    <g stroke="#1a211c" stroke-width="2">
     <rect x="21" y="2" width="41" height="68" rx="9" fill="#705236"/>
     <path d="M29 4v63m24-63v63" stroke="#dfae6c" stroke-dasharray="3 3"/>
     <rect x="4" y="11" width="80" height="50" rx="12" fill="url(#brass)"/>
     <rect x="8" y="15" width="72" height="42" rx="8" fill="#394f46"/>
     <rect x="12" y="19" width="49" height="34" rx="6" fill="#05271d"/>
     <path d="M16 38h9l5-9 6 16 6-21 5 14h10" fill="none" stroke="#83ffac" stroke-width="2.6"/>
     <circle cx="71" cy="28" r="7" fill="url(#brass)"/>
     <circle cx="71" cy="46" r="5" fill="#73ffb7"/>
    </g>
   </svg>
   Pip-Boy
  </button>
 </main>
</template>
<style scoped>
.clearing{position:relative;isolation:isolate;width:100%;max-width:none;height:var(--scene-height,100dvh);min-height:0;overflow:hidden;padding:0;background:#183e3e}
.scene{position:absolute;inset:0;pointer-events:none;background:#193f35}
.scene img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:50% 58%}
.scene::after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 78%,#03182180)}
.sun{position:absolute;inset:0;background:linear-gradient(121deg,transparent 30%,#fff6c62b 34%,transparent 40%,#fff8ce25 42%,transparent 48%);animation:breathe 9s ease-in-out infinite alternate}
i{position:absolute;width:3px;height:3px;border-radius:50%;background:#fffee1;box-shadow:0 0 6px 2px #ffe66d99;animation:float 8s ease-in-out infinite}
@keyframes float{0%,100%{opacity:0;transform:translate(0,16px)}42%{opacity:.9}85%{opacity:0;transform:translate(14px,-44px)}}
@keyframes breathe{to{opacity:.35}}
@media(prefers-reduced-motion:reduce){i,.sun{animation:none}i{opacity:.45}}
button{position:absolute;right:max(16px,env(safe-area-inset-right));color:#fff4d2;font-weight:650;font-size:15px;text-shadow:0 2px 3px #031417,0 0 4px #031417}
.case{bottom:max(16px,env(safe-area-inset-bottom));padding:5px 10px 10px;background:radial-gradient(ellipse at 50% 85%,#09252cb8,transparent 72%);border:0}
.case svg{width:66px;margin:0 auto 3px;filter:drop-shadow(0 3px 3px #031720a8)}
.case:active{transform:scale(.94)}
.music{top:max(16px,env(safe-area-inset-top));border-radius:50%;width:44px;font-size:22px}
</style>
