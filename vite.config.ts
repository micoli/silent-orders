import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { missionServer } from './tools/dev/missionServer.ts'

export default defineConfig({
  plugins: [react(), missionServer()],
  test: { include: ['src/**/*.test.ts', 'tools/**/*.test.ts'] },
})
