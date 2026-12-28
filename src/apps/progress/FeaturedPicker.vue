<script setup lang="ts">
import {computed,ref} from 'vue'
import {featured,pool} from '../../modules/summon'
import {starLabel} from '../../modules/heroes'
import {factions,portrait} from './album'
import type {Party} from './recruit'

type Focus=typeof featured[number]
const props=defineProps<{book?:Party['book'],selected:Focus}>()
const emit=defineEmits<{choose:[id:Focus]}>()
const picker=ref<HTMLDialogElement>()
const term=ref(''),faction=ref(''),missing=ref(false)
const options=computed(()=>{
 const q=term.value.toLocaleLowerCase('ru').trim()
 return featured.filter(id=>{
  const h=pool[id]
  return (!faction.value||faction.value===h.faction)&&(!missing.value||!props.book?.[id])&&
   (h.name+' '+h.role).toLocaleLowerCase('ru').includes(q)
 })
})
function open(){
 term.value=faction.value=''
 missing.value=false
 picker.value?.showModal()
}
function choose(id:Focus){
 emit('choose',id)
 picker.value?.close()
}
</script>
<template>
 <button class="pick" @click="open">Выбрать SSR <span aria-hidden="true">›</span></button>
 <dialog class="picker" ref="picker" aria-label="Избранная SSR">
  <div class="filters">
   <div><strong>Избранная SSR</strong><button aria-label="Закрыть выбор" @click="picker?.close()">×</button></div>
   <input v-model="term" type="search" placeholder="Имя или роль" aria-label="Имя или роль">
   <div>
    <select v-model="faction" aria-label="Фракция">
     <option value="">Все фракции</option><option v-for="f in factions" :key="f">{{f}}</option>
    </select>
    <label><input v-model="missing" type="checkbox"> Нет у меня</label>
   </div>
  </div>
  <div class="candidates" :key="term+faction+missing">
   <button v-for="id in options" :key="id" @click="choose(id)" :aria-pressed="selected===id">
    <img :src="portrait(id)" loading="lazy" alt="">
    <b>{{pool[id].name}}</b>
    <span>{{book?.[id]?starLabel(book[id]!.stars):'Не получена'}}</span>
   </button>
   <p v-if="!options.length">Нет совпадений. Попробуйте изменить фильтры.</p>
  </div>
 </dialog>
</template>
<style scoped>
.altar button.pick{position:absolute;right:12px;bottom:12px;z-index:1;background:#101d31ed;padding:0 10px;font-size:13px;border-color:#ffe1a3;color:#ffe5ac}
.pick span{font-size:19px;vertical-align:middle}
.picker{box-sizing:border-box;padding:0;width:min(95%,440px);color:#ffeab6;border:1px solid #c59b63;border-radius:18px;background:#112137;overflow:hidden}
.picker[open]{display:flex;flex-direction:column;height:86dvh;max-height:92dvh}
.picker::backdrop{background:#030818c9}
.filters{padding:8px 13px;border-bottom:1px solid #836d57}
.filters>div{display:flex;align-items:center;justify-content:space-between;gap:6px}
.filters strong{font:bold 20px Georgia}
.filters button{width:44px;font-size:23px}
.filters input[type=search],select{box-sizing:border-box;display:block;height:44px;min-width:0;color:#eef6ff;border:1px solid #536883;background:#08172c;border-radius:9px;padding:7px}
.filters input[type=search]{width:100%;margin:6px 0;font-size:16px}
.filters input::placeholder{color:#b7c6dc}
select{flex:1;font-size:14px}
label{display:flex;align-items:center;font-size:13px;min-height:44px;gap:4px}
.candidates{overflow:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px;align-content:start}
.candidates p{grid-column:1/-1}
.altar .candidates button{padding:0 0 6px;overflow:hidden;align-self:start;font:12px/1.45 system-ui}
.candidates img{display:block;width:100%;aspect-ratio:1.06;object-fit:cover;object-position:center 12%;margin-bottom:4px}
.candidates span{display:block;font-size:11px}
</style>
