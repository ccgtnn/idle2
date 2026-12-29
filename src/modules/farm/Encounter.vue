<script setup lang="ts">
import {computed,ref} from 'vue'
import {encounters,encounterChoices,chooseEncounter,skipEncounter,encounterDuration,type Farm} from './index'
import {sec} from './layout'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm}>()
const emit=defineEmits<{done:[message:string],close:[]}>()
const active=computed(()=>p.s.encounter.active)
const offer=computed(()=>active.value&&encounters[active.value.kind])
const choices=computed(()=>encounterChoices(p.s))
const error=ref('')
function choose(index:number){
 const a=active.value,c=choices.value[index]
 if(!a||!c)return
 error.value=chooseEncounter(p.s,a.id,index)
 if(!error.value)emit('done',c.title+' · готово')
}
function skip(){
 if(active.value)skipEncounter(p.s,active.value.id)
 emit('close')
}
</script>
<template>
<template v-if="active&&offer">
 <div class="encounter-head">
  <Icon :n="offer.icon"/>
  <div><h3>{{offer.title}}</h3><p>{{offer.description}}</p></div>
 </div>
 <div class="encounter-time"><progress :value="active.end-s.tick" :max="encounterDuration" aria-label="Осталось времени"/><strong>{{sec(active.end-s.tick)}}</strong></div>
 <div class="encounter-choices">
  <button v-for="(c,i) in choices" :key="i" :disabled="!!c.error" @click="choose(i)">
   <Icon :n="c.icon"/>
   <div><b>{{c.title}}</b><span>{{c.detail}}</span><span v-if="c.error" class="unavailable">{{c.error}}</span></div>
   <strong v-if="c.price">{{c.price}} <Icon :n="69"/></strong>
   <strong v-else>{{c.kind==='exchange'?'Обмен':'Бесплатно'}}</strong>
  </button>
 </div>
 <p v-if="error" role="alert">{{error}}</p>
 <button class="skip-encounter" @click="skip">Пропустить событие</button>
</template>
</template>
<style>
.encounter-head{display:flex;gap:9px;align-items:center}
.encounter-head>i{width:44px;flex:none}
.encounter-head h3{margin:0;color:#ffe2a7;font-size:clamp(16px,4.65cqw,20px)}
.encounter-head p{margin:3px 0;font-size:12px;font-weight:500;color:#cce7cf}
.encounter-time{display:flex;align-items:center;gap:8px;color:#ffdf88;font-variant-numeric:tabular-nums;font-size:12px;min-height:20px}
.encounter-time progress{flex:1;min-width:0;height:7px;accent-color:#ffd37b}
.encounter-time strong{white-space:nowrap}
.encounter-choices{display:grid;gap:5px}
article.encounter .encounter-choices button{display:flex;align-items:center;gap:6px;text-align:left;background:linear-gradient(#246351,#114337);border-color:#9bc478;min-height:58px;padding:6px}
.encounter-choices button:disabled{opacity:1!important;border-color:#497272!important;background:#103f41!important;color:#d5ded1}
.encounter-choices button>i{width:32px;flex:none}
.encounter-choices button>div{min-width:0;flex:1}
.encounter-choices button b{display:block;font-size:13px}
.encounter-choices button span{display:block;color:#c6e4d2;font-size:11px;line-height:1.25;font-weight:500}
.encounter-choices button .unavailable{color:#ffc39e;margin-top:3px}
.encounter-choices button strong{font-size:12px;color:#ffe4a1;white-space:nowrap;font-variant-numeric:tabular-nums}
.encounter-choices button strong i{width:18px}
article.encounter .skip-encounter{background:#113b3f;border-color:#849991;font-size:12px;color:#d1e1d3}
</style>
