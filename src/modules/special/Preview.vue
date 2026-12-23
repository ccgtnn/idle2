<script setup lang="ts">
import {ref,computed} from 'vue'
import {initial,sample} from './lab'
import {day} from '../../core/time'
import {summary,stages,kinds} from './index'
import {poses} from './status'
import {active} from './training'
import * as art from './art'
const names={sleep:'Сон',training:'Тренировки',task:'Дела'}
const preview=ref(0)
const demo=computed(()=>summary(sample(preview.value),day(initial)))
const duration=(m:number)=>m? (m>=60?Math.floor(m/60)+' ч ':'')+(m%60?m%60+' мин':''):'—'
</script>
<template>
  <h2>Развитие</h2>
  <p>Пример дня. Ваши записи сохранятся при просмотре.</p>
  <nav><button v-for="(s,n) in stages" :key="s" :class="{on:preview===n}" @click="preview=n">{{n}} / 3</button></nav>
  <div class="poses">
   <div v-for="(label,key) in poses" :key="key"><img :src="art[key]" alt="">{{label}}</div>
  </div>
  <strong>{{stages[preview]}}</strong>
  <p v-for="k in kinds" :key="k" class="line">{{names[k]}}<b><output>{{k==='task'?demo.task:k==='training'?(active(demo.training)?'✓':'—'):duration(demo.sleep)}}</output></b></p>
</template>
<style scoped src="./terminal.css"></style>
<style scoped>
.poses{display:grid;grid-template-columns:repeat(4,1fr);margin-top:15px;text-align:center;font-size:12px;gap:4px}
.poses img{display:block;width:100%;height:clamp(70px,13dvh,122px);object-fit:contain;mix-blend-mode:screen;margin-bottom:6px}
</style>
