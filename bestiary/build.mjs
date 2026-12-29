import vue from '@vitejs/plugin-vue'
import {build} from 'vite'
import {writeFileSync,mkdirSync} from 'node:fs'
const {output}=await build({configFile:false,plugins:[vue()],build:{write:false,assetsInlineLimit:Infinity,cssCodeSplit:false,rollupOptions:{input:'bestiary/main.js',output:{inlineDynamicImports:true}}}})
const css=output.find(x=>x.type==='asset').source
const js=output.find(x=>x.type==='chunk').code.replace(/<\/script/gi,'<\\/script')
mkdirSync('dist-sandboxes',{recursive:true})
writeFileSync('dist-sandboxes/Idle-II-Bestiary.html','\ufeff<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Феллария · Бестиарий роя</title><style>'+css+'</style><div id="app"></div><script type="module">'+js+'</script></html>')
