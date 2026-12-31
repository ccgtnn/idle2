<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {forecastSky,skies,countdown,period} from './catalog'
import {reward,catchSky} from './rules'
import {bank,banks,resources,form} from '../catalog'
import {plantName} from '../evolution'
import {rank,paths} from '../care/effects'
import {recipes} from '../formula'
import {wingArt} from '../assets'
import PlantPortrait from '../PlantPortrait.vue'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
const props=defineProps<{s:Grove,act:Action,side:number}>()
const emit=defineEmits<{back:[],brew:[id:number],plant:[i:number],care:[i:number,path:number]}>()
const s=props.s
const event=computed(()=>forecastSky(s.clock,s.sky.last))
const focus=computed(()=>event.value.active?event.value.sky:event.value.next)
const hosts=computed(()=>s.beds.flatMap((p,i)=>p&&form(p.id)?[{i,p,n:rank(p,focus.value.path)}]:[])
 .sort((a,b)=>b.n-a.n||Number(bank(b.i)===props.side)-Number(bank(a.i)===props.side)))
const i=ref(hosts.value[0]?.i??-1)
const host=computed(()=>s.beds[i.value])
const info=computed(()=>reward(s,i.value))
const species=ref(focus.value.id-21)
const entry=computed(()=>skies[species.value])
const first=computed(()=>s.beds.findIndex(p=>p!==null))
watch(focus,v=>{i.value=hosts.value[0]?.i??-1;species.value=v.path-1})
function catchNow(){
 const r=info.value
 if(!r)return
 const bonus=r.materials?' · '+resources[r.item]+' +'+r.materials:r.time?' · Варка −'+r.time/1000+' с':''
 if(props.act(()=>catchSky(s,i.value,r.event.turn),r.event.sky.name+' ×'+r.wings+bonus,'Время вышло или нет места в запасах.'))species.value=r.event.sky.path-1
}
</script>
<template>
 <section class="skybook">
  <div class="book-title"><button aria-label="Назад к ловушке" @click="emit('back')">‹</button><h2>Аномалии сада</h2><span></span></div>
  <div class="omen" :style="{'--tone':focus.tint}">
   <img :src="wingArt(focus.id)" alt="">
   <div><b>{{focus.title}}</b><strong>{{focus.name}}</strong>
    <small v-if="event.available">Улетит через {{countdown(event.until-s.clock)}}</small>
    <small v-else-if="event.active">Поймана · в лаборатории</small>
    <small v-else>Прилетит через {{countdown(event.again-s.clock)}}</small>
   </div>
  </div>
  <template v-if="event.available||!event.active">
   <p class="hint">Ветка «{{paths[focus.path]}}» · {{focus.gift}}. Для обычного улова подойдёт любое стихийное растение.</p>
   <template v-if="host&&info">
    <div class="host">
     <PlantPortrait :plant="host"/>
     <div><select v-model.number="i" aria-label="Растение для аномалии">
      <option v-for="v in hosts" :value="v.i" :key="v.i">{{v.i+1}} · {{plantName(v.p)}}{{v.n?' ✦ '+v.n:''}}</option>
     </select>
     <small>{{banks[bank(i)]}} · {{rank(host,focus.path)?'Бонус '+rank(host,focus.path)+'/3':'Без бонуса'}}</small></div>
    </div>
    <template v-if="event.available">
     <small v-if="info.time">Ускорение · {{recipes[s.job!.id].name}} на {{Math.ceil(info.time/1000)}} с</small>
     <small v-else-if="focus.path===3&&info.level">Начни варку до ловли, чтобы получить ускорение.</small>
     <small class="missing" v-if="!info.fits">Освободи место для улова или урожая.</small>
     <button class="primary wide" :disabled="!info.fits" aria-label="Поймать в ловушку" @click="catchNow">Поймать · {{focus.name}} ×{{info.wings}}{{info.materials?' · '+resources[info.item]+' +'+info.materials:''}}</button>
    </template>
    <button class="secondary wide" @click="emit('care',i,focus.path)">Живой полив · {{paths[focus.path]}}</button>
   </template>
   <button v-else class="primary wide" @click="emit('plant',first<0?4:first)">Вырастить стихийное растение</button>
  </template>
  <div class="forecast">
   <small v-for="k in [1,2,3]" :key="k"><span>{{skies[(event.turn+k)%3].title}}</span> через {{countdown(event.again+(k-1)*period-s.clock)}}</small>
  </div>
  <h3>Бабочки аномалий</h3>
  <div class="album"><button v-for="(v,k) in skies" :key="v.id" :aria-pressed="species===k" :aria-label="v.name" @click="species=k">
   <img :src="wingArt(v.id)" alt=""><small>{{v.name}}</small><b>{{s.wings[v.id]}} шт.</b>
  </button></div>
  <p class="hint">{{entry.title}} · {{paths[entry.path]}} · Поймано {{s.sky.haul[species]}}<br>Одна бабочка и ингредиенты на одну варку дают два флакона.</p>
  <div class="links"><button v-for="id in entry.recipes" :key="id" class="secondary" @click="emit('brew',id)">{{recipes[id].name}}</button></div>
  <small>Один улов на весь сад за 90 секунд аномалии. Отдельный отсек ловушки работает и при полной клетке. Бабочки сразу попадают в лабораторию. Пропущенные прилёты не копятся.</small>
 </section>
</template>
<style scoped>
.book-title span{width:34px}
.omen,.host{display:flex;gap:12px;align-items:center}
.omen{margin:9px 0;padding:7px 11px;background:radial-gradient(ellipse at 17% 55%,color-mix(in srgb,var(--tone) 34%,transparent),transparent 62%),#0f2825;border:1px solid color-mix(in srgb,var(--tone) 45%,transparent);border-radius:16px}
.omen img{width:34%;max-height:107px;object-fit:contain}
.omen b{color:var(--tone);font:clamp(17px,4vw,21px) Georgia,serif;margin-bottom:5px}
.omen strong{font-size:14px}
.host img{width:54px;height:54px;object-fit:contain}
.host div{flex:1;min-width:0}
select{width:100%;background:#122d26;border:1px solid #829d79;border-radius:9px;padding:8px 4px;font-size:13px;color:#ffe9b7}
.wide{margin-top:7px;white-space:normal}
.forecast{margin:12px 0;padding:6px 10px 9px;border-radius:10px;background:#112e27}
.forecast small{display:flex;justify-content:space-between;color:#e2d299}
.forecast span{color:#deead9}
.album{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.album button{padding:6px 2px;background:#102b25;border:1px solid transparent;border-radius:12px}
.album img{width:84%;height:54px;object-fit:contain}
.album button[aria-pressed=true]{border-color:#f9ce84;background:#3a573a}
.album b{margin-top:4px}
.links{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px}
.links button{font-size:12px;flex:auto}
</style>
