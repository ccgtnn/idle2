<script setup lang="ts">
import {computed} from 'vue'
import {heroPowers} from './hero'
import {heroToolArt,portrait} from './art'
import type {Fighter,Side} from './model'
const props=defineProps<{fighter:Fighter;side:Side;available:boolean;selected?:boolean;armed?:boolean}>()
const emit=defineEmits<{power:[];powerDown:[PointerEvent];weapon:[]}>()
const power=computed(()=>heroPowers[props.fighter.power])
</script>
<template>
 <button v-if="fighter.weapon" class="hero-tool weapon-tool" :class="{usable:armed}" :data-zone="'weapon-'+side" :aria-label="fighter.weapon.name+' · '+fighter.weapon.attack+' атака · '+fighter.weapon.durability+' прочность'" @click="emit('weapon')">
  <img :src="fighter.weapon.art?portrait(fighter.weapon.art):heroToolArt('weapon')" alt="" draggable="false">
  <b class="tool-stat weapon-attack">{{fighter.weapon.attack}}</b><b class="tool-stat weapon-durability">{{fighter.weapon.durability}}</b>
 </button>
 <span v-else class="hero-tool weapon-tool sealed" :data-zone="'weapon-'+side" role="img" :aria-label="(side===0?'Ваш':'Вражеский')+' слот оружия закрыт'"><img :src="heroToolArt('locked')" alt="" draggable="false"></span>
 <button class="hero-tool power-tool" :class="{usable:available,spent:fighter.powerUsed,inactive:!available&&!fighter.powerUsed,selected}" :data-zone="'power-'+side" :aria-label="power.name+' · '+power.cost+' маны'" :aria-pressed="!!selected" @pointerdown="emit('powerDown',$event)" @click="emit('power')">
  <img :src="heroToolArt(power.art)" alt="" draggable="false">
  <b class="tool-stat power-cost">{{power.cost}}</b>
  <span v-if="fighter.powerUsed" class="power-used" aria-label="Уже использовано">✓</span>
 </button>
</template>
