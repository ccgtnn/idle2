<script setup lang="ts">
import {computed} from 'vue'
const props=defineProps<{n:number}>()
const sheets=[
 {start:73,columns:4,name:'gestures'},
 {start:65,columns:4,name:'forestArt'},
 {start:61,columns:2,name:'workArt'},
 {start:45,columns:4,name:'petArt'},
 {start:41,columns:2,name:'cages'},
 {start:25,columns:4,name:'herd'},
 {start:16,columns:3,name:'extra'},
 {start:0,columns:4,name:''}
]
const sheet=computed(()=>sheets.find(a=>props.n>=a.start)!)
const pos=computed(()=>{
 const {start,columns:k}=sheet.value,n=props.n-start
 return (n%k)*100/(k-1)+'% '+Math.floor(n/k)*(start===41?84:100)/(start===65?1:k-1)+'%'
})
</script>
<template><i :class="sheet.name" :style="{backgroundPosition:pos}"/></template>
