<script setup lang="ts">
import type {EventKind} from './season'
defineProps<{weather:EventKind|null}>()
</script>
<template>
<div class="glade" :class="weather" aria-hidden="true">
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
.glade{position:absolute;inset:0;pointer-events:none;overflow:hidden;transition:background-color 2s}
.glade.rain{background-color:#1c477737}
.glade.sun{background-color:#ffd45821}
.glade.wind{background-color:#baf3de19}
.glade .shafts{position:absolute;inset:0 0 23%;background:linear-gradient(119deg,transparent 27%,#ffffbf35 31%,transparent 33%,#fff8be26 37%,transparent 44%,#ffffe127 54%,transparent 58%);mask-image:linear-gradient(#000,transparent);animation:drift 9s ease-in-out infinite alternate}
@keyframes drift{from{transform:translateX(-7%);opacity:.4}to{transform:translateX(6%)}}
.canopy span{position:absolute;top:0;width:4cqw;height:7cqw;border-radius:95% 0;background:linear-gradient(120deg,#88b72e 38%,#cee865 48%,#568b30 55%);box-shadow:1px 1px 1px #002f23;transform-origin:top left;animation:rustle 3.1s ease-in-out infinite alternate}
.canopy span:nth-child(1){left:3%;top:6%;rotate:22deg}
.canopy span:nth-child(2){left:30%;rotate:-15deg;animation-delay:-2s}
.canopy span:nth-child(3){left:76%;top:6%;rotate:-22deg}
.canopy span:nth-child(4){left:95%;top:24%;rotate:-20deg;animation-delay:-1s}
.canopy span:nth-child(5){left:2%;top:56%;rotate:-72deg}
.wind .canopy span{animation-duration:.85s}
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
.rain .butterfly,.rain .shafts,.rain .swallows{display:none}
@media(prefers-reduced-motion:reduce){.butterfly,.swallows,.canopy{display:none}}
</style>
