// nice node prototypes/crowds/run.mjs
import { runnerImport } from 'vite'

const { module } = await runnerImport('./prototypes/crowds/proto.ts', { configFile: false, logLevel: 'error' })
module.main()
