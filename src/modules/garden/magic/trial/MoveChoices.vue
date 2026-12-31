<script setup lang="ts">
import PlantPortrait from '../PlantPortrait.vue'
import {artFor} from '../wings/catalog'
import {wingArt} from '../assets'
import {computed} from 'vue'
import type {Plant} from '../state'
import {sail} from '../secrets'
import {incoming,thorn,moves,turnLimit,advance,type Battle,type stats} from './battle'
const p=defineProps<{plants:Plant[]|null,b:Battle,stats:ReturnType<typeof stats>,foe:number}>()
const emit=defineEmits<{play:[i:number]}>()
const enemy=computed(()=>incoming(p.foe,p.b.turn,p.b.rage))
const intent=computed(()=>{
 const a=enemy.value,s=p.stats
 const loss=Math.max(0,Math.round(a.power*(1-s.dodge)-s.defense))
 return [a.name+' · урон '+loss,p.stats.team?.some(t=>t.mutation===sail)?'сила '+a.power:'',a.armor?'броня '+a.armor:'',a.drain?'крадёт до '+a.drain+' энергии при уроне':'',a.regen?'лечение врага +'+a.regen:''].filter(Boolean).join(' · ')
})
const specials=computed(()=>p.b.used?[]:moves.flatMap((m,i)=>{
 const skill=artFor(p.stats.team?.[i]?.skill)
 const action=i+moves.length
 const row=skill&&advance(p.foe,p.stats,p.b,action)
 return row&&skill?[{skill,action,row,role:m.name}]:[]
}))
const preview=computed(()=>moves.map((_,i)=>advance(p.foe,p.stats,p.b,i)))
</script>
<template>
 <div class="trial">
   <div class="intent" aria-live="polite"><strong v-if="foe===thorn">{{b.rage!==undefined?'Ярость':'Фаза I'}} · </strong>{{intent}}</div>
   <div class="choices">
    <button v-for="(m,i) in moves" :key="i" :aria-label="m.name" @click="emit('play',i)">
     <b><PlantPortrait v-if="plants" :plant="plants[i]"/>{{m.name}}</b><small>Урон {{preview[i]?.hit}}{{preview[i]?.storm?' ✦':''}}</small>
     <small :class="preview[i]!.next.hp>=b.hp?'green':'red'">ОЗ {{preview[i]!.next.hp}} · ✦ {{preview[i]!.next.energy}}</small>
    </button>
   </div>
   <section v-if="specials.length" class="empower">
    <details>
     <summary>Крылья · Одно усиление на весь бой</summary>
     <small v-for="x in specials" :key="x.action">{{x.role}} · {{x.skill.name}}. {{x.skill.description}}</small>
    </details>
    <div class="powers">
     <button v-for="x in specials" :key="x.action" :aria-label="x.skill.name+' · '+x.role" :title="x.skill.description" @click="emit('play',x.action)">
      <img :src="wingArt(x.skill.wing)" alt=""><div><b>{{x.skill.name}}</b><small>{{x.role}}</small><small>Урон {{x.row.hit}}{{x.row.storm?' ✦':''}}</small>
      <small>ОЗ {{x.row.next.hp}} · ✦ {{x.row.next.energy}}</small></div>
     </button>
    </div>
   </section>
   <small v-if="b.used" class="spent">Крылья использованы · {{artFor(b.used)?.name}}</small>
   <small v-if="foe===thorn" class="phase">{{b.rage!==undefined?'Терновник в ярости. Следи за кражей энергии.':'При половине здоровья Терновник сменит облик. Затем ударит Шипами ярости.'}}</small>
   <small>На кнопках — урон врагу, здоровье и энергия отряда после хода. {{turnLimit}} ходов на победу.</small>
 </div>
</template>
<style scoped src="./trial.css"></style>

<style scoped>
.empower{padding:5px 0 8px;text-align:center}
.empower summary{font-size:13px;cursor:pointer}
.empower details small{text-align:left;margin:6px}
.empower summary,.spent{color:#ffdf9b;text-align:center}
.powers{display:flex;gap:5px;margin-top:6px}
.powers button{flex:1;min-width:0;padding:5px 0;border-radius:12px;border:1px solid #dbbd76;background:radial-gradient(ellipse at top,#596647,#233831)}
.powers img{width:40px;height:33px;object-fit:contain}
.powers button:only-child{display:flex;align-items:center;justify-content:center;gap:12px}
.powers button:only-child img{height:44px;width:51px}
.powers button small{font-size:clamp(10px,2.9vw,12px)}
.powers b{font-size:clamp(12px,3.3vw,14px)}
</style>
