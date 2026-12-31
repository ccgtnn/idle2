<script setup lang="ts">
import DoseEffect from '../experiments/DoseEffect.vue'
import PlantPortrait from '../PlantPortrait.vue'
import {ref,computed,watch,nextTick} from 'vue'
import TrialScene from '../trial/TrialScene.vue'
import MoveChoices from '../trial/MoveChoices.vue'
import SquadPicker from '../trial/SquadPicker.vue'
import CampView from './CampView.vue'
import {art,wingArt} from '../assets'
import {blendName} from '../experiments/catalog'
import {wingNames} from '../rare'
import {resources} from '../catalog'
import {selected,positions,roles} from '../trial/squad'
import {advise} from '../trial/advice'
import {actionName,verdict,thorn,opponents} from '../trial/battle'
import {branches,depart,step,retry,progress,finish,loot,turns,changeRest,restNames,spent} from './route'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
const p=defineProps<{s:Grove,act:Action}>()
const emit=defineEmits<{back:[],wings:[]}>()
const editing=ref(false),confirm=ref(false),tip=ref('')
const root=ref<HTMLElement>()
const team=computed(()=>selected(p.s,positions(p.s)))
const run=computed(()=>p.s.journey.run)
const c=computed(()=>run.value&&progress(run.value))
const prize=computed(()=>loot(p.s))
const stage=computed(()=>run.value?.legs.length??0)
const path=computed(()=>[0,run.value?.legs[1]?.foe??-1,thorn])
watch(c,()=>{tip.value='';confirm.value=false})
watch([stage,editing,()=>c.value?.b.result],()=>nextTick(()=>{
 if(!root.value)return
 const book=root.value.closest('.book')
 if(book)book.scrollTop=0
 if(innerWidth<=760&&root.value.getBoundingClientRect().top<0)root.value.scrollIntoView({block:'start'})
}))
function hint(){
 const v=c.value!
 const a=advise(v.leg.foe,v.sample,v.b,v.team)
 tip.value=a?actionName(a.first,v.team)+' · Можно победить на ходу '+a.turn+'.':v.b.turn?'Отмени ход или повтори бой.':'Смени отдых. Если сил не хватает, начни поход заново с другим составом.'
}
function abandon(){
 p.act(()=>{p.s.journey.run=null;return true},'Поход завершён.')
}
function collect(){
 const reward=prize.value!
 const msg=[reward.amount?resources[reward.place.material]+' +'+reward.amount:'',reward.rare?wingNames[reward.place.wing]+' +1':''].filter(Boolean)
 p.act(()=>finish(p.s),msg.join(' · ')||'Маршрут пройден.','Освободи место для награды. Победа сохранена.')
}
</script>
<template>
 <section class="journey trial" ref="root">
  <SquadPicker v-if="editing" :s="s" :act="act" :challenge="false" @back="editing=false" @apply="editing=false"/>
  <template v-else>
   <div class="trial-head"><button class="secondary" @click="emit('back')">‹ Алхимия</button><h2>{{run?'Поход · '+stage+'/3':'Три тропы'}}</h2></div>
   <div class="path">
    <template v-for="(id,i) in path" :key="i">
     <i v-if="i" :class="{lit:stage>i}"></i>
     <div :class="{now:i===stage-1,done:i<stage-1||i===2&&prize}">
      <img :src="id<0?wingArt(11):art('boss',id)" :alt="id<0?'Развилка':opponents[id].name">
     </div>
    </template>
   </div>
   <template v-if="!run">
    <p class="hint">Победи жука, выбери одну из трёх троп и доберись до Терновника. Здоровье и энергия переходят в следующий бой. На привалах можно отдохнуть и один раз за поход выпить зелье.</p>
    <button class="team-button" @click="editing=true" aria-label="Выбрать отряд">
     <span v-if="team" class="team"><span v-for="(x,i) in team" :key="i"><PlantPortrait :plant="x"/><small>{{roles[i]}}</small></span></span>
     <span v-else>Нужны три растения</span>
     <b>{{team?'Сменить':'Выбрать отряд'}} ›</b>
    </button>
    <button class="primary wide" :disabled="!team" @click="act(()=>depart(s),'')">Начать поход</button>
    <small>Состав и способности фиксируются на старте. Каждый ход сохраняется. Растения на поляне можно развивать дальше.</small>
    <button class="line-item" aria-label="Крылья троп" @click="emit('wings')">
     <img :src="wingArt(13)" alt=""><span><b>Крылья троп</b>
     <small>Открыто умений · {{s.journey.best.filter(Boolean).length+s.journey.rare.filter(Boolean).length}}/6 · Обучить растение</small></span>›
    </button>
    <h3>Трофеи</h3>
    <p class="hint">За первое прохождение каждой тропы получишь ресурсы. Для редкой бабочки пройди тропу с вредным зельем во втором или третьем бою. Каждую награду можно забрать один раз.</p>
    <div class="seals" v-for="(x,k) in branches" :key="x.foe">
     <img :src="art('boss',x.foe)" alt=""><div><b>{{x.name}}</b>
      <small>{{s.journey.best[k]?'★ Рекорд · '+s.journey.best[k]+' ход.':resources[x.material]+' ×6'}} · {{s.journey.rare[k]?'✓ ':''}}{{wingNames[x.wing]}}</small></div>
     <img :src="wingArt(x.wing)" :class="{faint:!s.journey.rare[k]}" alt="">
    </div>
   </template>
   <template v-else-if="c">
    <template v-if="prize">
     <div class="victory"><img :src="wingArt(prize.place.wing)" alt="" v-if="prize.rare"><h3>{{prize.place.name}} · Победа</h3>
      <b>{{prize.record?'Новый рекорд · ходов':'Всего ходов'}} · {{prize.total}}</b>
      <small v-if="prize.amount||prize.rare">Откроются новые умения · Крылья троп</small>
      <small v-if="prize.amount">{{resources[prize.place.material]}} +{{prize.amount}}</small>
      <small v-if="prize.rare">{{wingNames[prize.place.wing]}} +1</small>
      <small v-else-if="!s.journey.rare[prize.k]">Пройди тропу с вредным зельем ради бабочки.</small>
     </div>
     <button class="primary wide" @click="collect">{{prize.amount||prize.rare?'Забрать награду':'Завершить поход'}}</button>
    </template>
    <template v-else-if="c.b.result==='won'">
     <small class="green">✓ {{opponents[c.leg.foe].name}} · Ходов до победы · {{c.b.turn}}</small>
     <CampView :key="stage" :s="s" :act="act" :run="run" :hp="c.hp" :energy="c.energy"/>
    </template>
    <template v-else>
     <small v-if="c.sample" :class="c.sample.grade<3?'red':'green'">{{blendName(c.sample)}} · <DoseEffect :sample="c.sample"/></small>
     <TrialScene :plants="run.crew" :foe="c.leg.foe" :max="c.s.hp" :battle="c.b" :last="c.last??undefined"/>
     <template v-if="c.b.result==='fight'">
      <MoveChoices :plants="run.crew" :foe="c.leg.foe" :stats="c.s" :b="c.b" @play="i=>act(()=>step(s,i),'')"/>
      <div class="tools">
       <button class="secondary" :disabled="!c.b.turn" @click="act(()=>retry(s,true),'')">↶ Отменить ход</button>
       <button class="secondary" @click="hint">Совет</button>
       <button class="secondary" :disabled="!c.b.turn" @click="act(()=>retry(s),'')">Повторить бой</button>
      </div>
      <small v-if="tip" class="advice" role="status">{{tip}}</small>
     </template>
     <template v-else>
      <div class="result">{{verdict[c.b.result]}} · Повторить бой можно бесплатно.</div>
      <button class="primary wide" @click="act(()=>retry(s),'')">Повторить бой</button>
     </template>
     <button v-if="stage>1" class="secondary wide" @click="act(()=>changeRest(s),'')">Начать бой с другим отдыхом · {{restNames[1-c.leg.rest]}}</button>
     <small>Ходов за поход · {{turns(run)}}. Прогресс сохраняется.</small>
    </template>
    <template v-if="!prize">
     <button v-if="!confirm" class="text-btn" @click="confirm=true">Прервать поход</button>
     <div v-else class="result">
      <p>Сбросить этот поход? {{spent(run)>=0?'Потраченный флакон не вернётся.':''}}</p>
      <button class="secondary" @click="confirm=false">Продолжить</button>
      <button class="secondary" @click="abandon">Сбросить поход</button>
     </div>
    </template>
   </template>
  </template>
 </section>
</template>
<style scoped src="../trial/trial.css"></style>
<style scoped>
.path,.team,.team span,.path div{display:flex;align-items:center;justify-content:center}
.path{margin:10px 0;background:radial-gradient(ellipse,#4b5633,#19382f 76%);padding:8px 0;border-radius:14px}
.path div{position:relative;width:19%;aspect-ratio:1;border:1px solid #a9be7c80;border-radius:50%;background:#122c24}
.path .now{border:2px solid #e6bf6d;box-shadow:0 0 13px #e8b95144}
.path .done:after{content:'✓';position:absolute;bottom:-2px;right:-2px;border-radius:50%;background:#99cc8a;color:#193223;width:19px;text-align:center;font-weight:bold}
.path i{width:13%;border-top:2px dashed #a7b87f8c}
.path .lit{border-color:#f6d383}
.path img{width:94%;height:94%;object-fit:contain}
.team{gap:7px;flex:1}
.team span{flex-direction:column;flex:1}
.team img{width:100%;max-width:60px;height:52px;object-fit:contain}
.team small{font-size:11px}
.seals div{flex:1}
.faint{opacity:.55}
.victory{background:radial-gradient(ellipse at top,#536b4a,#18372d);border-radius:15px;text-align:center;padding:16px 3px;color:#f6dda0}
.victory img{width:38%;height:108px;object-fit:contain}
</style>
