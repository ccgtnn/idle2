<script setup lang="ts">
import type {EventKind} from './season'
import type {SeasonKey} from './calendar'
defineProps<{weather:EventKind|null,season:SeasonKey,cssEffects:boolean}>()
</script>
<template>
<div class="glade" :class="[weather,'season-'+season]" aria-hidden="true">
 <div class="season-light"></div>
 <div v-if="cssEffects&&(season==='autumn'||season==='winter')&&weather!=='rain'&&weather!=='wind'" class="season-fall"><span v-for="n in 6" :key="n" :style="{'--sx':(n*37)%100+'%','--sl':-(n*.79)+'s','--sd':(7+n%5)+'s'}"/></div>
 <div class="shafts"></div>
 <div class="canopy"><span v-for="n in 5" :key="n"></span></div>
 <div class="butterfly"><span></span></div>
 <div class="butterfly blue"><span></span></div>
 <div class="swallows">
  <svg v-for="n in 3" :key="n" viewBox="0 0 36 22" fill="#173831" xmlns="http://www.w3.org/2000/svg">
   <path d="M0 1 Q13 0 18 10 Q24 1 36 1 Q24 6 19 16 L20 21 L17 19 L14 21 L16 16 Q12 6 0 1"/>
  </svg>
 </div>
</div>
</template>
<style>
.glade{position:absolute;inset:0;pointer-events:none;overflow:hidden}
/* Tint only the existing painted clearing, not the buildings, products or controls. */
.season-light{position:absolute;inset:0;pointer-events:none}
.season-fall{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.season-fall span{position:absolute;left:var(--sx);top:-3%;width:5px;height:9px;animation:season-drift var(--sd) linear infinite;animation-delay:var(--sl)}
.season-autumn .season-fall span{background:#e7ae62;border-radius:10px 0;}
.season-winter .season-fall span{background:#fff9;border-radius:50%;width:4px;height:4px;}
@keyframes season-drift{to{transform:translate(10cqw,105cqh) rotate(150deg)}}
@media(prefers-reduced-motion:reduce){.season-fall{display:none}}
.glade.season-summer .season-light{background:linear-gradient(130deg,#ffb9481c,transparent 65%)}
.glade.season-autumn .season-light{background:linear-gradient(155deg,#91612f30,#daa65b28 55%,#aa5a2024)}
.glade.season-winter .season-light{background:linear-gradient(140deg,#a9dafa53,#c5e6fa38 55%,#8dc4dc44)}
.season-winter .butterfly,.season-winter .swallows{display:none}
.season-autumn .canopy span{background:linear-gradient(120deg,#b98139 38%,#e7ba5d 48%,#945026 55%)}
.glade.rain{background-color:#1c477737}
.glade.sun{background-color:#ffd45821}
.glade.wind{background-color:#baf3de19}
.glade .shafts{position:absolute;inset:0 0 36%;background:linear-gradient(119deg,transparent 27%,#ffffbf22 31%,transparent 33%,#fff8be18 37%,transparent 44%,#ffffe118 54%,transparent 58%);opacity:.7}
.glade.sun .shafts{opacity:1}
.canopy span{position:absolute;top:0;width:4cqw;height:7cqw;border-radius:95% 0;background:linear-gradient(120deg,#88b72e 38%,#cee865 48%,#568b30 55%);box-shadow:1px 1px 1px #002f23;transform-origin:top left;animation:rustle 3.1s ease-in-out infinite alternate}
.canopy span:nth-child(1){left:3%;top:6%;rotate:22deg}
.canopy span:nth-child(2){left:30%;rotate:-15deg;animation-delay:-2s}
.canopy span:nth-child(3){left:76%;top:6%;rotate:-22deg}
.canopy span:nth-child(4){left:95%;top:24%;rotate:-20deg;animation-delay:-1s}
.canopy span:nth-child(5){left:2%;top:56%;rotate:-72deg}
.wind .canopy span{animation-duration:1.6s}
@keyframes rustle{from{transform:rotate(-9deg)}to{transform:rotate(13deg)}}
.butterfly{position:absolute;left:8%;top:48%;animation:meander 19s ease-in-out infinite;transition:opacity 1s;--wing:#ffad2b}
.blue{left:93%;top:68%;scale:-1 1;animation-duration:24s;animation-delay:-6s;--wing:#53e2fa}
.butterfly span{position:absolute;width:2px;height:2.8cqw;background:#482925;rotate:26deg;animation:hovering 1.7s ease-in-out infinite alternate}
.butterfly span:before,.butterfly span:after{content:'';position:absolute;width:2.2cqw;height:3cqw;background:radial-gradient(circle at 40% 35%,#fff7c4 13%,var(--wing) 18% 54%,#9d511d);border:1px solid #593922;border-radius:75% 40% 60% 85%;right:100%;transform-origin:right;animation:flutter .17s ease-in-out infinite alternate}
.butterfly span:after{scale:-1 1}
@keyframes flutter{to{transform:scaleX(.18) rotate(12deg)}}
@keyframes hovering{to{transform:translateY(-2cqw) rotate(-40deg)}}
@keyframes meander{0%,100%{transform:translate(0,0)}24%{transform:translate(32cqw,-18cqh)}42%{transform:translate(65cqw,-4cqh)}68%{transform:translate(46cqw,12cqh)}85%{transform:translate(8cqw,8cqh)}}
.swallows{position:absolute;width:21cqw;aspect-ratio:112/52;left:-25%;top:30%;opacity:.68;animation:passage 29s linear infinite 5s}
/* Move the outer image. Animating SVG path geometry forces layout even offscreen. */
.swallows svg{position:absolute;width:32%;animation:beat .45s infinite alternate}
.swallows svg:nth-child(2){left:32%;top:52%;width:26%;animation-delay:-.3s}
.swallows svg:nth-child(3){left:67%;top:17%;width:27%;animation-delay:-.15s}
@keyframes beat{to{transform:scaleY(.38)}}
@keyframes passage{0%{visibility:visible}22%{transform:translate(130cqw,-23cqh);visibility:visible}22.1%,100%{transform:translate(130cqw,-23cqh);visibility:hidden}}
.rain .butterfly,.rain .shafts,.rain .swallows,.wind .butterfly,.wind .swallows{display:none}
@media(prefers-reduced-motion:reduce){.butterfly,.swallows,.canopy{display:none}}
</style>
