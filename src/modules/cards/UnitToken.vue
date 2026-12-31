<script setup lang="ts">
import {computed} from 'vue'
import {catalog} from './catalog'
import {portrait} from './art'
import type {Unit} from './model'
const props=defineProps<{unit:Unit}>()
const card=computed(()=>catalog[props.unit.card])
</script>
<template>
 <div class="unit-token" :class="[card.rarity,{frozen:unit.frozenUntil,poisoned:unit.poison,taunt:card.type==='unit'&&card.taunt}]">
  <img :src="portrait(card.art)" :alt="card.name" draggable="false">
  <span v-if="unit.ward" class="ward-aura" role="img" aria-label="Оберег" title="Оберег: поглощает следующий урон"></span>
  <span class="token-stat attack">{{unit.attack+unit.tempAttack}}</span>
  <span class="token-stat health" :class="{wounded:unit.health<unit.maxHealth}">{{unit.health}}</span>
  <span v-if="unit.armor" class="token-armor">{{unit.armor}}</span>
  <span v-if="unit.poison" class="poison-mark" :title="'Яд '+unit.poison" :aria-label="'Яд '+unit.poison">{{unit.poison}}</span>
  <span v-if="unit.frozenUntil" class="frozen-mark">❄</span>
  <span v-if="card.type==='unit'&&card.taunt" class="guard-mark">⛨</span>
 </div>
</template>
