import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
// Import pre-compiled Bootstrap CSS to avoid Sass deprecation warnings from Bootstrap SCSS
import 'bootstrap/dist/css/bootstrap.min.css'
import './styles/main.scss'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
