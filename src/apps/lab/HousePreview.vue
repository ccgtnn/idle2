<script setup lang="ts">
import {ref} from 'vue'
import HouseStaff from '../HouseStaff.vue'
import {manage,pending,type Holding} from '../progress/house'
import {initial,type Hero} from '../../modules/summon'
import {start} from '../../modules/heroes'
const demo=ref<Holding>({wallet:{},party:{book:{cel:start(),tiger:start()},cursor:initial(),chestSeed:1}})
const hour=3600000
manage(demo.value,'build',0)
function change(action:'assign'|'release',id:Hero){
 manage(demo.value,action,0,id)
}
</script>
<template>
 <details class="preview" v-if="demo.house">
  <summary>Примерка назначений · без сохранения</summary>
  <button v-for="n in ([1,2] as const)" :key="n" @click="demo.house={level:n,at:0,goldCarry:0,woodCarry:0}">Дом {{n}}</button>
  <p>За час · {{pending(demo.house,hour).gold}} золота и {{(pending(demo.house,2*hour).wood/2).toLocaleString('ru')}} древесины</p>
  <HouseStaff :house="demo.house" :party="demo.party" :busy="false" @change="change"/>
 </details>
</template>
<style scoped>
.preview{max-width:400px;margin:auto;padding:12px;background:#102b36;color:#ffedbf}
summary{padding:10px;cursor:pointer}
</style>
