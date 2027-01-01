import { useEffect, useState } from 'react'
import { encodeReplay, type Replay } from '../game/replay'
import { texts } from '../i18n/texts'
import type { PanelAction } from './Panel'
import { type Route, urlOf } from './route'

const send = async (url: string): Promise<boolean> => {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ url })
      return false
    }
    await navigator.clipboard.writeText(url)
    return true
  } catch {
    return false
  }
}

// Watching and sharing a recorded game; nothing without one.
export const useReplayActions = (replay: Replay | null, go: (route: Route) => void): PanelAction[] => {
  // Encoded beforehand, as a browser only shares right after a tap.
  const [encoded, setEncoded] = useState<{ of: Replay; data: string } | null>(null)
  const [copied, setCopied] = useState<Replay | null>(null)
  useEffect(() => {
    if (replay) void encodeReplay(replay).then((data) => setEncoded({ of: replay, data }))
  }, [replay])
  if (!replay || encoded?.of !== replay) return []
  const route: Route = { screen: 'replay', data: encoded.data }
  return [
    { icon: 'play', label: texts.watchReplay, onUse: () => go(route) },
    {
      icon: 'share',
      label: copied === replay ? texts.copied : texts.shareReplay,
      onUse: () => void send(urlOf(route, location.href)).then((done) => done && setCopied(replay)),
    },
  ]
}
