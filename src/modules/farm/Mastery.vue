<script setup lang="ts">
import {ref,computed} from 'vue'
import {masteries,masteryPrice,chooseMastery,type Farm,type Site,type MasteryChoice} from './index'
const p=defineProps<{s:Farm,site:Site}>()
const emit=defineEmits<{done:[message:string]}>()
const open=ref(false),error=ref('')
const chosen=computed(()=>p.s.masteries[p.site])
const price=computed(()=>masteryPrice(p.site))
function choose(choice:MasteryChoice){
 error.value=chooseMastery(p.s,p.site,choice)
 if(!error.value){open.value=false;emit('done',masteries[p.site][choice].name+' · освоено')}
}
</script>
<template>
<section v-if="s.levels[site]===9" class="mastery-control">
 <div v-if="chosen" class="mastery-owned"><b>✦ {{masteries[site][chosen].name}}</b><span>{{masteries[site][chosen].detail}}</span></div>
 <template v-else>
  <button class="mastery-open" :aria-expanded="open" @click="open=!open"><span><b>Мастерство X</b><small>Выбрать уникальное улучшение</small></span><strong>{{price}} мон. {{open?'▴':'▾'}}</strong></button>
  <div v-if="open" class="mastery-options">
   <button v-for="(m,key) in masteries[site]" :key="key" :data-mastery="key" :disabled="s.money<price" @click="choose(key)"><span><b>{{m.name}}</b><small>{{m.detail}}</small></span></button>
   <p v-if="s.money<price">Не хватает {{price-s.money}} мон.</p>
   <p>Один выбор до конца партии. Уже принятые партии и рейсы не меняются.</p>
  </div>
 </template>
 <p v-if="error" role="alert">{{error}}</p>
</section>
</template>
<style>
.mastery-control{flex-shrink:0;display:grid;gap:4px}
.mastery-control .mastery-open{display:flex;justify-content:space-between;align-items:center;gap:4px;text-align:left;color:#ffe2a0;background:linear-gradient(#5f4d28,#284836);border-color:#d9bb6d;min-height:48px;padding:5px}
.mastery-open span,.mastery-options span,.mastery-owned{display:grid;gap:2px}
.mastery-control small,.mastery-owned span{font-size:11px;font-weight:500;color:#cfe3c6;line-height:1.2}
.mastery-open strong{white-space:nowrap;font-size:11px}
.mastery-options{display:grid;gap:4px}
.mastery-control .mastery-options button{min-height:48px;text-align:left;color:#ffe0a9;background:#23583f;padding:6px}
.mastery-options p{font-size:10px;color:#bddec8;margin:1px}
.mastery-owned{color:#ffe09e;background:#3b5130;border:1px solid #e1c56c;border-radius:8px;padding:6px;font-size:12px}
</style>
