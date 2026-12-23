<script setup lang="ts">
import {ref} from 'vue'
import {harvest,stages} from './index'
import {minute} from '../../core/time'
const level=ref(1), work=ref(0)
</script>
<template>
<main><a href="./index.html">← Лаборатория</a>
<h1>Роща</h1><article>
<svg viewBox="0 0 320 125" aria-hidden="true"><circle cx="160" cy="58" r="54" fill="#205952"/><path d="M160 9 Q89 103 160 109 Q231 103 160 9Z" fill="#68dcc0"/><path d="M136 73Q135 90 154 95" fill="none" stroke="#edffea" stroke-width="5" stroke-linecap="round"/></svg>
<small>СОБРАНО РОСЫ</small><h2>{{Math.floor(work/minute)}} кап.</h2>
<p>Ступень {{level}} · {{stages[level-1].rate}} кап./ч</p>
<div class="line"><button v-for="s in stages" :key="s.level" :class="{on:level===s.level}" @click="level=s.level">{{s.level}}</button></div>
<button class="accent" @click="work+=harvest(minute,level)">Собрать за минуту</button>
<button class="restore" @click="work=0;level=1">↶ Сбросить</button></article></main>
</template>
