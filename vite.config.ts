import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { missionServer } from './tools/dev/missionServer.ts'
import { serviceWorker } from './tools/pwa/serviceWorker.ts'
import { versionFile } from './tools/release/versionFile.ts'

const RELEASE_NAME = process.env.RELEASE_NAME ?? 'dev'

// Browsers only allow peer connections over HTTPS, hence the self-signed certificate on the local network.
export default defineConfig(({ mode }) => ({
  // Relative, since GitHub Pages serves the game from a folder.
  base: './',
  define: { __RELEASE_NAME__: JSON.stringify(RELEASE_NAME) },
  plugins: [react(), missionServer(), versionFile(RELEASE_NAME), serviceWorker(RELEASE_NAME), mode === 'lan' && basicSsl()],
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.ts'],
    server: { deps: { inline: ['@micoli/p2p-game'] } },
  },
}))
