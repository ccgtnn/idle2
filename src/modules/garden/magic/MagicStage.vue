<script setup lang="ts">
import SkyLayer from './sky/SkyLayer.vue'
import PlantPortrait from './PlantPortrait.vue'
import {artFor} from './wings/catalog'
import {legends} from './legends'
import {wingNames,attracts} from './rare'
import {plantName} from './evolution'
import {computed,ref} from 'vue'
import type {Grove} from './state'
import {open,title,wings,colors,bank} from './catalog'
import {clue,guardians} from './journal'
import {art,wingArt} from './assets'
import {nextWing,capacity,visitors} from './traps'
import {element} from './traits'
import {bulkPreview} from './harvest'
import ChainPanel from './chain/ChainPanel.vue'
import type {Action} from './useGrove'
const p=defineProps<{s:Grove,act:Action,chosen:number,moving:boolean,active:boolean}>()
const emit=defineEmits<{sky:[],choose:[i:number],trap:[side:number],gather:[]}>()
const clean=ref(false)
const night=computed(()=>Math.floor(p.s.clock/180000)%2)
const x=[16.3,31.4,68.6,83.7],y=[39,54.5,70,85.5]
const insects=computed(()=>[0,1].flatMap(side=>{
 const e=nextWing(p.s,side)
 if(e<0)return []
 const bait=p.s.cages[side].bait
 const flower=bait!==undefined?p.s.beds.findIndex((f,i)=>bank(i)===side&&f?.id===bait):p.s.beds.findIndex((f,i)=>!!f&&bank(i)===side&&(element(f)===e||f.bloom===e||attracts(f)===e||artFor(f.skill)?.wing===e))
 const a=flower>=0?flower:p.s.beds.findIndex((f,i)=>f&&bank(i)===side)
 // A captured visitor takes the decorative slot, keeping the four-sprite budget.
 const host=p.s.beds.findIndex((f,i)=>bank(i)===side&&f?.mutation&&legends.some(v=>v.host===f.mutation&&p.s.wings[v.id]))
 const guest=host<0?undefined:legends.find(v=>v.host===p.s.beds[host]?.mutation)
 const second=guest?.id??visitors(p.s,side).find(id=>id!==e)
 return [{id:e,x:a<0?(side?73:27):x[a%4],y:a<0?30:y[Math.floor(a/4)]-12,side},
 ...(second===undefined?[]:[{id:second,x:guest?x[host%4]:side?73:27,y:guest?y[Math.floor(host/4)]-7:38,side}])]
}))
const tracking=computed(()=>{
 const j=p.s.journal
 if(p.moving||clean.value||j.step<3||j.found[j.focus])return null
 return clue(p.s,j.focus)
})
const harvest=computed(()=>bulkPreview(p.s))
</script>
<template>
 <section class="orchard">
 <div class="terrace" :class="{night,clean}">
  <div class="garden-landscape"></div><div class="moonlight"></div>
  <SkyLayer :clean="clean" :now="s.clock" :last="s.sky.last" @open="emit('sky')"/>
  <button class="view-toggle" :aria-label="clean?'Показать разметку':'Любоваться садом'" @click="clean=!clean">{{clean?'⊞':'✧'}}</button>
  <div class="avenue" aria-hidden="true">
   <span class="decor-art decor-3"></span><span class="decor-art decor-1"></span><span class="decor-art decor-1 right"></span>
   <span class="decor-art decor-0"></span>
  </div>
  <button v-for="(c,side) in s.cages" :key="side" class="cage" :style="{left:side?'86%':'14%'}"
   :disabled="clean" :aria-label="side?'Правая ловушка':'Левая ловушка'" @click="emit('trap',side)">
   <img :src="art('wing',11)" alt=""><small :class="{ripe:c.catches.length}">{{c.catches.length}}/{{capacity(c)}}</small>
  </button>
  <div class="plots">
   <button v-for="(f,i) in s.beds" :key="i" class="plot" :disabled="clean"
    :class="{selected:active&&chosen===i,moving:moving&&chosen===i,locked:!open(s.size,i),empty:!f}"
    :style="{left:x[i%4]+'%',top:y[Math.floor(i/4)]+'%','--aura':f?colors[element(f)]:''}"
    :aria-label="(f?plantName(f):open(s.size,i)?'Свободное место':'Закрытое место')+' '+(i+1)" @click="emit('choose',i)">
    <template v-if="f">
     <span class="soil"></span>
     <PlantPortrait class="organism" :class="{awakened:f.path,wet:f.charges}" :key="f.id+100*f.bloom+10000*(f.mutation||0)" :plant="f"/>
     <small v-if="f.gift===2" class="pick-mark">{{f.hold?'◷':f.stored>=4?'✦':f.stored+'/4'}}</small><small v-else-if="f.stored" class="pick-mark" :class="{kept:f.reserve}">{{f.reserve?'◆ ':''}}{{harvest.byBed[i]?'+'+harvest.byBed[i]:f.reserve?'':'!'}}</small>
    </template>
    <span class="plot-mark" v-else>{{open(s.size,i)?'+':'·'}}</span>
    <span v-if="tracking?.path.includes(i)" class="trail">{{tracking.path.indexOf(i)+1}}</span>
    <span v-else-if="tracking?.candidates.includes(i)" class="trail next">{{tracking.path.length+1}}</span>
   </button>
  </div>
  <span v-if="s.journal.active>=0" class="keeper" :key="s.journal.active"><img :src="art('guardian',s.journal.active)" :alt="guardians[s.journal.active].name"></span>
  <span v-for="(b,i) in insects" :key="b.side+'-'+b.id" class="visitor" :style="{left:b.x+'%',top:b.y+'%',animationDelay:-i*2.7+'s'}"><img :src="wingArt(b.id)" :alt="wingNames[b.id]"></span>
  <span v-for="i in 4" :key="i" class="firefly" :style="{'--fly':i}"></span>
 </div>
 <div class="harvest-bar">
  <div><b>{{night?'☾ Ночь':'☼ День'}}</b> · {{s.beds.filter(Boolean).length}} из {{s.size}} мест
   <small v-if="harvest.reserved" class="kept-info">◆ В запасе · {{harvest.reserved}}</small>
   <small v-if="harvest.blocked" class="kept-info">Нет места · {{harvest.blocked}}</small>
  </div>
  <button class="primary" :disabled="!harvest.total" aria-label="Собрать всё" @click="emit('gather')">{{harvest.total?'Собрать всё  +'+harvest.total:harvest.blocked?'Склад заполнен':harvest.reserved?'Запас сохранён':'Урожай растёт'}}</button>
 </div>
 <ChainPanel v-if="!clean&&!moving&&s.beds.some(f=>f?.mutation)" :s="s" :act="act"/>
 </section>
</template>
