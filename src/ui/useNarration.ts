import { useEffect, useRef, useState } from 'react'
import { takeTheFloor } from '../sound/narration'
import { useSoundSettings } from './useSoundSettings'

export const useNarration = (file: string) => {
  const { muted, volumes } = useSoundSettings()
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const element = new Audio()
    element.preload = 'none'
    element.src = import.meta.env.BASE_URL + file
    element.onplay = () => setPlaying(true)
    element.onpause = () => setPlaying(false)
    element.ontimeupdate = () => setTime(element.currentTime)
    element.ondurationchange = () => setDuration(Number.isFinite(element.duration) ? element.duration : 0)
    audio.current = element
    return () => {
      element.pause()
      element.removeAttribute('src')
    }
  }, [file])

  useEffect(() => {
    if (!audio.current) return
    audio.current.volume = volumes.voices
    if (muted) audio.current.pause()
  }, [file, muted, volumes.voices])

  const toggle = () => {
    const element = audio.current
    if (!element) return
    if (!element.paused) return element.pause()
    takeTheFloor(element)
    // Without this, a file that failed once is never asked for again.
    if (element.error) element.load()
    element.play().then(
      () => setFailed(false),
      (error: DOMException) => setFailed(error.name !== 'AbortError'),
    )
  }

  const seek = (to: number) => {
    if (!audio.current) return
    audio.current.currentTime = to
    setTime(to)
  }

  return { playing, failed, muted, time, duration, toggle, seek }
}
