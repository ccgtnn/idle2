<script setup lang="ts">
import clearedFlag from './flag-cleared.webp'
import currentFlag from './flag-current.webp'
import futureFlag from './flag-future.webp'

defineProps<{boss:boolean,current:boolean,done:boolean,variant?:number}>()
</script>
<template>
 <i v-if="variant" class="waystone" aria-hidden="true" :data-icon="variant"/>
 <span v-else class="banner" aria-hidden="true">
  <img :src="done?clearedFlag:current?currentFlag:futureFlag" alt="" draggable="false"/>
  <i v-if="boss" class="crystal"/>
 </span>
</template>
<style scoped>
.waystone{position:absolute;top:50%;left:50%;pointer-events:none;width:100%;aspect-ratio:1;translate:-50% -56%;background:url('./trail.webp') 50% 0/300% 200% no-repeat;filter:drop-shadow(0 2px 1px #32180796)}
.waystone[data-icon="1"]{width:113%;background-position:0 0;translate:-53% -91%}
.waystone[data-icon="3"]{width:131%;background-position:100% 0;translate:-46% -82%}
.waystone[data-icon="4"]{width:108%;background-position:0 100%;translate:-55% -79%}
.waystone[data-icon="5"]{width:112%;background-position:50% 100%;translate:-50% -86%}
.waystone[data-icon="6"]{width:118%;background-position:100% 100%;translate:-46% -83%}
/* Soft glow is baked into the sprites. The pedestal is at (85,338) on 280×380. */
.banner{position:absolute;inset:0;pointer-events:none}
.banner img{position:absolute;left:50%;top:50%;height:100%;width:auto;max-width:none;translate:-30.36% -88.95%;filter:drop-shadow(0 1px 1px #15120788)}
.banner:before{content:"";position:absolute;left:35%;top:45%;width:36%;height:12%;background:radial-gradient(#241409c9,transparent 70%)}
.crystal{position:absolute;left:60%;top:14%;height:39%;aspect-ratio:1;background:url('./trail.webp') 100% 0/300% 200% no-repeat;filter:drop-shadow(0 1px 1px #201029)}
</style>
