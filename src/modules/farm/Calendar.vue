<script setup lang="ts">
import {computed} from 'vue'
import {seasonGoals,seasonRemaining,seasons,seasonCollection} from './calendar'
import type {Farm} from './index'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm}>()
const progress=computed(()=>seasonGoals(p.s))
const collection=computed(()=>seasonCollection(p.s))
const clock=computed(()=>{const n=Math.ceil(seasonRemaining(p.s)/10);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')})
</script>
<template>
<div class="season-page" :class="'season-'+progress.def.key">
 <section class="season-hero">
  <Icon :n="progress.def.icon"/>
  <div><span>Год {{progress.year}} · {{progress.def.name}}</span><h3>{{progress.def.title}}</h3><p>{{progress.def.description}}</p></div>
  <b>{{clock}}</b>
 </section>
 <div class="season-strip">
  <div v-for="(season,i) in seasons" :key="season.key" :class="['season-'+season.key,{current:i===progress.index%4}]" :aria-current="i===progress.index%4">
   <Icon :n="season.icon"/><b>{{season.name}}</b><span>Печатей {{collection.counts[i]}}</span>
  </div>
 </div>
 <section class="season-task">
  <div class="season-task-head"><h3>{{progress.receipt?'Праздник завершён':'Задание сезона'}}</h3><b><Icon :n="69"/> +{{progress.prize}}</b></div>
  <p class="season-desc">Сложность {{['Начальная','Развитая','Мастерская'][progress.tier]}} · до конца сезона {{clock}}</p>
  <div v-for="(r,i) in progress.rows" :key="i" class="season-row" :class="{achieved:r.done}">
   <div v-for="(a,j) in r.alternatives" :key="a.key">
    <span v-if="j" class="season-or">или</span><div class="season-caption"><span>{{a.label}}</span><b>{{a.current}}/{{a.target}} {{a.current===a.target?'✓':''}}</b></div>
    <progress :max="a.target" :value="a.current" :aria-label="a.label"/>
   </div>
  </div>
  <p class="season-desc">{{progress.receipt?'✓ Премия и сезонная печать получены. Следующее испытание откроется в новом сезоне.':'Премия и печать начислятся автоматически. Необязательное задание: за пропуск нет штрафа.'}}</p>
 </section>
 <section class="season-album">
  <h3>Круг года</h3>
  <div class="season-seals">
   <div v-for="(season,i) in seasons" :key="season.key" :class="['season-'+season.key,{earned:collection.counts[i]>0}]"><Icon :n="season.icon"/><b>{{collection.counts[i]?'×'+collection.counts[i]:'—'}}</b></div>
  </div>
  <p>Полных наборов из четырёх печатей: <b>{{collection.sets}}</b>. Новые печати можно зарабатывать каждый год.</p>
  <p>Сезон длится 3 минуты игрового времени. Погода и гости продолжают действовать отдельно.</p>
 </section>
</div>
</template>
<style>
article.calendar>header{position:sticky;top:-3.6cqw;background:#0d504f;padding-bottom:4px;z-index:2}
.season-page{display:grid;width:100%;min-width:0;gap:8px;--season-color:#abdc8c;--season-bg:#235d40}
.season-page.season-summer,.season-strip .season-summer,.season-seals .season-summer{--season-color:#ffe19a;--season-bg:#70592c}
.season-page.season-autumn,.season-strip .season-autumn,.season-seals .season-autumn{--season-color:#ffbe80;--season-bg:#74482e}
.season-page.season-winter,.season-strip .season-winter,.season-seals .season-winter{--season-color:#afd9f7;--season-bg:#305973}
.season-page.season-spring,.season-strip .season-spring,.season-seals .season-spring{--season-color:#abdc8c;--season-bg:#235d40}
.season-hero{display:flex;align-items:center;gap:8px;padding:9px;border-radius:12px;background:linear-gradient(135deg,var(--season-bg),#0c3938);border:1px solid var(--season-color)}
.season-hero>i{width:42px!important;flex:none}.season-hero>div{flex:1;min-width:0}.season-hero>div>span{font-size:11px;color:var(--season-color)}
.season-hero h3,.season-task h3,.season-album h3{margin:2px 0;color:#ffe6b1;font-size:16px;line-height:1.15}
.season-hero p{font-weight:500;font-size:11px;color:#e1ecd8;margin:3px 0}
.season-hero>b{font-size:14px;color:var(--season-color);white-space:nowrap}
.season-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
.season-strip>div{border:1px solid #5d8171;border-radius:9px;padding:5px 2px;text-align:center;display:grid;justify-items:center;gap:2px;background:#0b3334;color:#b4d9c9}
.season-strip>div.current{border-color:var(--season-color);background:var(--season-bg);color:var(--season-color)}
.season-strip i{width:28px!important}.season-strip b{font-size:11px}.season-strip span{font-size:9.5px;white-space:nowrap}
.season-task,.season-album{border:1px solid #bda3618a;border-radius:11px;background:#0b3f3b;padding:9px}
.season-task-head,.season-caption{display:flex;justify-content:space-between;align-items:center;gap:6px}
.season-task-head>b{color:#ffe19a;white-space:nowrap}.season-task-head i{width:20px!important}
.season-row{margin:7px 0}.season-caption{font-size:12px;line-height:1.2}.season-caption b{white-space:nowrap;color:#f5d28d}
.season-row.achieved .season-caption b{color:#b1e8a9}
.season-row progress{display:block;width:100%;height:7px;margin:4px 0;accent-color:var(--season-color)}
.season-or{display:block;font-size:10px;text-align:center;color:#a8cfc3}
.season-desc,.season-album p{color:#bad9cb;font-size:11px;font-weight:500;line-height:1.25;margin:5px 0}
.season-seals{display:flex;gap:7px;margin:7px 0}
.season-seals>div{flex:1;min-width:0;background:#123a37;border:1px solid #67877b;border-radius:10px;text-align:center;padding:5px;opacity:.65}
.season-seals .earned{opacity:1;background:var(--season-bg);border-color:var(--season-color);color:var(--season-color)}
.season-seals i{width:32px!important;display:block;margin:auto}.season-seals b{font-size:12px}
</style>
