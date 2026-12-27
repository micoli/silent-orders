import { useMemo, useSyncExternalStore } from 'react'
import { invitedTo } from '../net/identity'
import { parseRoute, type Route, urlOf } from './route'

const listeners = new Set<() => void>()
const changed = () => {
  for (const listener of listeners) listener()
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  addEventListener('popstate', listener)
  addEventListener('hashchange', listener)
  return () => {
    listeners.delete(listener)
    removeEventListener('popstate', listener)
    removeEventListener('hashchange', listener)
  }
}

// The address this entry was opened from, absent for the one the player arrived on.
const openedFrom = (): string | undefined => history.state?.from

const narrowed = () => !!history.state?.narrowed
const isNarrowed = (route: Route) => route.screen === 'operations' && !!route.unfinished

export const open = (route: Route) => {
  history.pushState({ from: location.href, narrowed: isNarrowed(route) }, '', urlOf(route, location.href))
  changed()
}

export const swap = (route: Route) => {
  history.replaceState({ ...history.state, narrowed: isNarrowed(route) }, '', urlOf(route, location.href))
  changed()
}

// Goes back where the player came from, so that the back button does not return to what was closed.
export const close = (fallback: Route) => {
  if (openedFrom()) history.back()
  else swap(fallback)
}

export const leaveFor = (route: Route) => {
  if (openedFrom() === urlOf(route, location.href)) history.back()
  else swap(route)
}

// Someone who follows an invitation lands where they can join.
export const welcome = () => {
  if (invitedTo() && !location.hash) swap({ screen: 'together' })
}

export const useRoute = (): Route => {
  const href = useSyncExternalStore(subscribe, () => location.href)
  const kept = useSyncExternalStore(subscribe, narrowed)
  return useMemo(() => {
    const url = new URL(href)
    return parseRoute(url.hash, url.search, kept)
  }, [href, kept])
}
