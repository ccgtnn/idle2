<script setup lang="ts">
import DoseEffect from '../experiments/DoseEffect.vue'
import {computed,ref,watch} from 'vue'
import {dose,inventory,sideEffect,offset} from '../experiments/catalog'
import {art} from '../assets'
import MoveChoices from './MoveChoices.vue'
import {grades,recipes,forecast,research} from '../lab'
import SquadPicker from './SquadPicker.vue'
import {positions,selected,profile} from './squad'
import {opponents,thorn,actionName,roleOf,replay,advance,verdict,turnLimit,details} from './battle'
import {indexOfSeal,recordSeal} from './seals'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {advise} from './advice'
import TrialScene from './TrialScene.vue'
import Comparison from './Comparison.vue'
const p=defineProps<{s:Grove,act:Action,id:number,grade:number,stock:boolean,slot?:number}>()
const emit=defineEmits<{back:[]}>()
const foe=ref(0)
const editing=ref(false),challenge=ref(false)
const plants=computed(()=>selected(p.s,positions(p.s)))
const team=computed(()=>plants.value?.map(profile))
const resting=computed(()=>p.s.stock.some(x=>x.role!==undefined))
function edit(boss=false){
 challenge.value=boss
 editing.value=true
}
function selectFoe(k:number){
 if(k===thorn&&!team.value)edit(true)
 else reset(k)
}
function apply(custom:boolean){
 editing.value=false
 reset(custom&&challenge.value?thorn:!custom&&foe.value===thorn?0:foe.value)
}
const actions=ref<number[]>([])
const earned=ref(false)
const selection=ref(p.slot??(p.stock?p.id*5+p.grade:-1-p.id))
const nextLevel=computed(()=>forecast(p.s).level)
const sample=computed(()=>selection.value<0?{id:-1-selection.value,grade:nextLevel.value}:dose(selection.value)!)
const pinned=ref(sample.value)
const test=computed(()=>actions.value.length?pinned.value:sample.value)
const stocked=computed(()=>selection.value>=0&&selection.value<offset)
const flasks=computed(()=>inventory(p.s))
const run=computed(()=>replay(foe.value,test.value,actions.value,team.value))
const b=computed(()=>run.value.b)
const over=computed(()=>b.value.result!=='fight')
const preview=(i:number)=>advance(foe.value,run.value.s,b.value,i)
const neutral=computed(()=>replay(foe.value,null,actions.value,team.value).b)
const seal=computed(()=>indexOfSeal(foe.value,test.value.grade))
const score=computed(()=>p.s.seals.filter(k=>k>=0).length)
const level=computed(()=>research(p.s))
const master=grades[3]
const tip=ref('')
watch([b,selection,foe],()=>{tip.value=''})
function help(){
 const pick=advise(foe.value,test.value,b.value,team.value)
 if(!pick&&!actions.value.length){tip.value='С этим составом и зельем победы за 8 ходов нет. Смени зелье или усили отряд.';return}
 if(!pick){tip.value='Из этой позиции победить уже нельзя. Отмени ход и попробуй другой приём.';return}
 const a=preview(pick.first)!
 const reason=a.storm?'Сработает буря.':roleOf(pick.first)===1?'Заслон поглотит до '+a.block+' урона.':roleOf(pick.first)===2?'Отряд восстановит '+a.healed+' ОЗ.':'Удар нанесёт '+a.hit+' урона.'
 tip.value=actionName(pick.first,team.value)+' · '+reason+' Можно победить на ходу '+pick.turn+'.'
}
function reset(k=foe.value){
 foe.value=k
 earned.value=false
 actions.value=[]
}
function play(i:number){
 if(over.value||!preview(i))return
 if(!actions.value.length)pinned.value={...sample.value}
 actions.value.push(i)
 if(b.value.result==='won'&&stocked.value&&p.s.seals[seal.value]<0){
  earned.value=p.act(()=>recordSeal(p.s,foe.value,test.value,actions.value),'')
 }
}
function undo(){
 if(!over.value)actions.value.pop()
}
</script>
<template>
 <SquadPicker v-if="editing" :s="s" :act="act" :challenge="challenge" @back="editing=false" @apply="apply"/>
 <section v-else class="trial">
  <div class="trial-head"><button class="secondary" @click="emit('back')">‹ {{p.slot===undefined?'Алхимия':'Опыты'}}</button><h2>Пробный бой</h2></div>
  <div class="opponents">
   <button v-for="(f,k) in opponents" :key="k" :aria-label="f.name" :aria-pressed="k===foe"
    :disabled="!!actions.length&&!over" @click="selectFoe(k)">
    <img :src="art('boss',k)" alt=""><span v-if="s.seals[2*k]>=0||s.seals[2*k+1]>=0">{{s.seals[2*k]>=0&&s.seals[2*k+1]>=0?'★★':'★'}}</span>
   </button>
  </div>
  <button class="team-button" :disabled="!!actions.length&&!over" aria-label="Мой отряд" @click="edit()">
   <span>{{plants?'Мой отряд':resting?'Растение в питомнике':'Учебный отряд'}}</span>
   <b>{{plants?'Сменить состав':'Собрать свой'}} ›</b>
  </button>
  <div class="dose">
   <img :src="art('bottle',test.id)" alt="">
   <div><select aria-label="Испытуемое зелье" v-model="selection" :disabled="!!actions.length">
    <optgroup v-if="flasks.length" label="Флаконы в запасе">
     <option v-for="x in flasks" :key="x.k" :value="x.k">{{x.label}}</option>
    </optgroup>
    <optgroup label="Образцы следующей варки">
     <option v-for="(r,id) in recipes" :key="id" :value="-1-id">{{r.name}} · {{grades[actions.length&&selection===-1-id?test.grade:nextLevel].name}}</option>
    </optgroup>
   </select><small :class="grades[test.grade].power>0?'green':'red'">{{test.mix!==undefined?'Опыт':stocked?'Из запаса':'Образец'}} · <DoseEffect :sample="test"/></small></div>
  </div>
  <TrialScene :plants="plants" :battle="b" :max="run.s.hp" :foe="foe" :last="run.log.at(-1)"/>
  <template v-if="!over">
   <MoveChoices :plants="plants" :b="b" :stats="run.s" :foe="foe" @play="play"/>
   <div class="tools">
    <button class="secondary" :disabled="!actions.length" @click="undo">↶ Отменить ход</button>
    <button class="secondary" @click="help">Совет</button>
    <button class="secondary" :disabled="!actions.length" @click="reset()">Начать заново</button>
   </div>
   <small class="advice" v-if="tip" role="status">{{tip}}</small>
  </template>
  <template v-else>
   <div class="result" aria-live="polite">
    <b>{{verdict[b.result]}} · {{b.turn}}/{{turnLimit}}</b>
    <small>Без зелья · {{verdict[neutral.result]}} · отряд {{neutral.hp}} ОЗ · враг {{neutral.enemy}} ОЗ</small>
    <small class="green" v-if="earned">★ Новая печать · {{test.grade<3?'Стойкость':'Мастерство'}}</small>
    <small v-else-if="test.mix!==undefined">Опыт завершён без расхода смеси.</small>
    <small v-else-if="!stocked&&b.result==='won'">Для печати повтори победу с готовым флаконом.</small>
    <small v-else-if="b.result==='won'">Эта печать уже получена.</small>
    <small v-else>{{b.result==='timeout'?'Попробуй чаще атаковать.':'Оставь заслон на сильные удары.'}}</small>
   </div>
   <button class="primary wide" @click="reset()">Ещё бой</button>
  </template>
  <p class="hint">{{test.mix!==undefined?'Смесь не расходуется и не даёт печать.':stocked?'Флакон останется в запасе.':'Учебный образец не даёт печать.'}} Бой не влияет на кампанию.</p>
  <div v-if="!over" class="effect">
   <small>{{details[recipes[test.id].stat]}}</small>
   <small v-if="sideEffect(test)">{{details[sideEffect(test)!.stat]}}</small>
   <small v-if="level.level<3">До полезных зелий · варок {{Math.max(0,master.count-level.count)}} · новых рецептов {{Math.max(0,master.kinds-level.kinds)}}</small>
  </div>
  <Comparison v-if="over&&test.mix===undefined" :team="team" :foe="foe" :sample="test" :actions="actions"/>
  <details v-if="actions.length">
   <summary>Ходы · {{actions.length}}</summary>
   <small v-for="(a,j) in run.log" :key="j">{{j+1}}. {{actionName(a.action,team)}}{{a.storm?' и буря':''}} · урон {{a.hit}} · ответ {{a.hurt}}{{a.healed?' · лечение +'+a.healed:''}}{{a.drained?' · энергия −'+a.drained:''}}{{a.regen?' · враг +'+a.regen:''}}</small>
  </details>
  <h3>Печати · {{score}}/{{s.seals.length}}</h3>
  <p class="gloss">Победи с флаконом из запаса. Вредное зелье даёт печать стойкости, полезное — мастерства.</p>
  <div class="seals" v-for="(f,k) in opponents" :key="f.name">
   <img :src="art('boss',k)" alt=""><div><b>{{f.name}}</b>
   <small v-for="(label,j) in ['Стойкость','Мастерство']" :key="label">
    {{s.seals[2*k+j]<0?'☆':'★'}} {{label}} <template v-if="s.seals[2*k+j]>=0">· {{recipes[Math.floor(s.seals[2*k+j]/5)].name}}</template>
   </small></div>
  </div>
 </section>
</template>
<style scoped src="./trial.css"></style>
