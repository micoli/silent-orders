import { useEffect, useState } from 'react'
import { keepSeen, readSeen } from '../releases/lastSeen'
import { fetchNotes, type PublishedNote } from '../releases/publishedNotes'
import { currentRelease, isNewer } from '../releases/release'

export interface ReleaseNotes {
  // Newest first, null while they load.
  notes: PublishedNote[] | null
  unseen: boolean
  onSeen: () => void
  onRetry: () => void
}

export const useReleaseNotes = (): ReleaseNotes => {
  const [notes, setNotes] = useState<PublishedNote[] | null>(null)
  const [seen, setSeen] = useState(() => readSeen(currentRelease()))

  const load = async () => {
    setNotes(null)
    setNotes(await fetchNotes(currentRelease()))
  }
  useEffect(() => void load(), [])

  const newest = notes?.[0]?.tag
  return {
    notes,
    unseen: newest !== undefined && isNewer(newest, seen),
    onSeen: () => {
      if (!newest || !isNewer(newest, seen)) return
      keepSeen(newest)
      setSeen(newest)
    },
    onRetry: load,
  }
}
