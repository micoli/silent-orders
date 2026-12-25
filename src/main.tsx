import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { keepOffline } from './pwa/keepOffline'
import { App } from './ui/App'
import './ui/styles/index.css'

keepOffline()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
