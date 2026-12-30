<script lang="ts">
import {shallowRef,ref} from 'vue'
type Invitation=Event&{prompt():Promise<void>}
const invite=shallowRef<Invitation>()
const installed=ref(matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone===true)
const offline=ref(false),updateReady=ref(false)
const web=location.protocol==='https:'||location.protocol==='http:'
if(web){
 window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault()
  invite.value=e as Invitation
 })
 window.addEventListener('appinstalled',()=>{installed.value=true;invite.value=undefined})
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
   function track(){
    const worker=reg.installing
    if(!worker)return
    worker.addEventListener('statechange',()=>{
     updateReady.value=!!reg.active&&worker.state==='installed'
    })
   }
   updateReady.value=!!reg.waiting&&!!reg.active
   reg.addEventListener('updatefound',track)
   track()
  }).catch(()=>{})
  navigator.serviceWorker.ready.then(worker=>{
   if(worker.scope===new URL('./',location.href).href)offline.value=true
  })
 }
}
</script>
<script setup lang="ts">
const help=ref(false)
async function install(){
 const event=invite.value
 if(!event){help.value=!help.value;return}
 invite.value=undefined
 try{await event.prompt()}catch{help.value=true}
}
</script>
<template>
 <section v-if="web" class="install">
  <b v-if="installed">Феллария установлена</b>
  <button v-else @click="install">↓ Установить Фелларию</button>
  <div v-if="help&&!installed">
   <p>Android · Открой игру в Chrome → ⋮ → Добавить на главный экран → Установить.</p>
   <p>iPhone · Открой игру в Safari → Поделиться → На экран «Домой».</p>
  </div>
  <small v-if="offline">Игра доступна без сети</small>
  <small v-if="updateReady" role="status">Обновление готово. Закройте все окна и вкладки Фелларии и откройте игру снова.</small>
 </section>
</template>
<style scoped>
.install{padding:12px;border:1px solid #80c6ac77;border-radius:14px;background:#123e40;margin:12px 0}
.install button{min-height:44px;font:700 16px system-ui}
small{display:block;color:#9fe9cd}
</style>
