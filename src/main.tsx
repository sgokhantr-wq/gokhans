import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.tsx'
import { routeFor } from './routes.ts'
import './styles/index.css'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App route={routeFor(location.pathname)} />
  </StrictMode>
)

// Built pages arrive as finished HTML and only need waking up. The dev server sends an empty root.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
