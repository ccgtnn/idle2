<script setup lang="ts">
import {maxHp, experience} from './tree'
import {secured} from './progress'
import {companions} from './companions'
import {biomes} from './floors'
import {foes, alive, type Battle} from "./battle"
import {computed} from 'vue'
import type {Profile} from './profile'
import HealthBar from './HealthBar.vue'
const props=defineProps<{fight:Battle,journey:boolean,projected:number,profile:Profile,earnedXP:number,motion:boolean}>()
defineEmits<{next:[],restart:[],pick:[]}>()
const hero=computed(()=>companions[props.fight.hero])
const safeLoot=computed(()=>secured(props.fight))

</script>
<template>
 <aside><div class="result">
 <small>ЭТАЖ {{fight.round+1}} / {{foes.length}}</small>
 <h2>{{!fight.remaining?'Время вышло':!fight.hp?'Спуск окончен':fight.round===foes.length-1?'Все 100 этажей пройдены!':'Победа!'}}</h2>
 <HealthBar :max="maxHp(fight.build)" :hp="fight.hp" :motion="motion"/>
 <p v-if="journey&&fight.depths&&profile.run">Кристаллы за спуск · {{projected}} ♦</p>
 <p v-if="journey&&fight.depths&&!profile.run">Зачислено за спуск · {{projected}} ♦ · В кошельке {{profile.crystals}} ♦</p>
 <p v-if="journey&&fight.build&&fight.depths">Опыт за спуск · +{{profile.run?experience(profile,fight.depths.from,fight.round-Number(!fight.hp||alive(fight))).xp-(profile.xp??0):earnedXP}}</p>
 <p v-if="journey">Сохранено · {{safeLoot.gold}} золота · {{safeLoot.ore}} руды</p>
 <p v-else>Тренировка без выплат · {{projected}} ♦ · {{fight.gold}} золота · {{fight.ore}} руды</p>
 <p v-if="journey&&!fight.hp">Потеряно на этаже · {{fight.gold-safeLoot.gold}} золота · {{fight.ore-safeLoot.ore}} руды</p>
 <template v-if="fight.hp&&fight.round<foes.length-1">
 <p v-if="fight.round%10===9">Новая зона · {{biomes[Math.floor(fight.round/10)+1]}}</p>
 <p>Дальше — {{foes[fight.round+1].name}}. {{fight.hero==='solo'&&fight.round===5?hero.detail:foes[fight.round+1].tip}}</p>
 <button @click="$emit('next')">Следующий бой</button></template>
 <button v-else-if="!journey" @click="$emit('restart')">Новый спуск</button>
 <button v-if="!fight.hp||fight.round===foes.length-1" @click="$emit('pick')" >{{journey?'К карте глубин':'Выбор героини'}}</button>
 </div></aside>
</template>
