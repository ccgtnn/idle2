<script setup lang="ts">
import {computed,ref,onMounted,onUnmounted,onDeactivated,nextTick} from 'vue'
import {pool,type Hero} from '../../modules/summon'
import {icon} from '../../modules/inventory/wallet'
import {starLabel} from '../../modules/heroes'
import {portrait} from './album'
import type {Recruitment} from './recruit'
import {openingMs,type SummonAudio} from './summon-audio'

const props=defineProps<{receipt:Recruitment,audio?:SummonAudio}>()
defineEmits<{back:[],select:[id:Hero]}>()
type Drop=Recruitment['results'][number]
const items=props.receipt.results
const score=(h:Drop)=>({SSR:8,SR:4,R:0}[pool[h.id].rank])+(h.fresh?1:0)+(h.id===props.receipt.source?2:0)
const best=items.reduce((a,h,i)=>score(h)>score(items[a])?i:a,0)
const selected=ref(best)
const hit=computed(()=>items[selected.value])
const card=computed(()=>pool[hit.value.id])
const gateRank=pool[items[best].id].rank
const solo=items.length===1
const source=props.receipt.source
const chest=source==='chest_sr'||source==='chest_ssr'?source:undefined
const fresh=items.filter(h=>h.fresh).length
const resultLabel=(h:Drop)=>h.fresh?'Новая · 1★':h.shard?'+1 осколок':'Копия → '+starLabel(h.stars)
const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
const opening=ref(!motion.matches)
const instant=ref(motion.matches)
const heading=ref<HTMLElement>()
const skip=ref<HTMLButtonElement>()
let timer:ReturnType<typeof setTimeout>
function finish(quick:boolean){
 clearTimeout(timer)
 if(quick||document.hidden)props.audio?.stop()
 else if(opening.value)props.audio?.play(gateRank,'result')
 if(quick)instant.value=true
 opening.value=false
 if(document.activeElement===skip.value)nextTick(()=>heading.value?.focus({preventScroll:true}))
}
function reduce(){if(motion.matches)finish(true)}
function visibility(){if(document.hidden)finish(true)}
onMounted(()=>{
 if(opening.value){
  skip.value?.focus({preventScroll:true})
  if(!document.hidden)props.audio?.play(gateRank,'gate')
  timer=setTimeout(()=>finish(false),openingMs(gateRank))
 }else if(!document.hidden)props.audio?.play(gateRank,'result')
 motion.addEventListener('change',reduce)
 document.addEventListener('visibilitychange',visibility)
})
onDeactivated(()=>finish(true))
onUnmounted(()=>{
 clearTimeout(timer)
 props.audio?.stop()
 motion.removeEventListener('change',reduce)
 document.removeEventListener('visibilitychange',visibility)
})
</script>
<template>
 <section class="reveal" :class="[card.rank,{instant}]">
  <div v-if="opening" class="gate">
   <div class="sky" aria-hidden="true">
    <div class="rays"/>
    <div class="seal">
     <svg viewBox="-160 -160 320 320" fill="none" stroke="currentColor">
      <circle r="148" stroke-width="1.4"/><circle r="142" stroke-dasharray="2 5"/>
      <circle r="133" stroke-width=".7"/><circle r="102" stroke-width="1.3"/>
      <g v-for="j in 12" :key="j" :transform="'rotate('+30*j+')'">
       <path d="M-35 -129 L0 -103 L35 -129 L0 -118 Z" stroke-width=".85"/>
       <path d="M0 -157 L5 -147 L0 -135 L-5 -147Z" fill="currentColor"/>
       <circle cy="-125" r="2.5" fill="currentColor"/>
      </g>
     </svg>
     <div class="dial"/>
     <div class="flare"/>
     <div v-if="gateRank==='SSR'" class="corona" aria-hidden="true"><i/><i/><i/></div>
     <div class="dust" v-for="i in 24" :key="i" :style="{transform:'rotate('+i*137+'deg)','--d':(i%8)*.052+'s'}"><i/></div>
     <i v-if="chest" class="box" :style="icon(chest)"/>
     <svg class="crystal" viewBox="0 0 90 154" fill="currentColor">
      <path d="M45 1 88 60 45 153 2 60Z" stroke="white" stroke-width="1.4"/>
      <path d="M45 1 45 42 2 60Z" fill="white" opacity=".89"/>
      <path d="M45 1 62 64 88 60Z" fill="#fff" opacity=".38"/>
      <path d="M45 1 25 65 45 48 65 65Z" fill="white" opacity=".62"/>
      <path d="M2 60 25 65 45 153Z" fill="#122482" opacity=".45"/>
      <path d="M88 60 65 65 45 153Z" fill="#071753" opacity=".53"/>
      <path d="M45 48 65 65 45 153Z" fill="white" opacity=".69"/>
      <path d="M2 60 25 65 45 48 65 65 88 60M25 65 45 153 65 65" fill="none" stroke="white"/>
     </svg>
    </div>
   </div>
   <h3 role="status">{{chest?'Открытие сундука':'Призыв'}} · ×{{items.length}}</h3>
   <button ref="skip" class="skip" @click="finish(true)">Пропустить</button>
  </div>
  <div v-else class="results">
   <div class="title">
    <h3 ref="heading" role="status" tabindex="-1">Получено · {{receipt.count}}</h3>
    <small v-if="!solo">Новых {{fresh}} · Копий {{items.length-fresh}}</small>
   </div>
   <div :class="solo?'drops solo':'spotlight'">
    <button :key="selected" class="hero" @click="$emit('select',hit.id)" :aria-label="'В коллекцию · '+card.name">
     <img :src="portrait(hit.id)" alt="">
     <span v-if="card.rank==='SSR'" class="sparks" aria-hidden="true">
      <i v-for="n in 16" :key="n" :style="{left:n*39%97+'%',top:50+n*19%51+'%','--d':n*.04+'s'}">✦</i>
     </span>
     <span class="inscription">
      <strong>{{card.rank}}<span v-if="hit.forced"> · Гарант</span></strong>
      <b>{{card.name}}</b>
      <span class="role">{{card.role}}</span>
      <span class="gain">{{resultLabel(hit)}}</span>
      <span class="inspect">К героине　›</span>
     </span>
    </button>
   </div>
   <div v-if="!solo" class="drops spread" role="group" aria-label="Результаты по порядку">
    <button v-for="(h,i) in items" :key="i" :class="pool[h.id].rank" :style="{'--delay':(i*75+100)+'ms'}"
     :aria-pressed="selected===i" :aria-label="(i+1)+'. '+pool[h.id].rank+' · '+pool[h.id].name+' · '+resultLabel(h)+(h.forced?' · Гарант':'')" @click="selected=i">
     <img :src="portrait(h.id)" alt="">
     <strong>{{pool[h.id].rank}}{{h.forced?' ✦':''}}</strong>
     <span>{{h.fresh?'Новая':h.shard?'+1 оск.':starLabel(h.stars)}}</span>
    </button>
   </div>
   <button class="back" @click="$emit('back')">Вернуться к алтарю</button>
  </div>
 </section>
</template>
<style scoped>
.R{--hue:#83ddff;--aura:#1774c4;--deep:#072347}
.SR{--hue:#edbaff;--aura:#9247dc;--deep:#291443}
.SSR{--hue:#ffe098;--aura:#f59433;--deep:#482336}
.gate,.results{position:relative;isolation:isolate;--glow:color-mix(in srgb,var(--aura) 35%,transparent)}
.gate{display:flex;flex-direction:column;align-items:center;justify-content:center;height:clamp(355px,calc(100dvh - 155px),680px);overflow:hidden;border-radius:18px;background:radial-gradient(ellipse at 50% 43%,var(--glow),transparent 65%),#030d20d9;box-shadow:inset 0 0 0 1px #b89c675e}
h3{font:bold clamp(18px,5.4vw,23px)/1.2 Georgia;margin:0;color:#fff1cf}
.gate h3{color:var(--hue);text-shadow:0 0 20px var(--glow);margin:8px auto 18px}
.gate button.skip{font-size:14px;border-color:#b1bbd655;background:#122443a3;color:#dae6ff;padding-inline:22px}
.sky,.seal,.dust{display:grid;place-items:center;position:relative;color:var(--hue)}
.sky{width:100%;height:70%;isolation:isolate;pointer-events:none}
.seal{width:min(90%,48dvh);aspect-ratio:1}
.seal>*,.rays{position:absolute}
.seal svg{width:100%;filter:drop-shadow(0 0 6px var(--aura))}
.seal .box{width:46%;aspect-ratio:1;background-size:500% 500%;filter:drop-shadow(0 0 6px var(--aura))}
.seal .crystal{width:23%;filter:drop-shadow(0 0 12px var(--hue)) drop-shadow(0 0 36px var(--aura))}
.dial{inset:18%;border-radius:50%;background:var(--dial) center/cover;box-shadow:0 0 30px var(--glow),inset 0 0 36px var(--glow)}
.rays{width:148%;aspect-ratio:1;background:repeating-conic-gradient(transparent 0deg 9deg,var(--glow) 11deg,transparent 16deg 24deg);mask-image:radial-gradient(black 6%,transparent 68%)}
.flare{width:96%;aspect-ratio:1;border-radius:50%;background:radial-gradient(white 2%,var(--hue) 9%,var(--glow) 39%,transparent 69%);opacity:.4}
.corona{inset:-25%;display:grid;place-items:center;pointer-events:none}
.corona i{position:absolute;width:55%;aspect-ratio:1;border-radius:50%;border:2px solid #ffeda9;box-shadow:0 0 16px #ffbe4e,inset 0 0 13px #ffd275;opacity:0}
.corona i:nth-child(2){border-width:1px;border-style:dashed}
.corona i:nth-child(3){width:77%;border-width:3px;border-color:#fff4d2}
.dust{inset:0}
.dust i{width:1%;height:13%;border-radius:100%;background:linear-gradient(white,var(--hue),transparent);box-shadow:0 0 6px var(--aura)}
.title{display:flex;align-items:center;justify-content:space-between;margin:0 2px 12px;gap:6px}
.title h3,.title small{white-space:nowrap}
.title small{color:#d2e1f7;font-size:clamp(11px,3vw,14px)}
.results .hero{isolation:isolate;width:100%;display:flex;position:relative;overflow:hidden;align-items:center;text-align:left;height:clamp(154px,32dvh,300px);padding:0 5%;background:linear-gradient(120deg,var(--deep),#0a1831);border-radius:16px;border:1px solid var(--hue);box-shadow:0 0 21px var(--glow),0 5px 14px #050f23}
.sparks{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.sparks i{position:absolute;opacity:0;font:17px Georgia;color:#fffacc;text-shadow:0 0 7px #ffbd3f}
.hero img,.spread img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 12%;z-index:-2}
.spotlight img{width:70%;left:auto;object-position:center 14%}
.hero::before,.spread button::before,.hero::after{content:'';position:absolute;inset:0;pointer-events:none}
.hero::before{z-index:-1;background:linear-gradient(92deg,var(--deep) 10%,var(--deep) 30%,transparent 67%),linear-gradient(transparent 60%,#040b19bd)}
.hero::after{background:linear-gradient(115deg,transparent 38%,#fffde67d 48%,transparent 58%);transform:translateX(-125%)}
.inscription{display:grid;justify-items:start;gap:5px;color:#fff1d6;text-shadow:0 1px 4px #090815;font-size:13px;max-width:61%}
.inscription strong{font-size:16px;letter-spacing:.09em;color:var(--hue)}
.inscription b{font:bold clamp(22px,6.5vw,32px)/1.13 Georgia}
.inscription .role{color:#dde8fd;font-size:12px}
.gain{font-weight:bold;color:var(--hue)}
.inspect{margin-top:8px;padding:6px 10px;border:1px solid #f6d59b66;background:#070c2399;border-radius:6px;color:#fff1ce;font-size:12px}
.solo .hero{height:clamp(290px,calc(100dvh - 258px),566px);align-items:end;padding-bottom:22px}
.solo .hero::before{background:linear-gradient(transparent 30%,#02091e3a 50%,#02091ee8 91%),linear-gradient(38deg,var(--glow),transparent 60%)}
.solo .inscription{max-width:none}
.solo .inscription b{font-size:31px}
.spread{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(5px,1.65vw,9px);margin-top:13px;perspective:820px}
.results .spread button[class]{position:relative;isolation:isolate;display:flex;flex-direction:column;overflow:hidden;justify-content:space-between;aspect-ratio: .64;padding:0;border:1px solid var(--hue);border-radius:8px;background:var(--deep);color:#fff;box-shadow:0 3px 8px #0006;font:700 clamp(10px,2.75vw,13px)/1.15 system-ui}
.results .spread button[class][aria-pressed=true]{box-shadow:0 0 0 2px white,0 0 14px var(--aura)}
.spread strong{padding:3px 5px;background:var(--deep);color:var(--hue);border-radius:0 0 5px;text-shadow:0 1px 2px black}
.spread button span{padding:13px 1px 5px;background:linear-gradient(transparent,#040b20 70%);text-align:center;color:#fff}
.spread button::before{background:radial-gradient(circle,var(--hue),var(--deep));opacity:0}
.results .back{width:100%;margin-top:15px;font-weight:650;background:linear-gradient(#ffebb6,#d69f56);color:#231421;border-color:#ffdb95}
@media(max-height:700px){
 .spotlight .hero{height:clamp(142px,27dvh,184px)}
 .inscription{gap:3px}.inspect{margin-top:3px}
 .spread button[class]{max-height:15dvh}
 .title{margin-bottom:8px}
 .results .back{margin-top:10px}
}
@media(prefers-reduced-motion:no-preference){
 .seal>svg:first-child{animation:cast 1.5s cubic-bezier(.15,.75,.35,1) both}
 .dial{animation:spin 2s ease-out both}
 .rays{animation:spin 6s linear infinite}
 .dust i{animation:stream .86s var(--d) cubic-bezier(.58,0,.94,.6) both}
 .crystal{animation:summon 1.5s ease-in-out both}
 .seal .box{animation:chest .85s ease-in both}
 .box+.crystal{animation-delay:.4s;animation-duration:1.1s}
 .reveal:not(.instant) .sparks i{animation:ascend 1.4s var(--d) ease-out both}
 .flare{animation:shine 1.4s ease-in-out both}
 .SSR .seal .crystal,.SSR .flare,.SSR .seal>svg:first-child{animation-duration:1.93s}
 .SSR .seal .box+.crystal{animation-duration:1.5s}
 .SSR .corona i{animation:corona .83s .95s cubic-bezier(.16,.7,.28,1) both}
 .SSR .corona i:nth-child(2){animation-delay:1.07s}
 .SSR .corona i:nth-child(3){animation-delay:1.19s;animation-duration:.69s}
 .reveal:not(.instant) .spread button{animation:unseal .48s var(--delay) cubic-bezier(.22,.75,.28,1.1) backwards}
 .reveal:not(.instant) .spread button::before{animation:fade .43s var(--delay) both}
 .reveal:not(.instant) .hero{animation:enter .49s ease-out}
 .reveal:not(.instant) .hero::after{animation:gloss .8s .28s ease-out}
 .reveal.SSR:not(.instant) .hero::after{animation-delay:.3s;animation-duration:1.03s}
}
@keyframes corona{0%{transform:scale(.35);opacity:0}33%{opacity:.88}100%{transform:scale(1.75);opacity:0}}
@keyframes ascend{0%{transform:translateY(22px) scale(.35)}22%{opacity:1}100%{transform:translateY(-135px) rotate(80deg);opacity:0}}
@keyframes chest{0%{transform:scale(.75)}40%{transform:rotate(-6deg)}58%{transform:rotate(5deg)}76%{transform:rotate(-4deg);opacity:1}100%{transform:translateY(22px) scale(.8);opacity:0}}
@keyframes cast{from{transform:rotate(-100deg) scale(.35);opacity:0}68%{transform:rotate(8deg) scale(1)}to{transform:rotate(28deg) scale(1.12);opacity:.4}}
@keyframes spin{from{transform:rotate(116deg)}to{transform:rotate(0)}}
@keyframes stream{from{transform:translateY(-460%) scaleY(.45);opacity:0}40%{opacity:1}to{transform:translateY(0) scaleY(1.45);opacity:.25}}
@keyframes summon{0%{transform:scale(.15) translateY(36px);opacity:0}30%,48%{transform:scale(1);opacity:1}70%{transform:scale(.85);opacity:1}94%,100%{transform:scale(1.66);opacity:0}}
@keyframes shine{0%{transform:scale(.1);opacity:.1}64%{transform:scale(.55);opacity:.7}93%,100%{transform:scale(2.1);opacity:.95}}
@keyframes unseal{0%{transform:translateY(14px) rotateY(-89deg);opacity:.01}to{transform:none;opacity:1}}
@keyframes fade{0%,38%{opacity:1}100%{opacity:0}}
@keyframes enter{from{transform:translateY(12px) scale(.96);opacity:0}}
@keyframes gloss{to{transform:translateX(125%)}}
</style>
