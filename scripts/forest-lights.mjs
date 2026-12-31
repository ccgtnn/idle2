import {build} from 'vite'
import {resolve} from 'node:path'

// Keep the downloadable sandbox and on-demand PWA page on the same entry.
export async function bundleForest(hosted=false,root=process.cwd()){
 const {output}=await build({root,base:'./',mode:hosted?'forest-game':'forest-demo',
  configFile:false,publicDir:false,logLevel:'error',
  build:{write:false,assetsInlineLimit:Infinity,rollupOptions:{input:resolve(root,'forest-lights.html')}}})
 const html=output.find(f=>f.type==='asset'&&f.fileName==='forest-lights.html')
 const css=output.find(f=>f.type==='asset'&&f.fileName.endsWith('.css'))
 const js=output.find(f=>f.type==='chunk')
 if(!html||!css||!js||output.length!==3)throw Error('Incomplete forest adventure')
 return '\uFEFF'+String(html.source)
  .replace(/<link [^>]*rel="stylesheet"[^>]*>/,()=>'<style>'+css.source+'</style>')
  .replace(/<script [^>]*src="[^"]+"[^>]*><\/script>/,()=>'<script type="module">'+js.code.replace(/<\/script/gi,'<\\/script')+'</script>')
}
