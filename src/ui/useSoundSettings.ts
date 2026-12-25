import { useSyncExternalStore } from 'react'
import { onSettings, type SoundSettings, soundSettings } from '../sound/settings'

export const useSoundSettings = (): SoundSettings => useSyncExternalStore(onSettings, soundSettings)
