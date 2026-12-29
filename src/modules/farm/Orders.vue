<script setup lang="ts">
import {computed} from 'vue'
import {orders,canSpend,shipmentQuote,orderBonus,deliver,products,goods,type Farm} from './index'
import Icon from './Icon.vue'
const props=defineProps<{s:Farm}>()
defineEmits<{act:[msg:string]}>()
const board=computed(()=>orders(props.s.completed,props.s.levels.cart))
</script>
<template>
<div class="orders">
 <button v-for="(o,i) in board" :key="o.name" :disabled="!!s.trip||!canSpend(s,o.cost)" @click="$emit('act',deliver(s,i))">
  <span>{{o.name}}<br>
   <span v-for="k in goods.filter(k=>o.cost[k])" :key="k" :class="{missing:(s.stock[k]??0)<o.cost[k]!}" :aria-label="products[k][0]">
    <Icon :n="products[k][2]"/>{{s.stock[k]??0}}/{{o.cost[k]}}
   </span>
  </span>
  <strong>{{s.delivery===i?'В пути':'Отправить'}} · {{s.delivery===i?s.payment:shipmentQuote(s,o.cost)+orderBonus(s,o.bonus)}}<br><em>бонус +{{orderBonus(s,o.bonus)}} включён</em></strong>
 </button>
</div>
</template>
