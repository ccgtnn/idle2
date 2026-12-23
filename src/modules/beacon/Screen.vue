<script setup lang="ts">
import {ref,computed} from 'vue'
import {light,stages} from './index'
const level=ref(1), water=ref(150), flashes=ref(0)
const info=computed(()=>light(level.value))
function fire(){
 if(water.value<info.value.cost)return
 water.value-=info.value.cost
 flashes.value++
}
</script>
<template>
<main><a href="./index.html">← Лаборатория</a>
<h1>Маяк</h1><article>
<svg viewBox="0 0 320 125" aria-hidden="true"><circle cx="160" cy="60" :r="25+level*7" fill="#27645e"/><path d="M160 12L187 61L160 109L133 61Z" fill="#fbcb7b"/><path d="M160 12V109L133 61Z" fill="#fff0c5"/></svg>
<small>ВСПЫШКИ</small><h2>{{flashes}}</h2>
<p>Запас росы · {{water}} кап.</p>
<p>Радиус {{info.radius}} м · расход {{info.cost}} кап.</p>
<div class="line"><button v-for="s in stages" :key="s.level" :class="{on:level===s.level}" @click="level=s.level">{{s.level}}</button></div>
<button class="accent" :disabled="water<info.cost" @click="fire">Зажечь маяк</button>
<button class="restore" @click="water=150;flashes=0;level=1">↶ Сбросить</button></article></main>
</template>
