<script setup lang="ts">
import clearedFlag from './flag-cleared.webp'
import currentFlag from './flag-current.webp'
import futureFlag from './flag-future.webp'

defineProps<{boss:boolean,current:boolean,done:boolean}>()
</script>
<template>
 <span class="banner" aria-hidden="true">
  <img :src="done?clearedFlag:current?currentFlag:futureFlag" alt="" draggable="false"/>
  <i v-if="boss" class="crystal"/>
 </span>
</template>
<style scoped>
/* Soft glow is baked into the sprites. The pedestal is at (85,338) on 280×380. */
.banner{position:absolute;inset:0;pointer-events:none}
.banner img{position:absolute;left:50%;top:50%;height:100%;width:auto;max-width:none;translate:-30.36% -88.95%;filter:drop-shadow(0 1px 1px #15120788)}
.banner:before{content:"";position:absolute;left:35%;top:45%;width:36%;height:12%;background:radial-gradient(#241409c9,transparent 70%)}
.crystal{position:absolute;left:60%;top:14%;height:39%;aspect-ratio:1;background:url('./trail.webp') 100% 0/300% 200% no-repeat;filter:drop-shadow(0 1px 1px #201029)}
</style>
