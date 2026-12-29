<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {pool,type Hero} from '../../core/cast'
import {portrait,photo} from './album'

const props=defineProps<{hero:Hero}>()
const selected=defineModel<boolean>({required:true})
const alternate=computed(()=>photo(props.hero))
const failed=ref(false)
watch([()=>props.hero,selected],([hero,enabled],[previous])=>{
 if(hero!==previous||enabled)failed.value=false
})
function unavailable(){
 if(!selected.value)return
 selected.value=false
 failed.value=true
}
</script>
<template>
 <div class="portrait-view">
  <img :key="hero+String(selected)" :src="selected && alternate ? alternate : portrait(hero)"
   :alt="pool[hero].name" @error="unavailable">
  <div v-if="alternate" class="photo-switch" role="group" aria-label="Вариант портрета" @click.stop>
   <span v-if="failed" role="status">Фото недоступно</span>
   <button :aria-pressed="!selected" @click="selected=false">Арт</button>
   <button :aria-pressed="selected" @click="selected=true">Фото</button>
  </div>
 </div>
</template>
<style scoped>
.portrait-view{position:relative;width:100%;height:100%;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:6px}
img{display:block;width:100%;height:100%;object-fit:contain}
.photo-switch{position:relative;display:flex;justify-self:center;padding:3px;background:#080f20ed;border:1px solid #b69961;border-radius:28px}
.photo-switch button{width:84px;min-height:44px;border-radius:24px;border:0;background:transparent;color:#fff1ce;box-shadow:none;cursor:pointer;font:600 14px system-ui}
.photo-switch button[aria-pressed=true]{background:linear-gradient(#fff0be,#d6aa62);color:#241704;text-shadow:none}
.photo-switch span{position:absolute;bottom:100%;left:0;width:100%;text-align:center;background:#080f20ed;color:white}
</style>
