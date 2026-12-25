import * as Sentry from '@sentry/react'
import { currentRelease } from '../releases/release'
import { withoutRoomCode } from './withoutRoomCode'

const dsn = import.meta.env.VITE_SENTRY_DSN

if (dsn) {
  Sentry.init({
    dsn,
    release: currentRelease(),
    environment: import.meta.env.MODE,
    // The game is also played offline: what is counted then is sent later.
    transport: Sentry.makeBrowserOfflineTransport(Sentry.makeFetchTransport),
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, urlQueryParams: false, httpBodies: [] },
    beforeSend: (event) => withoutRoomCode(event),
    beforeBreadcrumb: (breadcrumb) => withoutRoomCode(breadcrumb),
  })
}
