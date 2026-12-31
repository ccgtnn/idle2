<script setup lang="ts">
import BaitBook from "./studies/BaitBook.vue"
import {mastered} from './net/flight'
import SkyLink from './sky/SkyLink.vue'
import HuntLink from "./HuntLink.vue"
import {wingNames,species,firstRecipe} from './rare'
import {recipes} from './lab'
import {evolution} from './evolution'
import {sail} from './secrets'
import {sameSide} from './traits'
import {pairText,paired} from './pairs'
import {computed} from 'vue'
import {art,wingArt} from './assets'
import {banks,wings,elements,colors,sourceNames,seconds} from './catalog'
import {aim,capacity,catchList,emptyCage,flight,full,improve,visitors} from './traps'
import type {Action} from './useGrove'
import type {Grove} from './state'
const p=defineProps<{s:Grove,side:number,act:Action}>()
const emit=defineEmits<{sky:[],net:[],hunt:[],switch:[side:number],brew:[e:number]}>()
const c=computed(()=>p.s.cages[p.side])
const pool=computed(()=>[...new Set(visitors(p.s,p.side))])
const next=computed(()=>flight(p.s,p.side))
const extra=computed(()=>evolution.filter(x=>sameSide(p.s,p.side).some(f=>f.bloom===x.id)))
</script>
<template>
 <div class="seg"><button v-for="(name,k) in banks" :key="k" :aria-pressed="k===side" @click="emit('switch',k)">{{name}} · {{s.cages[k].catches.length}}</button></div>
 <button class="net-link" aria-label="Ловля на лету" @click="emit('net')">
  <img :src="wingArt(s.net.run?.wing??13)" alt="">
  <span><b>Ловля на лету</b><small>{{s.net.run?wingNames[s.net.run.wing]+' · '+(s.net.run.marks.length===3?'Итоги':'Продолжить'):'Три взмаха · Освоено '+s.net.best.filter(n=>n===3).length+'/'+s.net.best.length}}</small></span>›
 </button>
 <SkyLink :now="s.clock" :last="s.sky.last" @click="emit('sky')"/>
 <HuntLink :s="s" @click="emit('hunt')"/>
 <div class="sample">
  <img :src="art('wing',11)" alt="">
  <div><strong>Ловушка {{c.level}} ур. · {{c.catches.length}}/{{capacity(c)}}</strong>
   <small>{{full(c)?'Ловушка заполнена':next.e<0?'Нужны растения':wingNames[next.e]+' ×'+Math.min(next.count,capacity(c)-c.catches.length)+' через '+seconds(c.next-s.clock)}}</small>
   <small v-if="c.catches.length">{{catchList(c.catches)}}</small>
  </div>
 </div>
 <button class="primary wide" :disabled="!c.catches.length" @click="act(()=>emptyCage(s,side),'Бабочки перенесены в лабораторию.')">Забрать улов</button>
 <BaitBook :s="s" :act="act" :side="side"/>
 <p class="pair-hint" v-if="sameSide(s,side).some(f=>f.mutation===sail)">Лунный парус · новые полёты короче на 25%, редкий улов +1 при наличии места.</p>
 <p class="pair-hint" v-if="paired(s,side).length">Соседство стихий · {{paired(s,side).map(e=>pairText(e)+' → '+wingNames[e]).join(' · ')}}</p>
 <p class="pair-hint" v-for="x in extra" :key="x.id">{{x.name}} → {{wings[x.id]}} · +1 за полёт</p>
 <h3>Кого ловить</h3>
 <p class="gloss">При смене цели полная ловушка отправит улов в лабораторию. Полёт начнётся заново.</p>
 <div class="targets"><button v-for="e in [-1,...pool]" :key="e" :aria-pressed="c.target===e" @click="act(()=>aim(s,side,e),'Ловушка настроена.')" :disabled="c.bait!==undefined||e===c.target">
  <img v-if="e>=0" :src="wingArt(e)" alt="">{{e===-1?'По очереди':wingNames[e]}}
 </button></div>
 <div v-for="e in pool" :key="e" class="line-item"><img :src="wingArt(e)" alt=""><span><b :style="{color:species(e)?.color??colors[e]}">{{wingNames[e]}} · {{s.wings[e]}}</b><small><template v-if="species(e)">Редкая · два флакона</template><template v-else>{{elements[e]}}</template>{{mastered(s.net.best,e)?' · Время полёта −20%':''}}</small></span><button class="secondary" @click="emit('brew',firstRecipe(e))">{{species(e)?recipes[firstRecipe(e)].name:'Рецепт'}}</button></div>
 <template v-if="c.level<3"><h3>Улучшение</h3>
 <p class="gloss">Вместимость +3, полёт быстрее. Требуется по {{3*c.level}} ед. кристаллов и янтаря.</p>
 <button class="wide secondary" :disabled="s.materials[0]<3*c.level||s.materials[3]<3*c.level" @click="act(()=>improve(s,side),'Ловушка улучшена.')">Улучшить ловушку</button></template>
 <details><summary>Сочетания стихий и приманки</summary>
  <p class="gloss">Посади две указанные стихии рядом по горизонтали или вертикали на одной поляне. Их сочетание приманит ещё один вид, даже если в саду нет его любимого растения.</p>
  <div class="line-item" v-for="(w,e) in wings" :key="w"><img :src="wingArt(e)" alt=""><div><b>{{w}} {{s.caught[e]?'✓':''}}</b><small>{{sourceNames(e)||'Любое растение'}}</small><small v-if="e">Пара · {{pairText(e)}}</small></div></div>
 </details>
</template>

<style scoped>
.net-link{display:flex;align-items:center;text-align:left;width:100%;gap:10px;background:radial-gradient(ellipse at 15% 15%,#5b623c,#18342e 80%);border:1px solid #d2bd7399;border-radius:14px;padding:5px 12px 5px 6px;margin:9px 0;color:#ffdb8e}
.net-link img{width:57px;height:54px;object-fit:contain}
.net-link span{flex:1}
.net-link b{font:17px Georgia,serif}
</style>
