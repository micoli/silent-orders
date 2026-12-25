import { z } from 'zod'
import { isNewer } from './release.ts'
import { noteIn, type ReleaseNote } from './releaseNote.ts'

const RELEASES_URL = 'https://api.github.com/repos/micoli/silent-orders/releases?per_page=100'

export interface PublishedNote extends ReleaseNote {
  tag: string
  publishedAt: string
}

const releasesSchema = z.array(z.object({ tag_name: z.string(), published_at: z.string(), body: z.string().nullable() }))

// Newest first, up to the release being played. Empty when GitHub cannot be reached.
export const fetchNotes = async (current: string, get: typeof fetch = fetch): Promise<PublishedNote[]> => {
  try {
    const response = await get(RELEASES_URL)
    if (!response.ok) return []
    return releasesSchema
      .parse(await response.json())
      .filter(({ tag_name }) => !isNewer(tag_name, current))
      .flatMap(({ tag_name, published_at, body }) => {
        const note = noteIn(body)
        return note ? [{ ...note, tag: tag_name, publishedAt: published_at }] : []
      })
      .sort((a, b) => (isNewer(a.tag, b.tag) ? -1 : 1))
  } catch {
    return []
  }
}
