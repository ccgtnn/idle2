<script setup lang="ts">
import {computed,ref} from 'vue'
import {forecast,stages,periods,weights} from './index'
import Rewards from './Rewards.vue'
import {payout} from './rewards'
import Mill from './Mill.vue'
const level=ref(1),days=ref(1),weight=ref(2),tab=ref('Награды'),chapter=ref(1)
const result=computed(()=>forecast(level.value,days.value,weight.value,chapter.value))
const upgrade=computed(()=>result.value.upgrade)
const fmt=(n:number)=>n.toLocaleString('ru-RU')
function setChapter(input:HTMLInputElement){
 const n=input.valueAsNumber
 if(Number.isInteger(n)&&n>=1&&n<=100)chapter.value=n
 input.value=String(chapter.value)
}
function reset(){ level.value=1;days.value=1;weight.value=2;tab.value='Прогноз';chapter.value=1 }
</script>
<template>
<main>
 <header><strong>09 · ЭКОНОМИКА</strong><button @click="reset">Сбросить прогноз ↺</button></header>
 <nav><button v-for="t in ['Награды','Прогноз','Развитие']" :key="t" :aria-pressed="tab===t" @click="tab=t">{{t}}</button></nav>
 <div class="chapter"><label for="chapter">Макс. глава приключения</label>
  <button aria-label="Предыдущая глава" :disabled="chapter===1" @click="chapter--">−</button>
  <input id="chapter" type="number" min="1" max="100" :value="chapter" @change="setChapter($event.target as HTMLInputElement)">
  <button aria-label="Следующая глава" :disabled="chapter===100" @click="chapter++">+</button>
 </div>
 <Rewards v-show="tab==='Награды'" :chapter="chapter"/>
 <template v-if="tab!=='Награды'">
 <section class="scene">
  <Mill :level="level"/>
  <div><small>УРОВЕНЬ {{level}}</small><h1>Лесопилка</h1><b>{{result.rate}} ед. дерева / ч</b></div>
 </section>
 <template v-if="tab==='Прогноз'">
  <nav aria-label="Период"><button v-for="n in periods" :key="n" :aria-pressed="days===n" @click="days=n">{{n===1?'Сутки':n+' дней'}}</button></nav>
  <p>Одно дело в день · важность</p>
  <nav aria-label="Важность дела"><button v-for="w in weights" :key="w" :aria-pressed="weight===w" @click="weight=w">{{w||'Нет'}}</button></nav>
  <article aria-live="polite">
   <div class="line">Без дел <b>{{fmt(result.base)}}</b></div>
   <div class="bar"><i :style="{width:result.base/result.total*100+'%'}"></i></div>
   <div class="line">Всего древесины <strong data-total>{{fmt(result.total)}}</strong></div>
   <div class="bar total"><i :style="{width:result.base/result.total*100+'%'}"></i></div>
   <div class="line bonus">Награда за дела <strong>+{{fmt(result.reward)}}</strong></div>
  </article>
 </template>
 <template v-else>
  <p>Выберите уровень для расчёта без затрат.</p>
  <nav aria-label="Уровень"><button v-for="s in stages" :key="s.level" :aria-pressed="level===s.level" @click="level=s.level">{{s.level}}</button></nav>
  <article>
   <small>ЗА ПЕРИОД · {{days}} СУТ.</small>
   <div class="line">Производство <b>{{result.rate}} × 24 × {{days}} = {{fmt(result.base)}}</b></div>
   <div class="line">Награда <b>{{payout('task',weight,chapter)}} × {{days}} = {{fmt(result.reward)}}</b></div>
   <div class="line">Всего <strong>{{fmt(result.total)}}</strong></div>
   <p>Дело сразу даёт древесину по главе и важности. Выработка лесопилки остаётся прежней.</p>
  </article>
 </template>
 <section class="price">
  <template v-if="upgrade">
   <div class="line"><b>Улучшение до ур. {{level+1}}</b><strong>{{fmt(upgrade.price)}} ед.</strong></div>
   <div class="line"><span>Доход {{result.rate}} → {{upgrade.nextRate}} ед./ч</span>
    <b>{{upgrade.after<0?'Не хватает':'Останется'}} {{fmt(Math.abs(upgrade.after))}}</b>
   </div>
  </template>
  <b v-else>Достигнут максимальный уровень</b>
 </section>
 <p class="note">Пробный расчёт с нуля на одном уровне. Улучшение в конце периода. Запасы не меняются.</p>
 </template>
</main>
</template>
<style scoped>
main{padding:0 4.5vw 12px;font-variant-numeric:tabular-nums}
@media(min-width:490px){main{padding-inline:20px}}
.scene{position:relative;border-radius:14px;overflow:hidden;border:1px solid #54827a;margin-bottom:12px}
.scene div{position:absolute;inset:0 auto 0 5%;display:flex;flex-direction:column;justify-content:center;text-shadow:0 1px 5px #041920}
h1{font-size:clamp(24px,7.6vw,36px);margin:4px 0;color:#fff3ce}
.scene b{font-size:13px;color:#ade7d5}
nav button[aria-pressed=true]{background:#21564f;color:#fff0cb;border-color:#ecc88c}
p{margin:9px 0}
article{padding:14px}
.line:first-child{margin-top:0}
.line b,.line strong{text-align:right}
.line strong{font-size:17px}
.bar{height:8px;margin-top:6px;border-radius:6px;overflow:hidden;background:#214650}
.bar i{display:block;height:100%;background:#62ceba}
.total{background:#f5cb80}
.bonus{color:#f5cb80}
.price{margin:12px 0 0;padding:12px;background:#13373b;border-radius:12px}
.price .line:last-child{font-size:13px;color:#b5ded4}
.note{font-size:12px;line-height:1.4}
@media(max-height:650px){.scene{margin-bottom:7px}nav{margin-bottom:6px}article,.price{padding:10px 12px}.line,.price{margin-top:7px}p{margin:6px 0}.note{margin-bottom:0}main{padding-bottom:5px}}
.chapter{display:flex;align-items:center;gap:4px;font-size:13px;margin-bottom:9px}
.chapter label{flex:1}
.chapter input,.chapter button{width:44px;padding:2px;text-align:center;font-size:16px}
.chapter input{width:55px;appearance:textfield}
.chapter button:disabled{opacity:.4}
</style>
