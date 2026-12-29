<script setup lang="ts">
import type {Card} from './model'
import {portrait} from './art'
defineProps<{card:Card;locked?:boolean;stars?:number;compact?:boolean;copied?:boolean}>()
</script>
<template>
 <article class="cc-card" :class="[card.rarity,{locked,compact}]">
  <img :src="portrait(card.art)" :alt="card.name" draggable="false">
  <div class="card-glow"></div>
  <span class="stat mana">{{card.mana}}</span>
  <span v-if="copied" class="card-copy" title="Скопированная карта">Копия</span>
  <span v-if="stars!==undefined" class="card-stars">★ {{stars}}</span>
  <span v-if="locked" class="card-lock">🔒 {{card.unlockAt}}★</span>
  <div class="card-writing">
   <div class="card-name">{{card.name}}</div>
   <div class="card-rule">{{card.text}}</div>
  </div>
  <span v-if="card.type!=='spell'" class="stat attack">{{card.attack}}</span>
  <span v-if="card.type!=='spell'" class="stat health">{{card.type==='unit'?card.health:card.durability}}</span>
  <span v-if="card.type==='spell'" class="spell-school">{{({ice:'Лёд',fire:'Огонь',nature:'Природа',water:'Вода',arcane:'Магия',shadow:'Тьма',steel:'Сталь'})[card.school??'arcane']}}</span>
 </article>
</template>
