import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import { setUnauthorizedHandler } from './api/client'
import { queryClient } from './lib/queryClient'
import { useAppStore } from './store/useAppStore'
import './index.css'
import App from './App.tsx'

setUnauthorizedHandler(() => {
  useAppStore.getState().logout()
  if (window.location.pathname !== '/login') {
    window.location.assign('/login')
  }
})

void useAppStore.getState().bootstrap()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
