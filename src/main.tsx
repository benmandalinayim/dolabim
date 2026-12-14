import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { seedDefaultCategories } from './data/db'
import './styles.css'

async function start() {
  await seedDefaultCategories()
  void navigator.storage?.persist?.()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
void start()
