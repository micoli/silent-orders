import './monitoring/instrument'
import * as Sentry from '@sentry/react'
import { type ReactNode, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { openKeptGames } from './game/migration'
import { keepOffline } from './pwa/keepOffline'
import { App } from './ui/App'
import { MigrationPanel } from './ui/MigrationPanel'
import { applyTextSize } from './ui/textSize'
import './ui/styles/index.css'

keepOffline()
applyTextSize()

const root = createRoot(document.getElementById('root')!, {
  onUncaughtError: Sentry.reactErrorHandler(),
  onCaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler(),
})
const show = (content: ReactNode) => root.render(<StrictMode>{content}</StrictMode>)

void openKeptGames(() => show(<MigrationPanel />)).then(() => show(<App />))
