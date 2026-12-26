import './monitoring/instrument'
import * as Sentry from '@sentry/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { keepOffline } from './pwa/keepOffline'
import { App } from './ui/App'
import { applyTextSize } from './ui/textSize'
import './ui/styles/index.css'

keepOffline()
applyTextSize()

createRoot(document.getElementById('root')!, {
  onUncaughtError: Sentry.reactErrorHandler(),
  onCaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler(),
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
