<script setup lang="ts">
import {onMounted,ref} from 'vue'
import {portrait} from '../../../core/gallery'
import {roster,type Id} from '../../../modules/heroes'
import Upgrade from '../../progress/Upgrade.vue'
import type {Progress} from '../../progress/session'

const props=defineProps<{hero:Id,progress:Progress}>()
defineEmits<{close:[]}>()
const {current}=props.progress
const panel=ref<HTMLDialogElement>()
const busy=ref(false)
onMounted(()=>panel.value?.showModal())
</script>
<template>
  <dialog ref="panel" class="level-sheet" aria-label="Усиление героини"
    @cancel="busy&&$event.preventDefault()" @close="$emit('close')">
    <div class="identity">
      <img :src="portrait(hero)" alt="">
      <div><h2>{{roster[hero].name}}</h2>{{roster[hero].rarity}} · {{roster[hero].combatRole}}</div>
      <button aria-label="Закрыть" :disabled="busy" @click="panel?.close()">×</button>
    </div>
    <Upgrade v-if="current?.party?.book[hero]" :game="current" :hero="hero" :progress="progress" @busy="busy=$event"/>
  </dialog>
</template>
<style scoped>
.level-sheet{width:min(92%,400px);max-height:92dvh;padding:14px;border:1px solid #c29761;border-radius:18px;color:#fff1ce;background:linear-gradient(150deg,#1e434c,#102739 55%,#0f1e30);font:14px/1.35 system-ui}
.level-sheet::backdrop{background:#030e1dd9}
.identity{display:flex;align-items:center;gap:12px;padding-bottom:12px;margin-bottom:10px;border-bottom:1px solid #756443;color:#b8d5d9}
img{width:54px;aspect-ratio:1;object-fit:cover;object-position:50% 4%;border-radius:50%;border:2px solid #edc07d}
h2{font:22px Georgia;color:#ffdfa4;margin:0 0 3px}
button{margin-left:auto;width:44px;height:44px;border-radius:50%;background:#0e2634;border:1px solid #9f845d;color:#ffedca;font-size:23px}
</style>
