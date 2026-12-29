<script setup lang="ts">
import {computed} from 'vue'
import {activeMission,missions,missionProgress,journeyReward,sites,levelRank,guildRank,type Farm} from './index'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm}>()
const current=computed(()=>activeMission(p.s))
const progress=computed(()=>current.value&&missionProgress(p.s,current.value))
const late=computed(()=>{
 const guild=guildRank(p.s)
 return [
  {name:'Освоить мастерства зданий',current:sites.filter(b=>p.s.masteries[b]).length,target:6},
  {name:'Выполнить 9 разных контрактов',current:new Set(p.s.guild.receipts.map(r=>r.id)).size,target:9},
  {name:'Стать почётным купцом',current:guild.points,target:55}
 ]
})
const upcoming=computed(()=>missions.slice(p.s.milestones.length+1))
</script>
<template>
<section class="journey-summary">
 <div><b>{{s.milestones.length}} / {{missions.length}}</b><span>этапов пройдено</span></div>
 <div><b><Icon :n="69"/> +{{journeyReward(s)}}</b><span>получено монет</span></div>
</section>
<section v-if="current&&progress" class="journey-card current" :key="current.id">
 <header><div><span class="stage-number">Этап {{s.milestones.length+1}}</span><h3>{{current.title}}</h3></div><strong class="journey-reward"><Icon :n="69"/> +{{current.coins}}</strong></header>
 <div class="goal-row" v-for="(r,i) in progress.rows" :key="i" :class="{achieved:r.done}">
  <div class="goal-alternative" v-for="(a,j) in r.alternatives" :key="a.metric">
   <span v-if="j" class="goal-or">или</span>
   <div class="goal-caption"><span>{{a.label}}</span><b>{{a.current}} / {{a.target}}<span v-if="a.current===a.target"> ✓</span></b></div>
   <progress :value="a.current" :max="a.target" :aria-label="a.label"/>
  </div>
 </div>
 <p class="journey-note">Награда поступит автоматически при выполнении всех условий.</p>
</section>
<section v-else class="journey-card finished" role="status"><h3>Мастер фермы!</h3><p>Все этапы пройдены. Продолжай развивать хозяйство и выполнять заказы без ограничений.</p></section>
<section class="journey-list" v-if="s.milestones.length||upcoming.length">
 <template v-if="s.milestones.length">
  <h4>Выполнено</h4>
  <div v-for="(receipt,i) in s.milestones" :key="receipt.id" class="journey-completed"><span>✓ {{missions[i].title}}</span><b>+{{receipt.coins}}</b></div>
 </template>
 <template v-if="upcoming.length">
  <h4>Следующие этапы</h4>
  <details v-for="mission in upcoming" :key="mission.id" class="journey-future">
   <summary><span>{{mission.title}}</span><b>+{{mission.coins}}</b></summary>
   <div v-for="(row,i) in missionProgress(s,mission).rows" :key="i" class="future-condition">
    <span v-for="(a,j) in row.alternatives" :key="a.metric">{{j?' или ':''}}{{a.label}} · {{a.current}}/{{a.target}}</span>
   </div>
  </details>
 </template>
</section>
<section class="journey-card mastery">
 <h3>Дальнее развитие</h3>
 <div v-for="rank in [3,6,9]" :key="rank" class="goal-row" :class="{achieved:sites.every(b=>s.levels[b]>=rank)}">
  <div class="goal-caption"><span>Здания уровня {{levelRank(rank)}}+</span><b>{{sites.filter(b=>s.levels[b]>=rank).length}} / 6</b></div>
  <progress :value="sites.filter(b=>s.levels[b]>=rank).length" max="6"/>
 </div>
 <div v-for="g in late" :key="g.name" class="goal-row" :class="{achieved:g.current>=g.target}">
  <div class="goal-caption"><span>{{g.name}}</span><b>{{Math.min(g.current,g.target)}} / {{g.target}}</b></div>
  <progress :value="Math.min(g.current,g.target)" :max="g.target"/>
 </div>
 <p v-if="late.every(g=>g.current>=g.target)" class="journey-note">✦ Легенда Фелларии · все дальние цели выполнены</p>
</section>
</template>
<style>
article.journey>header{position:sticky;top:-3.6cqw;background:#0d504f;padding-bottom:4px;z-index:2}
.journey-summary{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
.journey-summary>div{background:#063738;border:1px solid #b78c4266;border-radius:13px;text-align:center;padding:7px 3px}
.journey-summary b,.journey-summary span{display:block}
.journey-summary b{font-size:1.12em;color:#ffe3a1}
.journey-summary span,.stage-number{font-size:.84em;color:#c0e4db}
.journey-summary i,.journey-reward i{width:22px}
.journey-card{background:linear-gradient(150deg,#185b4a,#0a3b3c);border:1px solid #e2b85d;border-radius:15px;padding:11px;box-shadow:0 2px 6px #041c26a6}
.journey-card header{align-items:center}
.journey-card h3{margin:2px 0 6px;font-size:clamp(16px,4.6cqw,21px);color:#ffdfa0;line-height:1.15}
.journey-reward{color:#ffe4a6;white-space:nowrap;font-size:1.06em}
.goal-row{margin-top:10px}
.goal-caption{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:clamp(12px,3.5cqw,15px);line-height:1.2}
.goal-caption b{white-space:nowrap;color:#ffe0a2}
.goal-row.achieved .goal-caption b{color:#a2e9a9}
.goal-row progress{appearance:none;width:100%;height:7px;display:block;border:none;background:#05292c;border-radius:9px;overflow:hidden;margin:4px 0}
.goal-row progress::-webkit-progress-bar{background:#05292c}
.goal-row progress::-webkit-progress-value{background:linear-gradient(90deg,#d19b3c,#ffe189);border-radius:9px}
.goal-row progress::-moz-progress-bar{background:#f5ca69;border-radius:9px}
.goal-row.achieved progress::-webkit-progress-value{background:linear-gradient(90deg,#3b9b63,#a2e9a9)}
.goal-row.achieved progress::-moz-progress-bar{background:#a2e9a9}
.goal-or{display:block;text-align:center;font-size:11px;color:#b6d8d3;margin:2px 0}
.journey-note{font-size:12px;color:#bbd9d5;font-weight:500;margin:11px 0 0}
.journey-list h4{margin:13px 0 5px;color:#cbe8dc;font-size:.92em}
.journey-completed{display:flex;justify-content:space-between;gap:6px;padding:7px 9px;border-bottom:1px solid #a5dcb929;color:#abe4b2}
.journey-completed b,.journey-future b{white-space:nowrap;color:#f6d18a}
article.journey .journey-future{margin:3px 0;border:0;background:#062f31;border-radius:9px;padding:0 9px;color:#c5e0df}
.journey-future summary{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 0;font-size:clamp(12px,3.5cqw,15px);color:#c5e0df}
.journey-future summary:before{content:'▸';color:#e8c37d}
.journey-future[open] summary:before{content:'▾'}
.journey-future summary span{flex:1}
.future-condition{font-size:12px;font-weight:500;padding:3px 0;color:#c5e0df}
.journey-future[open]{padding-bottom:7px!important}
.mastery{margin-top:10px}.mastery h3{font-size:16px}
.finished p{margin-bottom:0;font-weight:500}
</style>
