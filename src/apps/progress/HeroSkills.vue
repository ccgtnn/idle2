<script setup lang="ts">
import {computed} from 'vue'
import {relicFor} from '../../core/relics'
import {kits,roster,skillSlots,type Id} from '../../modules/heroes'
import GildedFrame from './GildedFrame.vue'
import {portrait} from './album'
const props=defineProps<{hero:Id,illustrated?:boolean,relicActive?:boolean}>()
const relic=computed(()=>relicFor(props.hero))
const info=computed(()=>roster[props.hero])
const kit=computed(()=>kits[info.value.name])
const emblems=[
 ['#ffbd88','M7 18L5 16L17 4L21 3L20 7L8 19M4 13L11 20M7 17L3 21M13 11L19 5'],
 ['#85e6ff','M11 4L13 10L19 12L13 14L11 20L9 14L3 12L9 10ZM18 2V8M15 5H21M19 16V20M17 18H21'],
 ['#d5abff','M6 18A9 9 0 0 1 14 3Q6 8 13 13L10 16L6 18ZM18 6A9 9 0 0 1 10 21Q18 16 11 11L14 8L18 6Z'],
 ['#80e8be','M12 2Q16 5 21 5Q21 17 12 22Q3 17 3 5Q8 5 12 2ZM12 7L16 12L12 17L8 12Z'],
 ['#ffdb77','M5 16L2 7L8 11L12 4L16 11L22 7L19 16ZM6 19H18M12 1V2M4 3L6 5M20 3L18 5']
]
</script>
<template>
 <div class="skill-list" :class="{illustrated}">
  <div class="identity">
   <img :src="portrait(hero)" alt="">
   <GildedFrame v-if="illustrated"/>
   <div><strong>{{info.name}}</strong><div>{{kit[0]}} · {{['воин','страж'].includes(kit[0])?'передний':'задний'}} ряд</div></div>
  </div>
  <div v-for="(label,i) in skillSlots" :key="label" class="skill" :style="{'--ink':emblems[i][0],'--i':i}">
   <svg v-if="illustrated" class="emblem" aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor">
    <circle cx="20" cy="20" r="18" fill="#0c1528" stroke="#b69560"/>
    <circle cx="20" cy="20" r="15.5" stroke-opacity=".55" stroke-dasharray="12 2 1 2"/>
    <path :d="emblems[i][1]" transform="translate(8 8)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
   </svg>
   <small>{{label}}</small>
   <div>{{kit[i+1]}}</div>
   <div v-if="relicActive&&relic?.skills.includes(i)" class="relic-effect" :style="{color:relic.color}"><b>{{relic.name}}</b> · {{relic.effect}}</div>
  </div>
 </div>
</template>
<style scoped>
.identity{display:flex;align-items:center;gap:14px;margin-bottom:12px;color:#c1d3ea}
.identity strong{font:700 21px Georgia,serif;color:#fff0ca}
.identity img{width:65px;height:80px;object-fit:cover;object-position:50% 23%;border:1px solid var(--accent);border-radius:10px}
.skill{border-top:1px solid #ffffff22;padding:10px 0;color:#e4ebf9}
.skill small{color:color-mix(in srgb,var(--accent) 52%,white);font-weight:700}
.skill:last-child{background:linear-gradient(100deg,#e8aa3c1c,transparent);border-color:#debe7b66;padding-left:10px}
.skill:last-child small{color:#ffdc8e}
.illustrated{background:linear-gradient(110deg,#132440f5,#080f22f5);border-radius:14px;border:1px solid #ae8a50;box-shadow:inset 0 0 0 3px #081329,inset 0 0 0 4px #ffcf8238;overflow:hidden}
.illustrated .identity{position:relative;isolation:isolate;min-height:116px;margin:0;overflow:hidden;border-bottom:1px solid #d6b470;--corner:46px;background:linear-gradient(110deg,var(--enamel),#0b162e)}
.illustrated .identity img{position:absolute;inset:0 0 0 auto;width:58%;height:100%;object-position:50% 18%;border-radius:0;border:0;mask-image:linear-gradient(90deg,transparent,#000 50%);z-index:-1}
.illustrated .identity>div{padding:20px 0 18px 29px;max-width:51%;font-size:13px;text-shadow:0 1px 5px #050a12;color:#d9e4f5}
.illustrated .identity strong{display:block;color:var(--accent);font-size:23px;margin-bottom:5px}
.illustrated .skill{position:relative;padding:13px 14px 14px 65px;line-height:1.45;font-size:14px;border:none}
.illustrated .skill::before{content:"";position:absolute;inset:0 auto 0 33px;width:1px;background:#987c52}
.illustrated .skill:nth-child(2)::before{top:50%}
.illustrated .skill:last-child::before{bottom:50%}
.illustrated .skill+.skill::after{content:"";position:absolute;inset:0 12px auto 60px;height:1px;background:linear-gradient(90deg,#eec67e47,transparent)}
.illustrated .skill small{color:var(--ink);font-size:13px;letter-spacing:.2px;display:block;margin-bottom:3px}
.relic-effect{margin-top:8px;padding:8px;border-radius:6px;background:#d5b77212;border:1px solid #d5b77244;font-size:12px}
.emblem{position:absolute;left:13px;top:calc(50% - 20px);width:40px;color:var(--ink);filter:drop-shadow(0 0 4px color-mix(in srgb,currentColor 38%,transparent))}
.illustrated .skill:last-child{background:radial-gradient(ellipse at bottom left,#f5af3e2b,transparent 83%);padding-bottom:18px}
@media(max-width:360px){
 .illustrated .identity>div{font-size:12px}
 .illustrated .identity strong{font-size:21px}
 .illustrated .identity :deep(.glint:first-of-type){left:4%;top:44%}
}
@media(prefers-reduced-motion:no-preference){
 .illustrated .skill{animation:unveil .28s ease-out calc(var(--i)*55ms) both}
 @keyframes unveil{from{opacity:.3;transform:translateY(7px)}}
}
</style>
