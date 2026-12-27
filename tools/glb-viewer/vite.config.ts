import { glbViewer } from '@micoli/glb-viewer'
import { defineConfig } from 'vite'

export default defineConfig(
  glbViewer({
    root: import.meta.dirname,
    title: 'United Freedom Shadows GLB viewer',
    port: 5262,
    look: 'indoor',
    loader: 'tools/glb-viewer/loadModels.ts',
  }),
)
