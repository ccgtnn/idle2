<script setup lang="ts">
import {computed} from 'vue'
import {foes,helper,rules} from './floors'
import {damage,type Battle} from './battle'
import HealthBar from './HealthBar.vue'
const props=defineProps<{fight:Battle,training:boolean,motion:boolean,faces:string[],impact:string,eventId:number,score:number,combo:number,moves:number}>()
const floor=computed(()=>foes[props.fight.round])
const foe=computed(()=>props.fight.targetAdd?helper:floor.value)
const targetHp=computed(()=>props.fight.targetAdd?props.fight.add:props.fight.enemy)
const elapsed=computed(()=>props.fight.targetAdd?props.fight.addTime:props.fight.elapsed)
const seconds=computed(()=>Math.ceil((foe.value.period-elapsed.value)/100)/10)
</script>
<template>
 <div class="vista"><i v-for="k in 23" :key="k" :style="{'--k':k}"></i>
 <div v-if="fight.rule" class="rule">{{rules[fight.rule!].name}}<span v-if="floor.guard||fight.rule==='shell'"> · Щит {{fight.ward}}</span></div>
 <div v-if="!training" class="arena"  :class="{danger:seconds<=1.5,boss:floor.guard||floor.king}">
  <div class="crest" :key="fight.round+'-'+fight.strikes" :class="{lunge:motion&&fight.strikes}"><img v-if="faces.length" class="portrait" :src="faces[foe.face]" :alt="foe.name"></div>
  <div class="enemy">
   <strong>{{foe.name}}</strong>
   <div class="meter"><em :style="{width:targetHp/foe.hp*100+'%'}"></em><span>{{targetHp}} / {{foe.hp}}</span></div>
   <div v-if="fight.freeze" class="intent"><span>Стазис</span><strong>{{(fight.freeze/1000).toFixed(1)}} с</strong></div>
   <div v-else class="intent"><span>Удар · {{fight.targetAdd?helper.hits[0]:damage(fight)}} урона</span><strong>{{seconds.toFixed(1)}} с</strong></div>
   <div class="timer"><em :style="{width:(1-elapsed/foe.period)*100+'%'}"></em></div>
  </div>
  <output v-if="impact&&motion" :key="eventId">{{impact}}</output>
 </div></div>
 <section v-if="training"><div>Очки<b>{{score}}</b></div><div>Комбо<b>×{{combo}}</b></div><div>Ходы<b>{{moves}}</b></div></section>
 <section v-else class="player">
 <HealthBar :hp="fight.hp" :motion="motion"/>
 <div class="resources" :key="fight.round+':'+fight.strikes+':'+fight.addStrikes" :class="{hit:motion&&(fight.strikes||fight.addStrikes)}">
 <div data-stat="armor">Щит<b>{{fight.armor}}</b></div>
 <div data-stat="gold">Золото<b>{{fight.gold}}</b></div><div data-stat="ore">Руда<b>{{fight.ore}}</b></div></div>
 </section>
</template>
