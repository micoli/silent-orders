import { useEffect, useState } from 'react'
import { deployedRelease } from '../releases/deployedRelease'
import { currentRelease, isNewer } from '../releases/release'

const CHECK_EVERY = 10 * 60 * 1000

export interface NewRelease {
  tag: string
  onPostpone: () => void
}

export const useNewRelease = (): NewRelease | null => {
  const [deployed, setDeployed] = useState<string | null>(null)
  const [postponed, setPostponed] = useState<string | null>(null)

  useEffect(() => {
    if (!import.meta.env.PROD) return
    const check = async () => {
      if (document.visibilityState !== 'visible') return
      const tag = await deployedRelease()
      if (tag) setDeployed(tag)
    }
    void check()
    const timer = setInterval(check, CHECK_EVERY)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  if (!deployed || deployed === postponed || !isNewer(deployed, currentRelease())) return null
  return { tag: deployed, onPostpone: () => setPostponed(deployed) }
}
