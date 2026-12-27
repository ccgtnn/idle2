<script setup lang="ts">
import {ref,computed} from 'vue'
import {type Farm,type Basket,type Item,goods,products,stat,slots,space,unitPrice,quote,ship} from './index'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm,market:boolean}>()
const emit=defineEmits<{act:[msg:string]}>()
const load=ref<Basket>({})
const stock=computed(()=>goods.filter(k=>p.s.stock[k]))
const size=computed(()=>slots(load.value))
const capacity=computed(()=>stat(p.s,'cart'))
function adjust(k:Item,d:number){load.value[k]=(load.value[k]??0)+d}
</script>
<template>
<p v-if="s.trip">В пути · {{s.payment}} монет, {{Math.ceil(s.trip/10)}} с</p>
<p v-if="!stock.length">Склад пуст. Подбери продукцию на поляне.</p>
<div class="stock">
 <div v-for="k in stock" :key="k" class="line">
  <Icon :n="products[k][2]"/>
  <div>{{products[k][0]}} × {{s.stock[k]}}<br>{{unitPrice(s.season,k)}} мон.<span v-if="space(k)>1"> · {{space(k)}} места</span></div>
  <template v-if="market&&!s.trip">
   <button :disabled="!load[k]" @click="adjust(k,-1)">−</button>{{load[k]??0}}
   <button :disabled="load[k]===s.stock[k]||size+space(k)>capacity" @click="adjust(k,1)">+</button>
  </template>
 </div>
</div>
<button v-if="market&&!s.trip&&stock.length" class="send" :disabled="!size" @click="emit('act',ship(s,load))">Отправить {{size}} / {{capacity}} · {{quote(s.season,load)}} мон.</button>
</template>
