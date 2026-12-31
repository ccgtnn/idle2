import {names,sandboxAssetFileNames} from './scripts/modules.mjs'
import vue from '@vitejs/plugin-vue'
export default {base:'./',plugins:[vue()],build:{
 outDir:'dist-sandboxes',manifest:true,rollupOptions:{
  input:['index.html',...names.map(n=>n+'.html'),'session.html','diary.html','campaign-map.html'],
  output:{assetFileNames:sandboxAssetFileNames}
 }
}}
