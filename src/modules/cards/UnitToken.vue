<script setup lang="ts">
import {computed} from 'vue'
import {catalog} from './catalog'
import {portrait} from './art'
import type {Unit} from './model'
const props=defineProps<{unit:Unit}>()
const card=computed(()=>catalog[props.unit.card])
</script>
<template>
 <div class="unit-token" :class="[card.rarity,{frozen:unit.frozenUntil,taunt:card.type==='unit'&&card.taunt}]">
  <img :src="portrait(card.art)" :alt="card.name" draggable="false">
  <span class="token-stat attack">{{unit.attack+unit.tempAttack}}</span>
  <span class="token-stat health" :class="{wounded:unit.health<unit.maxHealth}">{{unit.health}}</span>
  <span v-if="unit.armor" class="token-armor">{{unit.armor}}</span>
  <span v-if="unit.frozenUntil" class="frozen-mark">❄</span>
  <span v-if="card.type==='unit'&&card.taunt" class="guard-mark">⛨</span>
 </div>
</template>
