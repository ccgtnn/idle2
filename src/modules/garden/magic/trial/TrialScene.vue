<script setup lang="ts">
import PlantPortrait from '../PlantPortrait.vue'
import {artFor} from '../wings/catalog'
import {wingArt} from '../assets'
import {computed} from 'vue'
import type {Plant} from '../state'
import {art} from '../assets'
import {opponents,moves,roleOf,verdict,turnLimit,burst,type Battle} from './battle'
const p=defineProps<{battle:Battle,plants:Plant[]|null,foe:number,max:number,last?:{skill?:number,action:number,hit:number,hurt:number,healed:number,storm:boolean}}>()
const invoked=computed(()=>artFor(p.last?.skill))
const enemy=computed(()=>opponents[p.foe])
</script>
<template>
 <section class="arena" :class="{rage:battle.rage!==undefined}">
  <div class="garden-landscape"></div>
  <div class="health">
   <span>Отряд · {{battle.hp}}/{{max}}<i><em :style="{width:100*battle.hp/max+'%'}"></em></i></span>
   <span>{{enemy.name}} · {{battle.enemy}}<i><em :style="{width:100*battle.enemy/enemy.hp+'%'}"></em></i></span>
  </div>
  <div class="encounter" :key="battle.turn">
   <PlantPortrait v-for="(m,n) in moves" :key="n" :class="['ally','a'+n,{strike:last&&roleOf(last.action)===n}]" :plant="plants?.[n]" :fallback="m.plant"/>
   <img class="foe" :class="{hurt:last?.hit}" :src="art('boss',battle.rage!==undefined?5:foe)" :alt="enemy.name">
   <img v-if="invoked" class="flutter" :src="wingArt(invoked.wing)" :alt="invoked.name">
   <span class="tag" v-if="last?.hurt||last?.healed">{{last.healed?'+'+last.healed:''}} {{last.hurt?'−'+last.hurt:''}}</span>
   <span v-if="last?.hit" class="tag hit">{{last.storm?'✦ ':''}}−{{last.hit}}</span>
  </div>
  <div class="energy">
   <span>{{battle.result==='fight'?'Ход '+(battle.turn+1)+'/'+turnLimit:verdict[battle.result]}}</span>
   <i><em :style="{width:battle.energy+'%'}"></em></i>
   <span>✦ {{battle.energy}}/100</span>
  </div>
 </section>
 <small class="storm">При 100 энергии буря наносит {{plants?'от ':''}}{{burst}} урона сквозь броню.</small>
</template>
<style scoped>
.arena{position:relative;isolation:isolate;overflow:hidden;border-radius:15px;border:1px solid #adab70;margin-top:9px;background:#2a4032}
.arena .garden-landscape{z-index:-2;background-position:center 54%}
.arena:before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,#152822 0%,#162826d9 19%,#23413326 46%,#23312044 66%,#11241f 96%);z-index:-1}
.arena.rage{border-color:#f38759}
.arena.rage:before{background:linear-gradient(#341720 0%,#58182580 30%,#bd2c1555 68%,#3b1621 95%)}
.health,.energy{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 10px;color:#fff1cb;font-weight:600;font-size:clamp(11px,2.9vw,13px)}
.health span{flex:1}
.health span+span{text-align:right}
.arena i{display:block;background:#0a1e1f;border-radius:7px;overflow:hidden;height:6px;margin-top:5px;box-shadow:0 0 0 1px #d2c59854}
.arena em{display:block;height:100%;background:#84d88c;transition:width .28s}
.health span+span em{background:#fe9278;margin-left:auto}
.energy i{flex:1;margin:0}
.energy em{background:linear-gradient(90deg,#8d91fd,#b3faff)}
.encounter{height:clamp(105px,29vw,156px);position:relative;pointer-events:none}
.encounter img{position:absolute;object-fit:contain;object-position:bottom;filter:drop-shadow(0 4px 2px #1920106b)}
.foe{right:2%;bottom:6%;width:43%;height:94%}
.ally{width:26%;height:70%}
.a2{left:2%;bottom:38%;height:61%}
.a1{left:24%;bottom:11%;height:78%}
.a0{left:5%;bottom:0;height:61%}
.tag{position:absolute;left:13%;top:1%;font-weight:700;font-size:13px;color:#fff0cc;background:#192e26e0;border-radius:10px;padding:2px 6px}
.tag.hit{left:auto;right:13%;background:#481e1adc}
.storm{text-align:center}
@media(min-width:761px) and (max-height:880px){.encounter{height:136px}}
.flutter{width:21%;height:47%;left:39%;bottom:48%;transform:rotate(-14deg)}
@media(prefers-reduced-motion:no-preference){
 .flutter{animation:cross .85s ease-out both}
 @keyframes cross{0%{transform:translate(-130%,83%) scale(.38) rotate(24deg);opacity:0}35%{transform:translate(-46%,-4%) scale(1.12) rotate(-22deg);opacity:1}70%{transform:translate(34%,24%) rotate(18deg)}100%{transform:translate(110%,3%) scale(.68);opacity:0}}
 .strike{animation:lash .35s ease-out}
 .hurt{animation:recoil .24s ease-out .13s}
 .tag{animation:rise .44s ease-out}
}
@keyframes lash{40%{transform:translateX(20%) rotate(6deg)}}
@keyframes recoil{50%{transform:translateX(6%) rotate(4deg)}}
@keyframes rise{from{transform:translateY(15px);opacity:.3}}
</style>
