<script setup lang="ts">
import {computed} from 'vue'
import {canSpend,goods,products,recipes,quote,duration,type Farm,type Site,type Item} from './index'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm,site:Site}>()
defineEmits<{start:[item:Item]}>()
const options=computed(()=>Object.values(recipes).filter(r=>r.site===p.site).map(r=>({
 item:r.output,product:products[r.output],ready:canSpend(p.s,r.cost),
 seconds:duration(p.s,r)/10,margin:products[r.output][1]-quote(p.s.season,r.cost),
 needs:goods.filter(k=>r.cost[k]).map(k=>({k,have:p.s.stock[k]??0,need:r.cost[k]!}))
})))
</script>
<template>
<div class="recipes">
 <button v-for="r in options" :key="r.item" :class="{affordable:r.ready}" :disabled="!!s.jobs[site]" @click="$emit('start',r.item)">
  <Icon :n="r.product[2]"/>
  <div>{{r.product[0]}} · {{r.product[1]}} мон. · {{r.seconds}} с<br>
   <span v-for="n in r.needs" :key="n.k" :class="{short:n.have<n.need}" :aria-label="products[n.k][0]+' '+n.have+' из '+n.need"><Icon :n="products[n.k][2]"/>{{n.have}}/{{n.need}}</span>
   <strong class="margin" :class="{short:r.margin<0}">{{r.margin>=0?'+':''}}{{r.margin}}</strong>
  </div>
 </button>
</div>
</template>
