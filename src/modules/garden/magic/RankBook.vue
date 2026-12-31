<script setup lang="ts">
import ChainPanel from './chain/ChainPanel.vue'
import SkyLink from './sky/SkyLink.vue'
import HuntLink from "./HuntLink.vue"
import SecretBook from "./SecretBook.vue"
import RareBook from './RareBook.vue'
import EvolutionBook from './EvolutionBook.vue'
import {computed,ref} from 'vue'
import {art} from './assets'
import {grades,research} from './lab'
import type {Grove} from './state'
import {colors,effects,elements,families,tree,wings} from './catalog'
const p=defineProps<{s:Grove,initial:number}>()
const emit=defineEmits<{sky:[],hunt:[],brew:[e:number],pick:[i:number,id:number]}>()
const rank=computed(()=>research(p.s))
const section=ref(0)
const pane=ref(p.initial)
</script>
<template>
 <div class="seg"><button v-for="(label,k) in ['Путь','Развитие','Бабочки','Тайны']" :key="k" :aria-pressed="pane===k" @click="pane=k">{{label}}</button></div>
 <EvolutionBook v-if="pane===1" :s="s" @brew="emit('brew',$event)" @pick="(i,id)=>emit('pick',i,id)"/>
 <template v-else-if="pane===2">
  <SkyLink :now="s.clock" :last="s.sky.last" @click="emit('sky')"/>
 <HuntLink :s="s" @click="emit('hunt')"/>
  <RareBook :s="s" @brew="emit('brew',$event)" @pick="(i,id)=>emit('pick',i,id)"/>
 </template>
 <template v-else-if="pane===3">
 <ChainPanel/>
 <SecretBook :s="s" @brew="emit('brew',$event)" @pick="emit('pick',$event,0)"/>
 </template>
 <div v-else style="margin-top:12px">
 <h2>Путь алхимика</h2>
 <div class="sample">
  <img :src="art('bottle',11)" alt="">
  <div><strong>{{grades[rank.level].name}}</strong>
  <small v-if="rank.next">До ступени «{{rank.next.name}}»</small>
  <small>{{rank.count}}{{rank.next?'/'+rank.next.count:''}} настоев · {{rank.kinds}}{{rank.next?'/'+rank.next.kinds:''}} рецептов</small></div>
 </div>
 <div class="meter"><span :style="{width:(rank.next?Math.min(1,rank.count/rank.next.count,rank.kinds/rank.next.kinds):1)*100+'%'}"></span></div>
 <p class="hint">Ступень определяет силу новых флаконов. Приготовленные сохраняют исходное качество.</p>
 <div class="rank-row" v-for="(g,k) in grades" :key="k" :class="{here:k===rank.level}"><b>{{g.name}}</b><span>{{g.count}} варок · {{g.kinds}} вид.</span><em :class="{benefit:g.power>0}">{{g.power>0?'+':''}}{{g.power}}%</em></div>
 <h3>Атлас · {{s.known.filter(Boolean).length}}/24 формы</h3>
 <div class="potions"><button v-for="(v,k) in families" :key="v" :aria-pressed="section===k" :aria-label="v" @click="section=k"><img :src="art('plant',k*4)" alt=""></button></div>
 <h2>{{families[section]}}</h2>
 <div class="line-item" v-for="(b,j) in tree[section]" :key="b.name">
  <img :src="art('plant',section*4+1+j)" alt="">
  <div><b :style="{color:colors[b.element]}">{{b.name}} {{s.known[section*4+1+j]?'✓':''}}</b>
  <small>{{elements[b.element]}} · {{wings[b.element]}}</small>
  <small>{{effects[b.passive][0]}} → {{b.paths.map(e=>effects[e][0]).join(' или ')}}</small></div>
  <button class="secondary" @click="emit('brew',b.element)">Рецепт</button>
 </div>
 </div>
</template>
