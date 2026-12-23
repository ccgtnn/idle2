<script setup lang="ts">
import {ref} from 'vue'
defineProps<{background?:string,music?:string}>()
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
   <img v-if="background" :src="background" alt="">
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
     <linearGradient id="enamel" x2="0" y2="1"><stop stop-color="#61d6c9"/><stop offset=".45" stop-color="#218884"/><stop offset="1" stop-color="#104245"/></linearGradient>
    </defs>
    <g stroke="#402b22" stroke-width="2" fill="url(#brass)">
     <path d="M28 21v-8q0-7 8-7h16q8 0 8 7v8h-7v-7q0-2-3-2H38q-3 0-3 2v7Z"/>
     <rect x="6" y="18" width="76" height="48" rx="9"/>
     <rect x="10" y="22" width="68" height="40" rx="6" fill="url(#enamel)"/>
     <path d="M7 37h74v6H7zM19 18h7v47h-7zm43 0h7v47h-7z"/>
     <path d="M44 25l6 9 8 6-8 6-6 10-6-10-8-6 8-6Z"/>
     <path d="M44 32l6 8-6 9-6-9Z" fill="#85ffeb" stroke="#1a5655"/>
    </g>
   </svg>
   Чемоданчик
  </button>
 </main>
</template>
<style scoped>
.clearing{position:relative;isolation:isolate;width:100%;max-width:none;height:var(--scene-height,100dvh);min-height:0;overflow:hidden;padding:0;background:#183e3e}
.scene{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 55% 65%,#cfdb83 0%,#84aa59 21%,transparent 46%),radial-gradient(ellipse at 60% 26%,#d6f3c4,#428a77 32%,#164d48 58%,#082937 82%)}
.scene img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:50% 50%}
.scene::after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 78%,#03182180)}
.sun{position:absolute;inset:0;background:linear-gradient(121deg,transparent 30%,#fff6c62b 34%,transparent 40%,#fff8ce25 42%,transparent 48%);animation:breathe 9s ease-in-out infinite alternate}
i{position:absolute;width:3px;height:3px;border-radius:50%;background:#fffee1;box-shadow:0 0 6px 2px #ffe66d99;animation:float 8s ease-in-out infinite}
@keyframes float{0%,100%{opacity:0;transform:translate(0,16px)}42%{opacity:.9}85%{opacity:0;transform:translate(14px,-44px)}}
@keyframes breathe{to{opacity:.35}}
@media(prefers-reduced-motion:reduce){i,.sun{animation:none}i{opacity:.45}}
button{position:absolute;right:max(16px,env(safe-area-inset-right));color:#fff4d2;font-weight:650;font-size:14px;text-shadow:0 2px 3px #031417,0 0 4px #031417}
.case{bottom:max(16px,env(safe-area-inset-bottom));padding:5px 10px 10px;background:radial-gradient(ellipse at 50% 85%,#09252cb8,transparent 72%);border:0}
.case svg{width:66px;margin:0 auto 3px;filter:drop-shadow(0 3px 3px #031720a8)}
.case:active{transform:scale(.94)}
.music{top:max(16px,env(safe-area-inset-top));border-radius:50%;width:44px;font-size:22px}
</style>
