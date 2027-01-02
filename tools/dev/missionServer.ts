import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { formatMission } from '../../src/shared/mission/format.ts'
import { type MissionJson, missionSchema } from '../../src/shared/mission/schema.ts'
import { tidy } from '../missions/tidy.ts'

const DIR = resolve(import.meta.dirname, '../../src/shared/mission/missions')
// Missions not yet given to players.
const DRAFTS = resolve(import.meta.dirname, '../../src/shared/mission/drafts')
const VALID_ID = /^[a-z0-9-]{1,40}$/
const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1']

const bodyOf = async (request: IncomingMessage) => {
  let body = ''
  for await (const chunk of request) body += chunk
  return JSON.parse(body)
}

// The server may be open to the local network for phones: only this computer writes, and only from the editor's own page.
const mayWrite = ({ socket, headers }: IncomingMessage) =>
  LOOPBACK.includes(socket.remoteAddress ?? '') && !!headers.origin && new URL(headers.origin).host === headers.host

const idsIn = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((file) => file.endsWith('.json'))
        .map((file) => file.slice(0, -5))
    : []

// A mission of an era no player sees yet starts as a draft.
const fileOf = (id: string, era?: MissionJson['era']) => {
  const published = resolve(DIR, `${id}.json`)
  const drafted = resolve(DRAFTS, `${id}.json`)
  if (existsSync(published)) return published
  if (existsSync(drafted) || (era && !idsIn(DIR).some((other) => eraOf(other) === era))) return drafted
  return published
}

const eraOf = (id: string, dir = DIR): MissionJson['era'] => JSON.parse(readFileSync(resolve(dir, `${id}.json`), 'utf8')).era

const listing = () =>
  [DIR, DRAFTS].flatMap((dir) => idsIn(dir).map((id) => ({ id, era: eraOf(id, dir) }))).sort((a, b) => a.id.localeCompare(b.id))

const answer = (response: ServerResponse, status: number, body: unknown) => {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json')
  response.end(JSON.stringify(body))
}

// Development only: the editor's access to the mission files, and the draft being tried in the game.
export const missionServer = (): Plugin => {
  let draft: unknown = null
  return {
    name: 'mission-server',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/network', (_, response) => answer(response, 200, server.resolvedUrls?.network ?? []))
      server.middlewares.use('/api/draft', async (request, response) => {
        if (request.method === 'GET') return answer(response, draft ? 200 : 404, draft)
        if (request.method !== 'PUT' || !mayWrite(request)) return answer(response, 403, { error: 'Not allowed' })
        try {
          draft = missionSchema.parse(await bodyOf(request))
          answer(response, 200, {})
        } catch (error) {
          answer(response, 400, { error: String(error) })
        }
      })
      server.middlewares.use('/api/missions', async (request, response) => {
        const id = (request.url ?? '/').slice(1).split('?')[0]!
        if (!id) return answer(response, 200, listing())
        if (!VALID_ID.test(id)) return answer(response, 400, { error: 'Invalid id' })
        try {
          if (request.method === 'GET') return answer(response, 200, JSON.parse(readFileSync(fileOf(id), 'utf8')))
          if (request.method !== 'PUT' || !mayWrite(request)) return answer(response, 403, { error: 'Not allowed' })
          const mission = missionSchema.parse(await bodyOf(request))
          if (mission.id !== id) return answer(response, 400, { error: 'The id does not match the file' })
          const file = fileOf(id, mission.era)
          mkdirSync(dirname(file), { recursive: true })
          writeFileSync(file, formatMission(mission))
          tidy([file])
          answer(response, 200, {})
        } catch (error) {
          answer(response, 400, { error: String(error) })
        }
      })
    },
  }
}
