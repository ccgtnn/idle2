<template>
 <span class="engraving" aria-hidden="true">
  <svg v-for="n in 4" :key="n" class="corner" viewBox="0 0 76 76" fill="none" stroke="currentColor" stroke-width="1.2">
   <path d="M0 62V0H62C32 3 25 12 18 18S3 32 0 62" fill="#0c1938" fill-opacity=".86" stroke="none"/>
   <g v-for="side in [0,1]" :key="side" :transform="side?'matrix(0 1 1 0 0 0)':undefined">
    <path d="M3 3H74M8 20C25 0 41 22 49 5C45 11 34 9 29 7Q17 4 8 20Z" fill="#a46a2c"/>
    <path d="M5 32C14 11 28 6 31 16C33 24 21 23 25 17M34 16Q45 18 57 6"/>
    <path d="M10 14Q12 4 22 5Q18 10 10 14M51 9L60 5 68 6 59 8Z" fill="#ffe9ae" stroke="none"/>
    <circle cx="38" cy="20" r="1.4" fill="currentColor" stroke="none"/>
   </g>
   <path d="M7 7L17 11 21 21 11 17Z" stroke="#573416" fill="currentColor"/>
   <path d="M10 10L16 12 19 19 12 16Z" fill="var(--accent)" stroke="#fff5d8" stroke-width=".6"/>
  </svg>
  <svg class="diadem" viewBox="0 0 144 30" fill="none" stroke="currentColor">
   <g v-for="side in [0,1]" :key="side" :transform="side?'translate(144) scale(-1 1)':undefined">
    <path d="M0 3C24 4 27 17 46 12S65 18 72 27V0H0" fill="#0b1932" fill-opacity=".87" stroke="none"/>
    <path d="M1 3Q14 3 28 10C44 19 51 3 65 16M15 3C32 5 35 12 46 7Q60 1 65 12M45 16Q57 9 68 22"/>
    <path d="M33 6Q37 4 50 3Q40 10 33 6M52 6L64 4 67 10Z" fill="#ffe5a0" stroke="none"/>
    <circle cx="39" cy="17" r="1.5" fill="currentColor" stroke="none"/>
   </g>
   <path d="M59 3H85L72 27Z" fill="#553415"/>
   <path d="M72 0L82 6 72 21 62 6Z" fill="var(--accent)"/>
   <path d="M72 0V7L62 6ZM72 7V21L82 6Z" stroke="none" fill="#fff" opacity=".6"/>
   <path d="M72 7V21L62 6Z" stroke="none" fill="#120829" opacity=".5"/>
  </svg>
  <i v-for="n in 6" :key="'star'+n" class="glint" :style="{'--n':n}"/>
 </span>
</template>
<style scoped>
.engraving,.corner,.diadem,.glint{position:absolute;pointer-events:none}
.engraving{inset:0;color:#ffda89;overflow:hidden;border-radius:inherit;box-shadow:inset 0 0 0 3px #0b1327a1,inset 0 0 0 4px #ffdd9775}
.corner,.diadem{filter:drop-shadow(0 1px 1.5px #341a05)}
.corner{left:0;top:0;width:var(--corner,clamp(52px,17vw,78px))}
.corner:nth-child(even){left:auto;right:0;scale:-1 1}
.corner:nth-child(n+3){top:auto;bottom:0;transform:scaleY(-1)}
.diadem{width:36%;top:0;left:32%}
.glint{height:12px;aspect-ratio:.82;opacity:.9;top:18%;left:8%;background:#fff6d2;clip-path:polygon(50% 0,62% 39%,100% 50%,62% 60%,50% 100%,38% 60%,0 50%,38% 39%)}
.glint:nth-of-type(2){top:78%;left:17%;height:7px}
.glint:nth-of-type(3){top:47%;left:93%;height:9px}
.glint:nth-of-type(4){top:70%;left:89%;height:14px}
.glint:nth-of-type(5){top:58%;left:4%;height:7px}
.glint:nth-of-type(6){top:4%;left:49%;height:8px}
@media(prefers-reduced-motion:no-preference){
 .glint{animation:twinkle 3.7s ease-in-out calc(var(--n) * -.61s) infinite}
 .engraving::after{content:"";position:absolute;inset:0;background:linear-gradient(112deg,transparent 33%,#fff9dc2b 49%,#fff8cf5c 52%,transparent 61%);animation:illuminate 1.05s .06s ease-in-out both}
 @keyframes illuminate{from{transform:translateX(-85%)}to{transform:translateX(85%)}}
 @keyframes twinkle{0%,100%{opacity:.18;transform:scale(.48)}42%{opacity:1;transform:scale(1.15) rotate(15deg)}59%{opacity:.68;transform:scale(.82)}}
}
</style>
