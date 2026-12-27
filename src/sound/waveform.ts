// Enough to draw the outline of a voice, and light to decode.
const SAMPLE_RATE = 8000

// The highest sample of each slice, from 0 to 1 for the loudest of them.
export const peaksOf = (samples: Float32Array, count: number): number[] => {
  const peaks = Array.from({ length: count }, (_, i) => {
    const end = Math.floor(((i + 1) * samples.length) / count)
    let peak = 0
    for (let at = Math.floor((i * samples.length) / count); at < end; at++) peak = Math.max(peak, Math.abs(samples[at]!))
    return peak
  })
  const loudest = Math.max(...peaks)
  return loudest ? peaks.map((peak) => peak / loudest) : peaks
}

export const loadPeaks = async (url: string, count: number, signal: AbortSignal): Promise<number[]> => {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE)
  const decoded = await decoder.decodeAudioData(await response.arrayBuffer())
  return peaksOf(decoded.getChannelData(0), count)
}
