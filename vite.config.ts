import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { missionServer } from './tools/dev/missionServer.ts'

// Browsers only allow peer connections over HTTPS, hence the self-signed certificate on the local network.
export default defineConfig(({ mode }) => ({
  plugins: [react(), missionServer(), mode === 'lan' && basicSsl()],
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.ts'],
    server: { deps: { inline: ['@micoli/p2p-game'] } },
  },
}))
