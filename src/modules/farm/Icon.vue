<script setup lang="ts">
import {computed} from 'vue'
const props=defineProps<{n:number}>()
const pos=computed(()=>{
 const n=props.n>=41?props.n-41:props.n>=25?props.n-25:props.n>=16?props.n-16:props.n,k=props.n>=41?2:props.n>=16&&props.n<25?3:4
 return (n%k)*100/(k-1)+'% '+Math.floor(n/k)*(k===2?84:100)/(k-1)+'%'
})
</script>
<template><i :class="{extra:n>=16&&n<25,herd:n>=25&&n<41,cages:n>=41}" :style="{backgroundPosition:pos}"/></template>
