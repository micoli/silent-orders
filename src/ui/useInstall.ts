import { useState, useSyncExternalStore } from 'react'
import { acceptOffer, hasOffer, installsByHand, onOfferChange } from '../pwa/installOffer'

export const useInstall = () => {
  const offered = useSyncExternalStore(onOfferChange, hasOffer)
  const [helping, setHelping] = useState(false)
  const byHand = installsByHand() ? () => setHelping(true) : undefined
  return { onInstall: offered ? acceptOffer : byHand, helping, onCloseHelp: () => setHelping(false) }
}
