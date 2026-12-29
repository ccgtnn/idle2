<script setup lang="ts">
import {computed} from 'vue'
import {guildProductionPlan,canQueue,hasFreeStation,recipeUnlocked,planRecipe,slots,goods,products,recipes,shipmentQuote,duration,levelRank,type Farm,type WorkshopSite,type Item} from './index'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm,site:WorkshopSite,error:string,failed:Item|null,allowApiary?:boolean}>()
defineEmits<{start:[item:Item]}>()
const available=computed(()=>Object.values(recipes).filter(r=>r.site===p.site&&recipeUnlocked(p.s,r)))
const locked=computed(()=>Object.values(recipes).filter(r=>r.site===p.site&&(!r.apiary||p.allowApiary)&&!recipeUnlocked(p.s,r)))
const supplies=computed(()=>p.s.guild.active?guildProductionPlan(p.s).batches:{})
const options=computed(()=>available.value.map(r=>{
 const plan=planRecipe(p.s,r)
 return {
 item:r.output,product:products[r.output],...plan,saving:slots(plan.cost)<slots(r.cost),
 seconds:duration(p.s,r)/10,sale:shipmentQuote(p.s,{[r.output]:plan.qty}),margin:shipmentQuote(p.s,{[r.output]:plan.qty})-shipmentQuote(p.s,plan.cost),
 needs:goods.filter(k=>plan.cost[k]).map(k=>({k,have:p.s.stock[k]??0,need:plan.cost[k]!}))
 }
}))
</script>
<template>
<div class="recipes">
 <template v-for="r in options" :key="r.item">
 <button :data-recipe="r.item" :class="{affordable:r.ready}" :disabled="!canQueue(s,site)" @click="$emit('start',r.item)">
  <Icon :n="r.product[2]"/>
  <div>{{hasFreeStation(s,site)?"":"+ "}}{{r.product[0]}}{{r.qty>1?" ×"+r.qty:""}} · {{r.sale}} мон. · {{r.seconds}} с<br>
   <span v-for="n in r.needs" :key="n.k" :class="{short:n.have<n.need}" :aria-label="products[n.k][0]+' '+n.have+' из '+n.need" :title="products[n.k][0]"><Icon :n="products[n.k][2]"/>{{n.have}}/{{n.need}}</span>
   <span v-if="r.bonus" class="recipeBonus">{{r.saving?'Экономия':''}}{{r.saving&&r.qty>1?' · ':''}}{{r.qty>1?'Бонус ×'+r.qty:''}}</span>
   <span v-if="supplies[r.item]" class="recipeGuild">Гильдия · ещё {{supplies[r.item]}}</span>
   <strong class="margin" :class="{short:r.margin<0}">{{r.margin>=0?'+':''}}{{r.margin}}</strong>
  </div>
 </button>
 <p v-if="failed===r.item&&error" role="alert" class="recipe-error">{{error}}</p>
 </template>
</div>
<details v-if="locked.length" class="locked-recipes">
 <summary>Будущие рецепты · {{locked.length}}</summary>
 <div v-for="r in locked" :key="r.output" class="locked-item">
  <Icon :n="products[r.output][2]"/><span>{{products[r.output][0]}}</span><b>{{r.apiary?'Пасека '+levelRank(r.apiary-1)+' · Пекарня ':''}}{{levelRank(r.unlock??0)}}</b>
 </div>
</details>
</template>
<style>
article .recipeGuild{display:block;color:#ffdd8e;font-size:10px}
article .recipe-error{font-size:11px;color:#ffd0ad;background:#623a29;border-radius:5px;padding:3px 6px;margin:0}
article .locked-recipes{flex-shrink:0;margin:2px 0;font-size:11px;background:#0c454140;border-color:#9aba8b50}
.locked-recipes summary{padding:7px 2px}
.locked-item{display:flex;align-items:center;gap:5px;margin:4px 2px;color:#b9d9c9}
.locked-item i{width:25px!important}
.locked-item span{flex:1}
.locked-item b{color:#ffe2a3}
</style>
