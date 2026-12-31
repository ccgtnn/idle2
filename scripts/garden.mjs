import {build} from 'vite'
import vue from '@vitejs/plugin-vue'
import {resolve} from 'node:path'

// One optional document. The shell and the initial PWA install never download its artwork.
export async function bundleGarden(root=process.cwd()){
 const result=await build({root,configFile:false,publicDir:false,base:'./',logLevel:'error',
  define:{'import.meta.env.GARDEN_HOSTED':'true'},plugins:[vue()],build:{write:false,assetsInlineLimit:Infinity,cssCodeSplit:false,
   rollupOptions:{input:resolve(root,'src/modules/garden/game/start.ts'),output:{inlineDynamicImports:true}}}})
 const js=result.output.find(f=>f.type==='chunk')?.code
 const css=result.output.find(f=>f.fileName.endsWith('.css'))?.source
 if(!js||!css||result.output.length!==2)throw Error('Expected self-contained garden')
 return '\uFEFF<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#233d2e"><title>Сад Фелларии · Idle II</title><style>'+css+'</style><div id="app"></div><script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script></html>'
}
