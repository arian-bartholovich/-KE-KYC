import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App'
import { validateData } from './engine/data'
import './index.css'

// Valt tema (mörkt/ljust) gäller på alla sidor, även efter omladdning
try {
  document.documentElement.dataset.theme = localStorage.getItem('ake-theme') === 'light' ? 'light' : 'dark'
} catch {
  document.documentElement.dataset.theme = 'dark'
}

// Öppnad som fil (AKE-demo.html, t.ex. från ett mejl eller ett USB-minne): adresserna läggs efter #
const Router = location.protocol === 'file:' ? HashRouter : BrowserRouter

if (import.meta.env.DEV) {
  for (const p of validateData()) console.warn(`[ÅKE data] ${p}`)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* reducedMotion="user" respekterar prefers-reduced-motion i hela appen */}
    <MotionConfig reducedMotion="user">
      <Router>
        <App />
      </Router>
    </MotionConfig>
  </StrictMode>,
)
