import { type MissionJson, missionSchema } from '../shared/mission/schema'

const read = async (response: Response) => {
  const body = await response.json()
  if (!response.ok) throw new Error(body?.error ?? response.statusText)
  return body
}
const put = (path: string, mission: MissionJson) => fetch(path, { method: 'PUT', body: JSON.stringify(mission) }).then(read)

export interface MissionEntry {
  id: string
  era: MissionJson['era']
}

export const listMissions = (): Promise<MissionEntry[]> => fetch('/api/missions').then(read)
export const loadMission = (id: string): Promise<MissionJson> =>
  fetch(`/api/missions/${id}`)
    .then(read)
    .then((data) => missionSchema.parse(data))
export const saveMission = (mission: MissionJson) => put(`/api/missions/${mission.id}`, mission)
export const shareDraft = (mission: MissionJson) => put('/api/draft', mission)
// Addresses other devices of the local network can reach, none unless the server was opened to it.
export const networkAddresses = (): Promise<string[]> => fetch('/api/network').then(read)
