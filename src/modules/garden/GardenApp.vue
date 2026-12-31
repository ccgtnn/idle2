<script setup lang="ts">
import {scrollToTop} from '../../core/garden-browser'
import {ref} from 'vue'
import Screen from './Screen.vue'
import MagicGarden from './magic/MagicGarden.vue'
const classic=ref(false)
function switchMode(value:boolean){
 classic.value=value
 scrollToTop()
}
</script>
<template>
 <Screen v-if="classic" @return="switchMode(false)"/>
 <MagicGarden v-else @classic="switchMode(true)"/>
</template>
