<script setup lang="ts">
import {computed,defineCustomElement,ref,shallowRef} from 'vue'
import Screen from '../../modules/dungeon/Screen.vue'
import {featured} from '../../modules/summon'
import type {Progress} from '../progress/session'
import {connect} from './descent'
const props=defineProps<{progress:Progress}>()
const emit=defineEmits<{altar:[]}>()
const state=computed(()=>props.progress.current.value)
const available=computed(()=>featured.filter(id=>state.value?.party?.book[id]))
const host=shallowRef<HTMLElement>()
const waiting=ref(false),error=ref('')
const Dungeon=defineCustomElement(Screen)
if(!customElements.get('idle-depths'))customElements.define('idle-depths',Dungeon)
async function open(){
 if(waiting.value||host.value)return
 if(!available.value.length)return emit('altar')
 waiting.value=true;error.value=''
 try{
  const bridge=await connect(props.progress,()=>{host.value?.remove();host.value=undefined})
  const screen=document.createElement('idle-depths')
  Object.assign(screen,{available:available.value,host:bridge})
  host.value=screen
  document.body.appendChild(screen)
 }catch(e){error.value=e instanceof Error?e.message:'Не удалось открыть подземелье'}
 finally{waiting.value=false}
}
</script>
<template>
<div class="entrance">
 <button :disabled="!state||waiting" @click="open">
  <span>Подземелье</span>
  <small>{{state?.dungeon?.key?'Продолжить спуск':available.length?'Карта глубин · 20 этажей':'Нужна SSR · К алтарю'}} ›</small>
 </button>
 <p v-if="error" role="alert">{{error}}</p>
</div>
</template>
<style scoped>
.entrance{position:absolute;inset:auto 12% 14%;text-align:center}
.entrance button{width:100%;padding:15px;border-radius:18px;border:1px solid #e8cb91;background:linear-gradient(#133444f5,#091420fa);box-shadow:0 6px 30px #000b;color:#ffdfa0}
.entrance span{display:block;font:bold 23px Georgia;margin-bottom:6px}
.entrance small{font:14px system-ui;color:#a9f4e4;letter-spacing:0}
.entrance p{background:#161923;padding:10px}
:global(idle-depths){display:block;position:fixed;inset:0;z-index:9999;background:#050817;color:#ffebbe;font:15px system-ui;overflow:auto;user-select:none;touch-action:manipulation}
</style>
