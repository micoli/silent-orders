import { z } from 'zod'

const versionSchema = z.object({ release: z.string() })

export const deployedRelease = async (get: typeof fetch = fetch): Promise<string | null> => {
  try {
    const response = await get(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' })
    if (!response.ok) return null
    return versionSchema.parse(await response.json()).release
  } catch {
    return null
  }
}
