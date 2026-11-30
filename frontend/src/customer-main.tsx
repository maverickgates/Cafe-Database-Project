import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import CustomerPage from './pages/CustomerPage'
import './index.css'
import './customer.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CustomerPage />
  </StrictMode>,
)
