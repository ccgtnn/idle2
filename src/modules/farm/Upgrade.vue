<script setup lang="ts">
import {computed,ref,nextTick} from 'vue'
import {buildings,branches,recipes,products,maxLevel,levelRank,milestoneAt,stat,statAt,upgradeCost,perkText,upgrade,type Farm,type Site,type Branch} from './index'
const p=defineProps<{s:Farm,site:Site,road?:boolean}>()
const emit=defineEmits<{act:[message:string,success?:string]}>()
const open=ref(false)
const optionsEl=ref<HTMLElement|null>(null)
const level=computed(()=>p.s.levels[p.site])
const stage=computed(()=>milestoneAt(level.value+1))
const price=computed(()=>upgradeCost(p.site,level.value))
const next=computed(()=>level.value>=maxLevel?[stat(p.s,p.site)]:stage.value?(['a','b'] as const).map(c=>statAt(p.s,p.site,level.value+1,c)): [statAt(p.s,p.site,level.value+1)])
const unlocks=computed(()=>{
 const n=level.value+1,site=p.site,notes=Object.values(recipes).filter(r=>r.site===site&&r.unlock===n&&!r.apiary).map(r=>products[r.output][0])
 if(site==='oven'||site==='mill'||site==='dairy'){if(n===5)notes.push('2 рабочих места');if(n===9)notes.push('3 рабочих места')}
 if(site==='cart'&&[3,6,8].includes(n))notes.push('Новые заказы')
 return notes.join(' · ')
})
const statPreview=computed(()=>[...new Set(next.value)].join(' / '))
function buy(choice?:Branch){
 const err=upgrade(p.s,p.site,choice)
 if(!err)open.value=false
 emit('act',err,buildings[p.site][0]+' · '+levelRank(p.s.levels[p.site]))
}
async function click(){
 if(!stage.value){buy();return}
 open.value=!open.value
 if(open.value){
  await nextTick()
  const el=optionsEl.value,panel=el?.closest('article')
  if(el&&panel){
   const box=panel.getBoundingClientRect(),header=panel.querySelector('header')?.getBoundingClientRect().height??44
   const y=el.getBoundingClientRect()
   if(y.bottom>box.bottom||y.top<box.top+header)panel.scrollTop+=y.top-box.top-header-8
  }
 }
}
</script>
<template>
<div class="upgrade-control">
 <button :aria-label="road?'Улучшить · '+buildings[site][0]:'Улучшить'" class="upgrade" :aria-expanded="stage?open:undefined" :disabled="level>=maxLevel" @click="click">
  <div><b>{{levelRank(level)}}<template v-if="level<maxLevel"> → {{levelRank(level+1)}}</template></b> · {{buildings[site][4]}} {{stat(s,site)}}<template v-if="level<maxLevel"> → {{statPreview}}</template>
   <span v-if="stage" class="perk-next">Выбрать специализацию {{open?'▴':'▾'}}</span>
   <span v-else-if="level<2" class="perk-next">{{perkText(site,level+1)}}</span>
   <span v-if="level<maxLevel&&unlocks" class="perk-next">{{unlocks}}</span>
  </div>
  <strong v-if="level<maxLevel">↑ {{price}} мон.</strong><strong v-else>Макс.</strong>
 </button>
 <div v-if="open&&stage" ref="optionsEl" class="branch-options">
  <button v-for="(option,key) in branches[site][stage]" :key="key" class="branch-option" :disabled="s.money<price" @click="buy(key)">
   <span><b>{{option.name}}</b><span>{{option.detail}}</span></span>
   <strong>{{price}} мон.</strong>
  </button>
  <p v-if="s.money<price" class="branch-missing">Не хватает {{price-s.money}} мон.</p>
  <p class="branch-note">Выбор действует до конца партии.</p>
 </div>
</div>
</template>
