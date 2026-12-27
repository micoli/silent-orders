import { useEffect, useState } from 'react'
import { loadPeaks } from '../sound/waveform'

const BARS = 55
const FLAT: number[] = Array(BARS).fill(0)

// Flat until the narration is played, since its file is not loaded before.
export const useWaveform = (file: string, wanted: boolean): number[] => {
  const [peaks, setPeaks] = useState(FLAT)

  useEffect(() => {
    if (!wanted) return
    const loading = new AbortController()
    loadPeaks(import.meta.env.BASE_URL + file, BARS, loading.signal).then(
      (loaded) => !loading.signal.aborted && setPeaks(loaded),
      // The position can still be changed on a flat waveform.
      () => {},
    )
    return () => loading.abort()
  }, [file, wanted])

  return peaks
}
