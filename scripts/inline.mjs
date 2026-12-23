import fs from 'node:fs'
const html=fs.readFileSync('dist/index.html','utf8')
const read=p=>fs.readFileSync('dist/'+p,'utf8')
fs.writeFileSync('dist/Idle-II.html',html.replace(/<script[^>]*src="([^"]+)"><\/script>/,(_,p)=>'<script type="module">'+read(p)+'</script>').replace(/<link[^>]*href="([^"]+)">/,(_,p)=>'<style>'+read(p)+'</style>'))
