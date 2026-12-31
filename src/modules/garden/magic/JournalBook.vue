<script setup lang="ts">
import {firstRecipe,substitutes} from './rare'
import {computed,ref} from 'vue'
import type {Grove} from './state'
import type {Action} from './useGrove'
import {art} from './assets'
import {bank,colors,elements,open,sourceNames,wings} from './catalog'
import {grades,recipes,pending} from './lab'
import {visitors} from './traps'
import {activate,claim,clue,guardians,lessons,summon,track} from './journal'
const p=defineProps<{s:Grove,act:Action}>()
const emit=defineEmits<{plant:[i:number],trap:[side:number],lab:[id:number],close:[]}>()
const j=computed(()=>p.s.journal)
const q=computed(()=>lessons[j.value.step])
const pick=ref(j.value.focus)
const g=computed(()=>guardians[pick.value])
const goal=computed(()=>clue(p.s,pick.value))
const found=computed(()=>j.value.found[pick.value])
const brewing=computed(()=>pending(p.s,g.value.potion)>0)
function go(){
 const s=p.s
 if(j.value.step===0){
  const k=s.beds.findIndex(f=>f&&f.id%4===0)
  const empty=s.beds.findIndex((f,i)=>!f&&open(s.size,i))
  emit('plant',k>=0?k:empty>=0?empty:4)
 }else if(j.value.step===1){
  emit('trap',visitors(s,0).some(Boolean)?0:1)
 }else{
  const held=s.wings.findIndex((v,id)=>id>0&&v>0)
  const side=s.cages.findIndex(c=>c.catches.some(Boolean))
  if(held<0&&side>=0&&!s.job)emit('trap',side)
  else emit('lab',s.job?.id??(firstRecipe(held>0?held:Math.max(1,s.caught.findIndex((v,i)=>v&&i>0)))))
 }
}
function confirmStep(){
 const id=j.value.step
 p.act(()=>claim(p.s,id),id===2?'Хранительницы открыты':lessons[id].reward)
}
function invite(){
 if(p.act(()=>summon(p.s,pick.value),g.value.name+' теперь помогает в саду.'))emit('close')
}
function seek(){
 if(j.value.focus!==pick.value)p.act(()=>track(p.s,pick.value),'Цепочка отмечена на поляне.')
 emit('close')
}
const info=computed(()=>{
 const id=g.value.potion
 if(brewing.value)return 'Настой в работе'
 if(p.s.wings[id]||substitutes(p.s,id).length)return 'Бабочка в лаборатории'
 const side=p.s.cages.findIndex(c=>c.catches.includes(id))
 return side>=0?'Забери улов '+(side?'справа':'слева'):'Нужна бабочка · '+wings[id]
})
const offers=computed(()=>p.s.cages.findIndex(c=>c.catches.includes(g.value.potion)))
function obtain(){
 const id=g.value.potion
 if(p.s.wings[id]||substitutes(p.s,id).length||brewing.value)return emit('lab',id)
 const side=offers.value>=0?offers.value:[0,1].find(k=>visitors(p.s,k).includes(id))
 if(side!==undefined)emit('trap',side)
 else emit('lab',id)
}
</script>
<template>
 <section class="journal">
  <template v-if="q">
   <div class="folio">
    <img :src="art('guardian',0)" alt="">
    <div><small>Исследование {{j.step+1}} из 3</small><h2>{{q.name}}</h2></div>
   </div>
   <h3>{{q.goal}}</h3>
   <p class="hint">{{q.help}}</p>
   <div class="prize">Награда · {{q.reward}}</div>
   <button v-if="q.done(s)" class="primary wide" @click="confirmStep">{{j.step===2?'Открыть хранительниц':'Забрать награду'}}</button>
   <button v-else class="primary wide" @click="go">{{['К растениям','К ловушке','К приготовлению'][j.step]}}</button>
   <h3>Хранительницы сада</h3>
   <p class="gloss">Заверши три исследования, чтобы приманить редких бабочек. Каждая откроет своё умение.</p>
  </template>
  <div class="gallery">
   <button v-for="(v,id) in guardians" :key="id" :aria-label="v.name" :aria-pressed="pick===id" @click="pick=id">
    <img :src="art('guardian',id)" alt=""><span v-if="j.active===id">✦</span><span v-else-if="j.found[id]">✓</span>
   </button>
  </div>
  <div v-if="!q" class="folio">
   <img :src="art('guardian',pick)" alt="">
   <div><small>{{found?(j.active===pick?'Помогает в саду':'В коллекции'):'Хранительница сада'}}</small><h2>{{g.name}}</h2></div>
  </div>
  <h3 v-else>{{g.name}}</h3>
  <p class="hint">{{g.benefit}}</p>
  <template v-if="!q&&found">
   <button v-if="j.active!==pick" class="primary wide" @click="act(()=>activate(s,pick),g.name+' теперь помогает в саду.')&&emit('close')">Выбрать помощницей</button>
   <p class="gloss">Одновременно помогает одна бабочка. Выбор можно менять бесплатно.</p>
   <button v-if="!j.found[j.focus]" class="secondary wide" @click="pick=j.focus">Дальше · {{guardians[j.focus].name}}</button>
  </template>
  <template v-else-if="!q">
   <h3>Соедини стихии</h3>
   <div class="sequence"><span v-for="(e,k) in g.route" :key="e" :style="{color:colors[e]}" :class="{complete:k<goal.path.length}">{{k<goal.path.length?'✓ ':''}}{{elements[e]}}</span></div>
   <p class="gloss">Растения должны касаться сторонами на одной поляне. Цепочка может поворачивать.</p>
   <p v-if="goal.needs" class="need">Нужна стихия «{{elements[goal.needs]}}». Подойдут {{sourceNames(goal.needs)}}.</p>
   <p v-else class="prize">Цепочка готова · {{bank(goal.path[0])?'Правая':'Левая'}} поляна</p>
   <button class="line-item" @click="obtain"><img :src="art('bottle',g.potion)" alt=""><span><b>{{recipes[g.potion].name}}</b><small>{{goal.slot>=0?'✓ Есть флакон · '+grades[goal.slot%5].name:info}}</small></span>›</button>
   <template v-if="goal.ready">
    <p class="gloss">Приманка расходует один флакон низшей доступной ступени. Бабочка останется в коллекции.</p>
    <button class="primary wide" @click="invite">Приманить · {{g.name}}</button>
   </template>
   <template v-else>
    <button v-if="goal.needs" class="primary wide" @click="seek">Показать на поляне</button>
    <button v-else class="primary wide" @click="obtain">{{s.wings[g.potion]||substitutes(s,g.potion).length||brewing?'К рецепту':'К ловушке'}}</button>
    <button v-if="pick!==j.focus&&!goal.needs" class="secondary wide" @click="seek">Отслеживать</button>
   </template>
  </template>
 </section>
</template>
