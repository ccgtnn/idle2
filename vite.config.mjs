import vue from '@vitejs/plugin-vue'
export default {base:'./',plugins:[vue()],build:{
 manifest:true,rollupOptions:{input:['index.html','grove.html','beacon.html','session.html']}
}}
