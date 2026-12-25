<script setup lang="ts">
import {computed} from 'vue'
import {tradeAt} from './perks'
import {chambers} from './floors'
import {cost,type Battle} from './battle'
import {maxHp} from './tree'
import HealthBar from './HealthBar.vue'
const props=defineProps<{fight:Battle,encounter:number,motion:boolean,stock:number,limit:number,full:boolean,progress:number}>()
const emit=defineEmits<{collect:[option:0|1]}>()
const trade=computed(()=>tradeAt(props.encounter,props.fight.hero==='solo'))
const tradeRank=computed(()=>trade.value?props.fight.perks[trade.value.id]??0:0)
</script>
<template>
 <aside class="chamber"><div>
 <template v-if="trade">
 <small>ВСТРЕЧА · ЭТАЖ {{fight.round+1}}</small>
 <h2>{{trade.name}}</h2>
 <p>В обмен на добычу предлагает усиление до конца спуска.</p>
 <div class="deal"><small>{{trade.perk.rarity?'РЕДКОЕ':'УСИЛЕНИЕ'}} · {{['I','II','III','МАКС'][tradeRank]}}</small>
 <h2>{{trade.perk.title}}</h2>{{trade.perk.condition}}<br>
 <strong>+{{trade.perk.values[Math.min(2,tradeRank)]}} {{trade.perk.unit}}</strong></div>
 <HealthBar :max="maxHp(fight.build)" :hp="fight.hp" :motion="motion"/>
 <p>В сумке · {{fight.gold}} золота · {{fight.ore}} руды</p>
 <button :disabled="tradeRank>=3||fight[trade.currency]<trade.price" @click="emit('collect',0)">{{tradeRank>=3?'Высший ранг':fight[trade.currency]<trade.price?'Не хватает добычи':tradeRank?'Улучшить':'Взять'}} · {{trade.price}} {{trade.currency==='gold'?'золота':'руды'}}</button>
 <button @click="emit('collect',1)">Отдохнуть · +12 HP бесплатно</button>
 </template>
 <template v-else>
 <small>ТАЙНАЯ КОМНАТА · ЭТАЖ {{fight.round+1}}</small>
 <h2>{{chambers[encounter].name}}</h2>
 <p>{{chambers[encounter].text}}</p>
 <HealthBar :max="maxHp(fight.build)" :hp="fight.hp" :motion="motion"/>
 <strong v-if="fight.hero!=='solo'">Ульта ×{{stock}}/{{limit}} · {{full?'МАКС':progress+' / '+cost}}</strong>
 <button :disabled="encounter===2&&fight.hp<=10" @click="emit('collect',0)">{{chambers[encounter].a}}</button>
 <button v-if="encounter!==0||fight.hero!=='solo'" :disabled="encounter===0&&full" @click="emit('collect',1)">{{encounter===0&&full?'Запас ульт полон':chambers[encounter].b}}</button>
 </template>
 </div></aside>
</template>
