// Run from the repo root: npm run cards:balance -- /tmp/results.json
import {build} from 'esbuild'
const {outputFiles}=await build({entryPoints:['scripts/cards-balance.ts'],bundle:true,platform:'node',format:'esm',write:false})
await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
