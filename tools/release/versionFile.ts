import type { Plugin } from 'vite'

// Deployed next to the game, so that a page already open learns that a newer release is online.
export const versionFile = (release: string): Plugin => ({
  name: 'version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ release }) })
  },
})
