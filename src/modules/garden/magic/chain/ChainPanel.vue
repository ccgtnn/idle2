<script setup lang="ts">
import {computed,ref} from 'vue'
import {art} from '../assets'
import {family} from '../catalog'
import {surgePlan} from '../surge'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import PracticeBook from './PracticeBook.vue'
import {lessons} from './practice'
import {loadRecords} from './records'
import ChainBook from './ChainBook.vue'
const props=defineProps<{s?:Grove,act?:Action}>()
const dialog=ref<HTMLDialogElement>()
const opened=ref(false)
const records=ref(props.act?[]:loadRecords())
const plants=computed(()=>props.s?props.s.beds.flatMap((p,i)=>p?.mutation?[{i,id:p.mutation,item:family(p.id)}]:[]):[3,2,4].map((id,i)=>({i,id,item:0})))
const ready=computed(()=>plants.value.filter(p=>surgePlan(props.s!,p.i,p.item)?.apply).length)
function open(){
 opened.value=true
 dialog.value?.showModal()
}
</script>
<template>
 <button class="chain-launch" :class="{practice:!act}" :aria-label="act?'Цепочка всплесков':'Тренировка всплесков'" @click="open" >
  <span class="faces"><img v-for="p in plants.slice(0,3)" :key="p.i" :src="art('mutation',p.id)" alt=""></span>
  <span v-if="!act">Тренировка всплесков<small>Решено {{records.filter(Boolean).length}} из {{lessons.length}} · Без затрат</small></span>
  <span v-else>Цепочка всплесков<small>Готово {{ready}} из {{plants.length}}</small></span><span aria-hidden="true">›</span>
 </button>
 <dialog ref="dialog" :aria-label="act?'Цепочка всплесков':'Тренировка всплесков'" @close="opened=false" @click.self="dialog?.close()">
  <ChainBook v-if="opened&&act&&s" :s="s" :act="act" @close="dialog?.close()"/>
  <PracticeBook v-else-if="opened" :records="records" @solved="(k,moves)=>records[k]=moves" @close="dialog?.close()"/>
 </dialog>
</template>
<style scoped>
.chain-launch{display:flex;align-items:center;gap:9px;padding:6px 14px;width:100%;text-align:left;background:linear-gradient(105deg,#342738,#2a313b 60%,#1e3430);border-top:1px solid #d8b3895c;color:#ffe4ae;font:17px Georgia,serif}
.chain-launch.practice{border:1px solid #d8b3895c;border-radius:14px;margin:11px 0}
.chain-launch small{font:12px system-ui;color:#e0d9c9;display:block;margin-top:2px}
.chain-launch>span:last-child{margin-left:auto;font-size:26px}
.faces{display:flex;align-items:center}
.faces img{width:40px;height:40px;object-fit:contain}
.faces img+img{margin-left:-15px}
dialog{padding:0;border-radius:19px;border:1px solid #a18b68;width:min(480px,96vw);max-width:96vw;max-height:92dvh;margin:auto;overflow:auto;overscroll-behavior:contain;background:#192f2a;color:#ffedc2;box-shadow:0 16px 60px #090f0bb3}
dialog::backdrop{background:#061510bd}
@media(max-width:360px){.chain-launch{font-size:15px;padding:5px 10px}}
@media(max-height:720px){dialog{max-height:96dvh}}
</style>
