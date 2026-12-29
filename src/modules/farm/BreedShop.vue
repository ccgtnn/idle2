<script setup lang="ts">
import {breeds,breedIds,type Breed} from './breed-catalog'
import {breedUnlocked,type CollectionId} from './collections'
import {breedError,buyBreed} from './breeds'
import {products} from './catalog'
import type {Farm} from './farm-state'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm}>()
const emit=defineEmits<{done:[error:string,message:string],collection:[id:CollectionId]}>()
function buy(id:Breed){emit('done',buyBreed(p.s,id),breeds[id].name+' теперь на ферме')}
</script>
<template>
<div class="rare-shop">
 <h3>Редкие породы</h3>
 <div v-for="id in breedIds" :key="id" class="rare-offer" :data-breed="id">
  <div class="rare-profile"><Icon :n="breeds[id].cow?16:4" :breed="id"/><div><b>{{breeds[id].name}}</b><span>Последний продукт с каждого корма — <Icon :n="breeds[id].icon"/> {{products[breeds[id].item][0]}} · {{products[breeds[id].item][1]}} мон.</span></div></div>
  <button v-if="!breedUnlocked(s,id)" @click="emit('collection',breeds[id].collection)">Условия открытия ›</button>
  <button v-else :disabled="!!breedError(s,id)" @click="buy(id)">{{breedError(s,id)||'Купить · '+breeds[id].price+' мон.'}}</button>
 </div>
 <p class="rare-help">Особые товары предназначены для продажи и коллекций, не заменяют обычное сырьё.</p>
</div>
</template>
<style>
.rare-shop{display:grid;gap:6px}.rare-shop h3{margin:2px 0;font-size:13px;color:#ffe1a0}.rare-offer{display:grid;gap:5px;padding:6px;border-radius:9px;border:1px solid #a0bb7466;background:#0b4240}.rare-profile{display:flex;align-items:center;gap:7px;text-align:left}.rare-profile>i{width:40px;flex:none}.rare-profile>div{min-width:0;flex:1}.rare-profile b{font-size:12px}.rare-profile span{display:block;font-size:11px;color:#c7e6d4;line-height:1.3}.rare-profile span i{width:17px}.rare-help{font-size:11px;color:#c7e6d4;font-weight:500}.rare-offer button{font-size:12px;min-height:36px}
</style>
