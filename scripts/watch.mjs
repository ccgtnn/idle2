import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const parts=['effects','vue.runtime.prod','regions','heroes','waves','orders','scout',
 'placement','blends','combat','session','enemies','campaign','launch']

export function watchScript(root=process.cwd()){
 return parts.map(name=>readFileSync(join(root,"minigames/watch",name+".js"),"utf8")).join("\n;\n")
}

export function bundleWatch(root=process.cwd(),sandbox=false){
 const dir=join(root,'minigames/watch')
 const read=file=>readFileSync(join(dir,file),'utf8')
 const script=watchScript(root)+(sandbox?'\n;'+read('sandbox.js'):'')
 const html=read('shell.html')+'<script type="module">'+script+'</script></html>'
 return html.replace(/watch-art:([a-f0-9]{20})\.(webp|png)/g,(_,key,ext)=>{
  const data=readFileSync(join(dir,'art',key+'.'+ext))
  return 'data:image/'+ext+';base64,'+data.toString('base64')
 })
}

export function inlineWatch(game,watch){
 // Keep the module inert until the forest is opened, including under file://.
 const payload=JSON.stringify(watch).replaceAll('<','\\u003c')
 return game.replace('</html>',()=>'<script type="application/json" id="watch-html">'+payload+'</script></html>')
}
