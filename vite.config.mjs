import {names} from './scripts/modules.mjs'
import vue from '@vitejs/plugin-vue'
export default {base:'./',plugins:[vue()],build:{
 outDir:'dist-sandboxes',manifest:true,rollupOptions:{
  input:['index.html',...names.map(n=>n+'.html'),'session.html','diary.html','campaign-map.html'],
  output:{assetFileNames:asset=>asset.originalFileNames.some(path=>/(?:^|\/)art\/cards\//.test(path.replaceAll('\\','/')))
   ?'assets/cards-art/[hash][extname]':'assets/[name]-[hash][extname]'}
 }
}}
