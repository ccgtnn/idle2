import {build} from 'esbuild'
const {outputFiles}=await build({entryPoints:[process.argv[2]==='--report'?'scripts/cards-study/report.ts':'scripts/cards-study/run.ts'],bundle:true,platform:'node',format:'esm',write:false})
await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
