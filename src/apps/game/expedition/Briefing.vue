<script setup lang="ts">
import { computed } from 'vue'
import { portrait } from '../../../core/gallery'
import { type Gear, roster, starColor, starLabel } from '../../../modules/heroes'
import { catalog, example } from '../../../modules/battle'
import Loot from '../../progress/Loot.vue'
import { strength, teamOf, encounters, type Book, type Formation } from './formation'
import { chapterSize, firstActEnd } from '../../progress/campaign'
import type { point } from './river'

const props=defineProps<{items?:Gear[],slots:Formation,book:Book,mission?:ReturnType<typeof point>,cleared:number}>()
defineEmits<{edit:[slot?:number]}>()
const encounter=defineModel<number>('encounter',{required:true})
const ally=computed(()=>strength(teamOf(props.book,props.slots,props.items)))
const enemy=computed(()=>{
  const foe=encounters[encounter.value]
  return strength(props.mission?.enemies ?? example(foe.ids,foe.level))
})
const name=(i:number)=>props.slots[i] ? roster[props.slots[i]!].name : 'Свободно'
</script>
<template>
  <section class="brief">
    <div class="land" :class="{sea:mission && mission.n>firstActEnd}">
      <template v-if="mission">
        <div class="act" v-if="mission.n>firstActEnd">Акт II · Море над облаками</div>
        <div class="caption">
          <span>Глава {{mission.chapter}} · {{mission.chapterName}}</span>
          <span>{{mission.kind}} {{mission.chapter}}–{{mission.local}}</span>
        </div>
        <h2>{{mission.title}}</h2>
        <div class="trail" aria-hidden="true">
          <i v-for="i in chapterSize" :key="i" :class="{past:mission.n-mission.local+i<=cleared,here:i===mission.local}"/>
        </div>
        <div class="enemies">Ур. {{mission.level}} · {{mission.names.join(' · ')}}</div>
        <div class="enemies" v-if="mission.bonus">Здоровье первого врага +{{mission.bonus}}%</div>
      </template>
      <template v-else>
        <label>Противник
          <select v-model="encounter" aria-label="Противник">
            <option v-for="(e,i) in encounters" :key="i" :value="i">{{e.name}} · ур. {{e.level}}</option>
          </select>
        </label>
        <div class="enemies">{{encounters[encounter].ids.map(i=>catalog[i][0]).join(' · ')}}</div>
      </template>
    </div>
    <details class="strength">
      <summary>
        <span>Отряд <b>{{ally.toLocaleString('ru')}}</b></span>
        <span>Сила ⓘ</span>
        <span>Враги <b>{{enemy.toLocaleString('ru')}}</b></span>
        <i aria-hidden="true"><i :style="{width:(100*ally/(ally+enemy))+'%'}"/></i>
      </summary>
      Оценка по здоровью, защите, атаке и скорости. Навыки, расстановка и выбор целей могут изменить исход боя.
    </details>
    <section class="squad">
      <div class="caption">
        <h3>Отряд <small>{{slots.filter(Boolean).length}}/5</small></h3>
        <button class="edit" @click="$emit('edit')">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m4 16 12-12 4 4-12 12H4zM14 6l4 4"/></svg>
          Изменить отряд
        </button>
      </div>
      <div class="ranks"><span>Фронт</span><span>Тыл</span></div>
      <div class="units">
        <button v-for="(id,i) in slots" :key="i" class="unit" @click="$emit('edit',i)"
          :aria-label="(i<2?'Фронт':'Тыл')+' '+(i+1)+' · '+name(i)">
          <template v-if="id && book[id]">
            <img :src="portrait(id)" alt="">
            <b>{{name(i)}}</b>
            <span>Ур. {{book[id]!.level}}</span>
            <small :style="{color:starColor(book[id]!.stars)}">{{starLabel(book[id]!.stars)}}</small>
          </template>
          <template v-else>
            <span class="vacancy">＋</span>
            <span>Место {{i+1}}</span>
          </template>
        </button>
      </div>
    </section>
    <section class="prizes">
      <h3>Награды</h3>
      <template v-if="mission && mission.n>cleared">
        <small>За первую победу</small>
        <Loot :items="mission.amounts"/>
      </template>
      <span v-else>{{mission?'Уже получены · повтор без награды':'Тренировка без наград и затрат'}}</span>
    </section>
  </section>
</template>
<style scoped>
.brief{--gap:clamp(10px,3.6cqw,18px);color:#fff0cc}
.act{color:#a8efed;letter-spacing:.08em;font-size:11px;font-weight:700;text-transform:uppercase;margin-bottom:6px}
.land.sea{background:radial-gradient(ellipse at 95% 30%,#a7664938,transparent 55%),linear-gradient(#0b2739,#124a60 48%,#091e2b)}
.land{padding:16px var(--gap) 10px;background:linear-gradient(#061b2bbf,#08273790 32%,#091e2be8 80%,#091e2b),var(--field) center 43%/cover;text-shadow:0 1px 4px #001421}
.caption,label{display:flex;align-items:center;justify-content:space-between;gap:6px;color:#ffdd9f;font-size:13px}
select{background:#0c2737dd;color:#fff0cc;border:1px solid #b69a63;border-radius:12px;min-height:44px;padding:5px 9px;min-width:0}
h2,h3{margin:0;font:26px/1.15 Georgia;color:#fff0cc}
h2{margin:7px 0}
h3{font-size:19px}
.trail{display:flex;gap:3px;padding:5px 0}
.trail i{flex:1;height:4px;border-radius:3px;background:#aec5c452}
.trail .past{background:#81ceac}
.trail .here{background:#ffdd88;box-shadow:0 0 6px #ffca68}
p{color:#fff4dd;font:16px/1.35 Georgia;margin:9px 0 12px}
.enemies{font-size:13px;color:#c4e1dc;margin-top:6px}
button{cursor:pointer;touch-action:manipulation;color:#ffe6b3;background:none;border:0;padding:0}
.strength{margin:0 var(--gap);font-size:12px;line-height:1.4;color:#bdd2d5}
summary{display:grid;grid-template-columns:1fr auto 1fr;align-content:center;row-gap:5px;min-height:44px;list-style:none;cursor:pointer}
summary::-webkit-details-marker{display:none}
summary span:first-child{color:#a3e4cd}
summary span:last-of-type{text-align:right;color:#ffba9e}
summary b{font-size:14px;font-variant-numeric:tabular-nums}
summary>i{grid-column:1/-1;height:5px;border-radius:5px;overflow:hidden;background:#d88369}
summary i i{height:100%;display:block;background:#65c6a8;border-right:2px solid #112735}
.squad{margin:0 var(--gap);padding:0 0 11px}
.edit svg{width:16px}
.edit{white-space:nowrap;display:flex;align-items:center;gap:5px;min-height:44px;font-size:13px}
small{letter-spacing:normal;font:12px system-ui;color:#bad7d5}
.ranks,.units{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.ranks{font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#d1b67e}
.ranks span{display:flex;align-items:center;gap:4px;grid-column:span 2}
.ranks span+span{grid-column:span 3;color:#9bd0bd}
.ranks span:before,.ranks span:after{content:'';height:1px;flex:1;background:currentColor;opacity:.5}
.units{margin-top:9px}
.unit{display:flex;align-items:center;flex-direction:column;gap:2px;font-size:11px;color:#c5dcd9;min-width:0;--rim:#edc07d}
.unit:nth-child(n+3){--rim:#84cbb2}
.unit img,.vacancy{width:min(15cqw,68px);aspect-ratio:1;object-fit:cover;object-position:center 4%;border-radius:50%;box-shadow:0 0 0 2px var(--rim),0 3px 7px #0009;margin-bottom:5px}
.vacancy{display:grid;place-items:center;background:#0a2736;color:var(--rim);font:23px Georgia;box-shadow:none;border:1px dashed var(--rim);opacity:.8}
.unit b{color:#fff0ce;font:clamp(11px,3.3cqw,14px) Georgia;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.unit small{font-size:10px}
.prizes{margin:4px var(--gap) 10px;padding:11px 13px;border-radius:14px;border:1px solid #8d784e;background:linear-gradient(105deg,#203b40,#112d3c);display:grid;align-items:center;grid-template-columns:1fr auto;gap:8px}
.prizes :deep(.loot),.prizes span{grid-column:1/-1}
.prizes :deep(.loot){justify-content:space-evenly}
.prizes span{font-size:13px;color:#c5dcd9}
@media(max-height:650px){
 .land{padding:7px var(--gap) 0}
 h2{font-size:22px;margin:3px 0}
 p{font-size:14px;margin:4px 0 6px}
 .unit img,.vacancy{width:42px}
 .squad{padding:0 0 3px}
 .prizes{margin-bottom:5px;padding:8px;grid-template-columns:auto 1fr}
 .prizes:has(.loot) h3{font-size:16px}
 .prizes small{display:none}
 .prizes :deep(.loot){grid-column:2;gap:4px}
 .prizes :deep(.loot i){width:21px;height:21px}
 .prizes :deep(.loot div){font-size:12px;gap:2px}
}
@media(min-height:760px){
 .land{padding-top:30px;padding-bottom:20px}
 h2{margin:14px 0;font-size:29px}
 p{font-size:18px;margin:16px 0 22px}
 .unit img,.vacancy{width:min(16cqw,72px);margin-bottom:9px}
 .squad{padding:5px 0 16px}
 .prizes{padding:16px;gap:14px}
 .prizes :deep(.loot i){width:33px;height:33px}
 .units{margin-top:14px}
 .unit small{font-size:12px}
}
</style>
