import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Nav from './components/Nav'
import Travel from './components/Travel'
import Footer from './components/Footer'
import './index.css'
import './App.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Nav home={false} />
    <Travel />
    <Footer />
  </StrictMode>,
)
